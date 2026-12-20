import { AutoMoviePhysicsWind } from "@automovie/physics";
import * as THREE from "three";

import type { IAutoMovieRenderLeavesObject } from "../../scene/mesh/IAutoMovieRenderLeavesObject";
import type { IAutoMovieRenderPrepareLeavesProps } from "../../scene/mesh/IAutoMovieRenderPrepareLeavesProps";
import { readBoundFormationCycle } from "../formation-instancing/readBoundFormationCycle";
import { hasGeometryMorphTargets } from "../scene-assembly/hasGeometryMorphTargets";
import { isBatchedMesh } from "../three-kinds/isBatchedMesh";
import { isInstancedMesh } from "../three-kinds/isInstancedMesh";
import { isSkinnedMesh } from "../three-kinds/isSkinnedMesh";
import type { ILeafFlutter } from "./ILeafFlutter";
import { LEAF_FLUTTER_GUSTS } from "./LEAF_FLUTTER_GUSTS";
import { applyLeafFlutterMaterial } from "./applyLeafFlutterMaterial";
import { readBoundLeafFlutter } from "./readBoundLeafFlutter";
import type { ILeafBlades } from "./ILeafBlades";
import { readLeafBlades } from "./readLeafBlades";

/**
 * Teach each kind of leaf to turn on its stem in the shot's wind.
 *
 * `AutoMoviePhysicsWind.leaves` gives the kind's numbers once. Each leaf's base and
 * tip are read from its blade ({@link readLeafBlades}) into two vertex
 * attributes, and every material that draws the mesh, its own shadow
 * projections included, takes one patch that reads them and the shared cells.
 * The drawn mesh's materials are copies, given back on `dispose`.
 *
 * The bounds grow by `2 r sin(θ / 2) κ`: `r` the farthest vertex from its base,
 * `θ` the greatest turn at the mesh's height when prepared and `κ` the greatest
 * over the least scale of its placements. A mesh carried higher later in a
 * sheared wind is bounded at that height.
 *
 * @throws {Error} After giving back what was changed, if a mesh is skinned,
 *   morphed, batched, marching in a formation or already turned, or projects
 *   its own shadow, or the wind or a beam is refused.
 */
export function prepareLeafFlutter(
  props: IAutoMovieRenderPrepareLeavesProps,
): IAutoMovieRenderLeavesObject {
  const undo: Array<() => void> = [];
  const bound: [ILeafFlutter, readonly AutoMoviePhysicsWind.IGust[]][] = [];
  function release(): void {
    for (const step of undo.splice(0).reverse()) step();
  }
  try {
    for (const { mesh, beam } of props.leaves) {
      if (
        isSkinnedMesh(mesh) ||
        isBatchedMesh(mesh) ||
        hasGeometryMorphTargets(mesh.geometry) ||
        readBoundFormationCycle(mesh) !== null ||
        readBoundLeafFlutter(mesh) !== null ||
        mesh.customDepthMaterial !== undefined ||
        mesh.customDistanceMaterial !== undefined
      )
        throw new Error(
          `Leaves "${mesh.name}" are skinned, morphed, batched, marching, already turned or project their own shadow`,
        );
      const result: ReturnType<typeof AutoMoviePhysicsWind.leaves> =
        AutoMoviePhysicsWind.leaves(beam, props.wind);
      if (!result.success)
        throw new Error(
          `Leaves "${mesh.name}" cannot turn: ${result.errors.map((error) => error.expected).join("; ")}`,
        );
      const leaves: AutoMoviePhysicsWind.ILeaves = result.value;
      if (leaves.peak(Infinity) === 0) continue;
      if (leaves.harmonics.length > LEAF_FLUTTER_GUSTS)
        throw new Error(`Leaves "${mesh.name}" meet more than ${LEAF_FLUTTER_GUSTS} gusts`);

      const { geometry } = mesh;
      const blades: ILeafBlades = readLeafBlades(geometry);
      geometry.setAttribute("automovieLeafBase", new THREE.BufferAttribute(blades.base, 3));
      geometry.setAttribute("automovieLeafTip", new THREE.BufferAttribute(blades.tip, 3));
      undo.push((): void => {
        geometry.deleteAttribute("automovieLeafBase");
        geometry.deleteAttribute("automovieLeafTip");
      });

      mesh.updateWorldMatrix(true, false);
      const placements: THREE.Matrix4[] = placementsOf(mesh);
      if (geometry.boundingBox === null) geometry.computeBoundingBox();
      let top: number = -Infinity;
      for (const place of placements)
        top = Math.max(top, geometry.boundingBox!.clone().applyMatrix4(place).max.y);
      const peak: number = (leaves.peak(top) * Math.PI) / 180;
      const reach: number =
        2 * Math.sin(peak / 2) * blades.reach * Math.max(...placements.map(spread));

      const flutter: ILeafFlutter = {
        uniforms: {
          automovieLeafMean: { value: vector(leaves.mean) },
          automovieLeafDirection: { value: vector(leaves.direction) },
          automovieLeafShear: {
            value: new THREE.Vector2(leaves.shear?.height ?? 1, leaves.shear?.exponent ?? 0),
          },
          automovieLeafSlope: { value: leaves.slope },
          automovieLeafLength: { value: beam.length },
          automovieLeafGusts: {
            value: Array.from(
              { length: LEAF_FLUTTER_GUSTS },
              (_: unknown, i: number): THREE.Vector3 => {
                const gust: AutoMoviePhysicsWind.IGust | undefined = leaves.harmonics[i];
                return new THREE.Vector3(gust?.gain ?? 0, gust?.wavenumber ?? 0, gust?.phase ?? 0);
              },
            ),
          },
        },
      };
      bound.push([flutter, leaves.harmonics]);

      // Grow the rest bounds by the reach, so culling never cuts a turned leaf.
      const box: THREE.Box3 = geometry.boundingBox!.clone();
      if (geometry.boundingSphere === null) geometry.computeBoundingSphere();
      const sphere: THREE.Sphere = geometry.boundingSphere!.clone();
      geometry.boundingBox!.expandByScalar(reach);
      geometry.boundingSphere!.radius += reach;
      if (isInstancedMesh(mesh)) {
        mesh.boundingBox = null;
        mesh.boundingSphere = null;
      }
      undo.push((): void => {
        geometry.boundingBox = box;
        geometry.boundingSphere = sphere;
        if (isInstancedMesh(mesh)) {
          mesh.boundingBox = null;
          mesh.boundingSphere = null;
        }
      });

      const own: THREE.Material | THREE.Material[] = mesh.material;
      const copies: THREE.Material[] = [];
      const copy = (source: THREE.Material): THREE.Material => {
        const made: THREE.Material = source.clone();
        copies.push(made);
        applyLeafFlutterMaterial(made, flutter);
        return made;
      };
      const depth: THREE.MeshDepthMaterial = new THREE.MeshDepthMaterial({
        depthPacking: THREE.RGBADepthPacking,
      });
      const distance: THREE.MeshDistanceMaterial = new THREE.MeshDistanceMaterial();
      copies.push(depth, distance);
      applyLeafFlutterMaterial(depth, flutter);
      applyLeafFlutterMaterial(distance, flutter);
      mesh.material = Array.isArray(own) ? own.map(copy) : copy(own);
      mesh.customDepthMaterial = depth;
      mesh.customDistanceMaterial = distance;
      mesh.userData.automovieLeafFlutter = flutter;
      undo.push((): void => {
        mesh.material = own;
        mesh.customDepthMaterial = undefined;
        mesh.customDistanceMaterial = undefined;
        delete mesh.userData.automovieLeafFlutter;
        for (const made of copies) made.dispose();
      });
    }
  } catch (error) {
    release();
    throw error;
  }

  return {
    apply: (seconds: number): void => {
      for (const [{ uniforms }, harmonics] of bound)
        harmonics.forEach(({ phase, rate }: AutoMoviePhysicsWind.IGust, i: number): void => {
          // Reduce in double precision, so a long shot keeps the phase a float holds.
          const advanced: number = (phase - rate * seconds) % TURN;
          uniforms.automovieLeafGusts.value[i]!.z = advanced < 0 ? advanced + TURN : advanced;
        });
    },
    dispose: release,
  };
}

/** Every placement of the mesh's geometry, model matrix times instance matrix. */
function placementsOf(mesh: THREE.Mesh): THREE.Matrix4[] {
  if (!isInstancedMesh(mesh)) return [mesh.matrixWorld.clone()];
  const own: THREE.Matrix4 = new THREE.Matrix4();
  return Array.from({ length: mesh.count }, (_: unknown, i: number): THREE.Matrix4 => {
    mesh.getMatrixAt(i, own);
    return mesh.matrixWorld.clone().multiply(own);
  });
}

/** The greatest over the least scale of a placement without shear. */
function spread(place: THREE.Matrix4): number {
  const e: number[] = place.elements;
  const scales: number[] = [0, 4, 8].map((k: number): number =>
    Math.hypot(e[k]!, e[k + 1]!, e[k + 2]!),
  );
  return Math.max(...scales) / Math.min(...scales);
}

function vector({ x, y, z }: { x: number; y: number; z: number }): THREE.Vector3 {
  return new THREE.Vector3(x, y, z);
}

const TURN: number = 2 * Math.PI;
