import { AutoMovieGeometrySkinKeys } from "@automovie/geometry";
import type { IAutoMovieConstraintError } from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderFormationMotion } from "../../scene/formation/IAutoMovieRenderFormationMotion";
import type { IAutoMovieRenderBodyBinding } from "../../scene/mesh/IAutoMovieRenderBodyBinding";
import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import { bindStagedBody } from "../skeletal-pose/bindStagedBody";
import { isSkinnedMesh } from "../three-kinds/isSkinnedMesh";
import type { IFormationClipSource } from "./IFormationClipSource";

/**
 * Prepare one period of a motion for the bake of a crowd. The model has to be at rest.
 *
 * At a share of the period the same share of the way of the root is taken out, and
 * the period begins over the ground point where the model rests. A rise and fall of
 * the root stays in the cycle. In a motion that is played once the whole way stays,
 * and its last sample is its end.
 *
 * @param samples Number of even phases that are baked.
 * @param tell Hears that the end of the period does not meet its begin. Each
 *   repetition jumps there, and the cycle is baked all the same.
 */
export function prepareFormationMotion(
  built: IAutoMovieRenderModelObject,
  parts: readonly THREE.Mesh[],
  { name, shown, once = false, interval: { start, end }, read }: IAutoMovieRenderFormationMotion,
  samples: number,
  path: string,
  tell: (error: IAutoMovieConstraintError) => void,
): IFormationClipSource {
  const { object }: IAutoMovieRenderModelObject = built;
  const rest: THREE.Vector3 = object.position.clone();
  const binding: IAutoMovieRenderBodyBinding = bindStagedBody(
    { ...built, plain: true, linksOnly: true },
    shown,
  );
  function write(second: number, side: "left" | "right"): void {
    binding.write(read(second, side));
    object.updateMatrixWorld(true);
  }
  write(start, "right");
  const begin: THREE.Vector3 = object.position.clone();
  const way: THREE.Vector3 = new THREE.Vector3();
  if (!once) {
    const before: readonly THREE.Vector3[] = parts.flatMap(corners);
    write(end, "left");
    way.copy(object.position).sub(begin).setY(0);
    const apart: number = parts.flatMap(corners).reduce(
      (most, corner, i): number =>
        Math.max(most, corner.sub(way).distanceTo(before[i]!)),
      0,
    );
    const size: THREE.Vector3 = new THREE.Box3().setFromPoints([...before]).getSize(
      new THREE.Vector3(),
    );
    const closing: number = Math.max(size.x, size.y, size.z) *
      AutoMovieGeometrySkinKeys.SIZE_SHARE;
    if (apart > closing) tell({
      domain: "constraint", kind: "range", severity: "error", path, value: apart,
      expected: `A period whose end meets its begin within ${closing.toPrecision(2)} m`,
      reason: `The motion "${name}" of a crowd ends ${apart.toFixed(3)} m from where it begins, so its members jump at each repetition.`,
      fix: "Give the interval of one whole repetition, or `once` for a motion that is played one time.",
    });
  }
  const lift: THREE.Vector3 = new THREE.Vector3(
    begin.x - rest.x,
    0,
    begin.z - rest.z,
  );
  return {
    motion: name,
    samples,
    once,
    periodSeconds: end - start,
    strideMeters: way.length(),
    place: (sample): void => {
      const share: number = sample / (once ? samples - 1 : samples);
      binding.write(
        read(start + share * (end - start), share < 1 ? "right" : "left"),
      );
      object.position.sub(lift).addScaledVector(way, -share);
      if (!object.matrixAutoUpdate) object.updateMatrix();
    },
  };
}

/** The corners of the box of a part, or the joints of its skin, where they stand now. */
function corners(part: THREE.Mesh): readonly THREE.Vector3[] {
  if (isSkinnedMesh(part))
    return part.skeleton.bones.map(({ matrixWorld }): THREE.Vector3 =>
      new THREE.Vector3().setFromMatrixPosition(matrixWorld),
    );
  if (!part.geometry.boundingBox) part.geometry.computeBoundingBox();
  const { min, max }: THREE.Box3 = part.geometry.boundingBox!;
  return [min.x, max.x].flatMap((x) =>
    [min.y, max.y].flatMap((y) =>
      [min.z, max.z].map((z): THREE.Vector3 =>
        new THREE.Vector3(x, y, z).applyMatrix4(part.matrixWorld),
      ),
    ),
  );
}
