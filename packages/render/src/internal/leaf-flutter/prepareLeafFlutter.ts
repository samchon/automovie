import { AutoMoviePhysicsWind } from "@automovie/physics";
import * as THREE from "three";

import type { IAutoMovieRenderLeavesObject } from "../../scene/mesh/IAutoMovieRenderLeavesObject";
import type { IAutoMovieRenderPrepareLeavesProps } from "../../scene/mesh/IAutoMovieRenderPrepareLeavesProps";
import { clearDrawFaults } from "../draw-faults/clearDrawFaults";
import { setDrawFault } from "../draw-faults/setDrawFault";
import { BLENDED_PROJECTIONS } from "../environment-lighting/BLENDED_PROJECTIONS";

import { copyRenderMaterial } from "../material-textures/copyRenderMaterial";
import { updateWorldPlacement } from "../scene-assembly/updateWorldPlacement";
import { isBatchedMesh } from "../three-kinds/isBatchedMesh";
import { isInstancedMesh } from "../three-kinds/isInstancedMesh";
import { isSkinnedMesh } from "../three-kinds/isSkinnedMesh";
import type { IPlacedDeformation } from "../vertex-deformation/IPlacedDeformation";
import type { IVertexDeformation } from "../vertex-deformation/IVertexDeformation";
import { bindVertexDeformations } from "../vertex-deformation/bindVertexDeformations";
import { castVertexDeformations } from "../vertex-deformation/castVertexDeformations";
import { readVertexDeformations } from "../vertex-deformation/readVertexDeformations";
import type { ILeafBlades } from "./ILeafBlades";
import type { ILeafFlutter } from "./ILeafFlutter";
import { LEAF_FLUTTER_GUSTS } from "./LEAF_FLUTTER_GUSTS";
import { createLeafFlutterDeformation } from "./createLeafFlutterDeformation";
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
 * The turn is a function of the rest vertex, ahead of the mesh's own ones, so it
 * works on any mesh: rigid, skinned, morphed, in a crowd or in a batch. A mesh
 * that moves by its bones or as a batch is drawn without culling, since its bounds
 * at rest do not hold it.
 *
 * Leaves stand still, and their mesh names why, when a leaf has no base and tip,
 * and when the wind or the beam is refused. A wind of more gusts than the shader
 * sums keeps those that turn a leaf most.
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
      const { customDepthMaterial, customDistanceMaterial }: THREE.Mesh = mesh;
      function stand(reason: string): void {
        setDrawFault(mesh, {
          code: STILL,
          message: `The leaves "${mesh.name}" stand still in the wind, because ${reason}.`,
        });
      }
      for (const code of [STILL, GUSTS]) clearDrawFaults(mesh, code);
      const others: readonly IVertexDeformation[] = readVertexDeformations(mesh);
      const result: ReturnType<typeof AutoMoviePhysicsWind.leaves> =
        AutoMoviePhysicsWind.leaves(beam, props.wind);
      if (!result.success) {
        stand(result.errors.map((error) => error.expected).join("; "));
        continue;
      }
      const leaves: AutoMoviePhysicsWind.ILeaves = result.value;
      if (leaves.peak(Infinity) === 0) continue;
      const { geometry } = mesh;
      const blades: ILeafBlades | string = readLeafBlades(geometry);
      if (typeof blades === "string") {
        stand(blades);
        continue;
      }
      const harmonics: readonly AutoMoviePhysicsWind.IGust[] = leaves.harmonics.length <= LEAF_FLUTTER_GUSTS
        ? leaves.harmonics
        : [...leaves.harmonics].sort((a, b): number => Math.abs(b.gain) - Math.abs(a.gain)).slice(
            0,
            LEAF_FLUTTER_GUSTS,
          );
      if (harmonics !== leaves.harmonics) setDrawFault(mesh, {
        code: GUSTS,
        category: "warning",
        message: `The leaves "${mesh.name}" turn in the ${LEAF_FLUTTER_GUSTS} strongest of ${leaves.harmonics.length} gusts, which is as many as their shader sums.`,
      });
      undo.push((): void => clearDrawFaults(mesh, GUSTS));
      geometry.setAttribute(
        "automovieLeafBase",
        new THREE.BufferAttribute(blades.base, 3),
      );
      geometry.setAttribute(
        "automovieLeafTip",
        new THREE.BufferAttribute(blades.tip, 3),
      );
      undo.push((): void => {
        geometry.deleteAttribute("automovieLeafBase");
        geometry.deleteAttribute("automovieLeafTip");
      });

      updateWorldPlacement(mesh);
      if (geometry.boundingBox === null) geometry.computeBoundingBox();
      const { top, maxSpread } = measurePlacements(mesh, geometry.boundingBox!);
      const peak: number = (leaves.peak(top) * Math.PI) / 180;
      const reach: number = 2 * Math.sin(peak / 2) * blades.reach * maxSpread;

      const flutter: ILeafFlutter = {
        uniforms: {
          automovieLeafMean: { value: vector(leaves.mean) },
          automovieLeafDirection: { value: vector(leaves.direction) },
          automovieLeafShear: {
            value: new THREE.Vector2(
              leaves.shear?.height ?? 1,
              leaves.shear?.exponent ?? 0,
            ),
          },
          automovieLeafSlope: { value: leaves.slope },
          automovieLeafLength: { value: beam.length },
          automovieLeafGusts: {
            value: Array.from(
              { length: LEAF_FLUTTER_GUSTS },
              (_: unknown, i: number): THREE.Vector3 => {
                const gust: AutoMoviePhysicsWind.IGust | undefined = harmonics[i];
                return new THREE.Vector3(
                  gust?.gain ?? 0,
                  gust?.wavenumber ?? 0,
                  gust?.phase ?? 0,
                );
              },
            ),
          },
        },
      };
      bound.push([flutter, harmonics]);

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
      if (isSkinnedMesh(mesh) || isBatchedMesh(mesh)) {
        const culled: boolean = mesh.frustumCulled;
        const members: boolean | null = isBatchedMesh(mesh) ? mesh.perObjectFrustumCulled : null;
        mesh.frustumCulled = false;
        if (isBatchedMesh(mesh)) mesh.perObjectFrustumCulled = false;
        undo.push((): void => {
          mesh.frustumCulled = culled;
          if (isBatchedMesh(mesh) && members !== null) mesh.perObjectFrustumCulled = members;
        });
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
      const deformation: IPlacedDeformation =
        createLeafFlutterDeformation(flutter);
      const copy = (source: THREE.Material): THREE.Material => {
        const made: THREE.Material = copyRenderMaterial(source);
        copies.push(made);
        deformation.install(made);
        return made;
      };
      mesh.material = Array.isArray(own) ? own.map(copy) : copy(own);
      bindVertexDeformations(mesh, [deformation, ...others]);
      castVertexDeformations(mesh, (made: THREE.Material): void => {
        copies.push(made);
      });
      // A shadow material of the mesh's own keeps what it does and turns too.
      if (customDepthMaterial && customDepthMaterial !== BLENDED_PROJECTIONS.depth)
        mesh.customDepthMaterial = copy(customDepthMaterial);
      if (customDistanceMaterial && customDistanceMaterial !== BLENDED_PROJECTIONS.distance)
        mesh.customDistanceMaterial = copy(customDistanceMaterial);
      undo.push((): void => {
        mesh.material = own;
        mesh.customDepthMaterial = customDepthMaterial;
        mesh.customDistanceMaterial = customDistanceMaterial;
        bindVertexDeformations(mesh, others);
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
        harmonics.forEach((
          { phase, rate }: AutoMoviePhysicsWind.IGust,
          i: number,
        ): void => {
          // Reduce in double precision, so a long shot keeps the phase a float holds.
          const advanced: number = (phase - rate * seconds) % TURN;
          uniforms.automovieLeafGusts.value[i]!.z = advanced < 0 ? advanced + TURN : advanced;
        });
    },
    dispose: release,
  };
}

const STILL: string = "leaves-still";
const GUSTS: string = "leaves-gusts";

/** Measure highest world Y and maximum scale anisotropy across all placements. */
function measurePlacements(
  mesh: THREE.Mesh,
  baseBox: THREE.Box3,
): { top: number; maxSpread: number } {
  const transformed: THREE.Box3 = new THREE.Box3();
  if (!isInstancedMesh(mesh)) {
    transformed.copy(baseBox).applyMatrix4(mesh.matrixWorld);
    return { top: transformed.max.y, maxSpread: spread(mesh.matrixWorld) };
  }
  const own: THREE.Matrix4 = new THREE.Matrix4();
  const world: THREE.Matrix4 = new THREE.Matrix4();
  let top: number = -Infinity;
  let maxSpread: number = -Infinity;
  for (let i: number = 0; i < mesh.count; ++i) {
    mesh.getMatrixAt(i, own);
    world.multiplyMatrices(mesh.matrixWorld, own);
    transformed.copy(baseBox).applyMatrix4(world);
    if (transformed.max.y > top) top = transformed.max.y;
    const s: number = spread(world);
    if (s > maxSpread) maxSpread = s;
  }
  return { top, maxSpread };
}

/** The greatest over the least scale of a placement without shear. */
function spread(place: THREE.Matrix4): number {
  const e: number[] = place.elements;
  const s0: number = Math.hypot(e[0]!, e[1]!, e[2]!);
  const s1: number = Math.hypot(e[4]!, e[5]!, e[6]!);
  const s2: number = Math.hypot(e[8]!, e[9]!, e[10]!);
  return Math.max(s0, s1, s2) / Math.min(s0, s1, s2);
}

function vector(
  { x, y, z }: { x: number; y: number; z: number },
): THREE.Vector3 {
  return new THREE.Vector3(x, y, z);
}

const TURN: number = 2 * Math.PI;
