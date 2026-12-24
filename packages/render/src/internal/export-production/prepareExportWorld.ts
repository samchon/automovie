import type { IAutoMovieExportError } from "@automovie/interface";
import * as THREE from "three";

import type { AutoMovieRenderExport } from "../../delivery/AutoMovieRenderExport";
import type { IExportFrameTarget } from "./IExportFrameTarget";
import { exportFrameError } from "./exportFrameError";

/**
 * Evaluate W_parent^-1 W_child for the export hierarchy. A held object
 * can switch hands while its exported parent stays fixed. Reuse each
 * inverse and each local decomposition within the current sample only.
 */
export function prepareExportWorld(
  channels: readonly AutoMovieRenderExport.IResolvedChannel[],
): (
  frame: ReturnType<AutoMovieRenderExport.IClip["read"]>,
  time: number,
) => ArrayLike<number>[] | IAutoMovieExportError {
  const transforms: IExportFrameTarget[] = [];
  const targetsByParent: Map<string | null, Map<string, IExportFrameTarget>> =
    new Map();
  const weights: number[] = [];
  for (const [slot, channel] of channels.entries()) {
    const { node, parent }: AutoMovieRenderExport.IResolvedChannel = channel;
    if (channel.path === "weights") weights.push(slot);
    else {
      let byNode = targetsByParent.get(parent);
      if (byNode === undefined) {
        byNode = new Map();
        targetsByParent.set(parent, byNode);
      }
      const target: IExportFrameTarget | undefined = byNode.get(node);
      if (target) target.slots.push(slot);
      else {
        const entry: IExportFrameTarget = { node, parent, slots: [slot] };
        byNode.set(node, entry);
        transforms.push(entry);
      }
    }
  }

  function affine(matrix: number[] | undefined): matrix is number[] {
    return matrix !== undefined && matrix.length === 16 && matrix[3] === 0 &&
      matrix[7] === 0 && matrix[11] === 0 && matrix[15] === 1;
  }

  return (
    frame: ReturnType<AutoMovieRenderExport.IClip["read"]>,
    time: number,
  ): ArrayLike<number>[] | IAutoMovieExportError => {
    if (frame.deferredDrivers.length)
      return exportFrameError("frame.deferredDrivers", time, "a final pose with all drivers resolved");
    const values: ArrayLike<number>[] = new Array(channels.length);
    for (const slot of weights) {
      const key: string = channels[slot]!.node;
      const row: number[] | undefined = frame.weights.get(key);
      if (!row?.length)
        return exportFrameError("weights." + key, time, "finite weights in mesh target order");
      values[slot] = row.slice();
    }
    if (transforms.length === 0) return values;
    const bases: Map<string, [number[], THREE.Matrix4]> = new Map();
    const local: THREE.Matrix4 = new THREE.Matrix4();
    const restored: THREE.Matrix4 = new THREE.Matrix4();
    const t: THREE.Vector3 = new THREE.Vector3();
    const q: THREE.Quaternion = new THREE.Quaternion();
    const s: THREE.Vector3 = new THREE.Vector3();
    for (const { node, parent, slots } of transforms) {
      const matrix: number[] | undefined = frame.world.get(node);
      if (!affine(matrix))
        return exportFrameError("world." + node, time, "a finite affine world transform");
      local.fromArray(matrix);
      let basis: [number[], THREE.Matrix4] | undefined;
      if (parent !== null) {
        basis = bases.get(parent);
        if (!basis) {
          const base: number[] | undefined = frame.world.get(parent);
          if (!affine(base))
            return exportFrameError("world." + parent, time, "a finite affine parent");
          const inverse: THREE.Matrix4 = new THREE.Matrix4().fromArray(base).invert();
          // Reject singular parent or own matrix-inversion overflow to Infinity.
          if (
            inverse.elements[15] === 0 ||
            inverse.elements.some((v: number): boolean => Math.abs(v) === Infinity)
          )
            return exportFrameError("world." + parent, time, "an invertible parent transform");
          basis = [base, inverse];
          bases.set(parent, basis);
        }
        local.premultiply(basis[1]);
      }
      if (!representable()) {
        if (!basis)
          return exportFrameError("world." + node, time, "positive finite local axes free of shear");
        // A rotated, thin parent can lose digits when multiplying by its
        // inverse. Refine the basis once with L += P^-1 (W - P L), then
        // apply the original local test unchanged. Translation is separate.
        restored.fromArray(basis[0]).multiply(local);
        for (let i: number = 0; i < 12; ++i)
          restored.elements[i] = matrix[i]! - restored.elements[i]!;
        restored.premultiply(basis[1]);
        for (let i: number = 0; i < 12; ++i)
          local.elements[i] = local.elements[i]! + restored.elements[i]!;
        if (!representable())
          return exportFrameError("world." + node, time, "positive finite local axes free of shear");
      }
      for (const slot of slots) {
        const path: AutoMovieRenderExport.IResolvedChannel["path"] = channels[slot]!.path;
        values[slot] =
          path === "translation" ? t.toArray() : path === "rotation" ? q.toArray() : s.toArray();
      }
    }
    return values;

    function representable(): boolean {
      local.decompose(t, q, s);
      // Reject non-positive axes or own premultiply/decompose overflow to Infinity.
      const positiveFiniteAxes: boolean =
        s.x > 0 && s.y > 0 && s.z > 0 &&
        s.x < Infinity && s.y < Infinity && s.z < Infinity;
      if (
        !positiveFiniteAxes ||
        local.elements.some((v: number): boolean => Math.abs(v) === Infinity)
      )
        return false;
      // Three extracts a rotation even for shear. Recompose and compare
      // each basis column at its own scale. Sixty-four binary64 roundings
      // cover normalization, quaternion extraction and the unit rotation
      // products. This is a rejection guard, never a delivery error budget.
      restored.compose(t, q.normalize(), s);
      for (let column: number = 0; column < 3; ++column) {
        const limit: number = 64 * Number.EPSILON * s.getComponent(column);
        for (let row: number = 0; row < 3; ++row) {
          const index: number = 4 * column + row;
          const withinLimit: boolean =
            Math.abs(restored.elements[index]! - local.elements[index]!) <=
              limit;
          if (!withinLimit) return false;
        }
      }
      return true;
    }
  };
}
