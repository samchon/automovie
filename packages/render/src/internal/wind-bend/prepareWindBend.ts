import { AutoMovieGeometryMath } from "@automovie/geometry";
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
import type { IWindBend } from "./IWindBend";
import { createWindBendDeformation } from "./createWindBendDeformation";
import { readLeafBlades } from "./readLeafBlades";

/**
 * Teach each kind of leaf to turn on its stem in the shot's wind.
 *
 * `AutoMoviePhysicsWind.plates` gives the kind's numbers once. Each leaf's base and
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
 * and when nothing of the wind or of the beam can be read. A wind of which only a part can be
 * read turns them by that part, and their mesh names the rest.
 */
export function prepareWindBend(
  props: IAutoMovieRenderPrepareLeavesProps,
): IAutoMovieRenderLeavesObject {
  const undo: Array<() => void> = [];
  const bound: [IWindBend, readonly AutoMoviePhysicsWind.IGust[]][] = [];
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
      clearDrawFaults(mesh, STILL);
      clearDrawFaults(mesh, OTHERWISE);
      const others: readonly IVertexDeformation[] = readVertexDeformations(
        mesh,
      );
      const result: ReturnType<typeof AutoMoviePhysicsWind.plates> =
        AutoMoviePhysicsWind.plates(beam, props.wind);
      const leaves: AutoMoviePhysicsWind.IPlates = result.value;
      const refused: string = result.success
        ? ""
        : result.errors.map((error) => error.expected).join("; ");
      if (leaves.peak(Infinity) === 0) {
        if (refused) stand(refused);
        continue;
      }
      if (refused)
        setDrawFault(mesh, {
          code: OTHERWISE,
          category: "warning",
          message: `The leaves "${mesh.name}" turn in what could be read of the wind: ${refused}.`,
        });
      const { geometry } = mesh;
      const blades: ILeafBlades | string = readLeafBlades(geometry);
      if (typeof blades === "string") {
        stand(blades);
        continue;
      }
      const { harmonics } = leaves;
      geometry.setAttribute(
        "automovieBendBase",
        new THREE.BufferAttribute(blades.base, 3),
      );
      geometry.setAttribute(
        "automovieBendTip",
        new THREE.BufferAttribute(blades.tip, 3),
      );
      undo.push((): void => {
        geometry.deleteAttribute("automovieBendBase");
        geometry.deleteAttribute("automovieBendTip");
      });

      updateWorldPlacement(mesh);
      if (geometry.boundingBox === null) geometry.computeBoundingBox();
      const { top, maxSpread } = measurePlacements(mesh, geometry.boundingBox!);
      const peak: number = (leaves.peak(top) * Math.PI) / 180;
      const reach: number = 2 *
        AutoMovieGeometryMath.sin(peak / 2) *
        blades.reach *
        maxSpread;

      const bend: IWindBend = {
        uniforms: {
          automovieBendMean: { value: vector(leaves.mean) },
          automovieBendDirection: { value: vector(leaves.direction) },
          automovieBendShear: {
            value: new THREE.Vector2(
              leaves.shear?.height ?? 1,
              leaves.shear?.exponent ?? 0,
            ),
          },
          automovieBendSlope: { value: leaves.slope },
          automovieBendLength: { value: beam.length },
          automovieBendGusts: {
            // A shader has no empty array, so a steady wind has one gust of no gain.
            value: harmonics.length === 0
              ? [new THREE.Vector3()]
              : harmonics.map(
                  (
                    { gain, wavenumber, phase }: AutoMoviePhysicsWind.IGust,
                  ): THREE.Vector3 =>
                    new THREE.Vector3(gain, wavenumber, phase),
                ),
          },
        },
      };
      bound.push([bend, harmonics]);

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
        const members: boolean | null = isBatchedMesh(mesh)
          ? mesh.perObjectFrustumCulled
          : null;
        mesh.frustumCulled = false;
        if (isBatchedMesh(mesh)) mesh.perObjectFrustumCulled = false;
        undo.push((): void => {
          mesh.frustumCulled = culled;
          if (isBatchedMesh(mesh) && members !== null)
            mesh.perObjectFrustumCulled = members;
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
        createWindBendDeformation(bend);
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
      if (
        customDepthMaterial &&
        customDepthMaterial !== BLENDED_PROJECTIONS.depth
      )
        mesh.customDepthMaterial = copy(customDepthMaterial);
      if (
        customDistanceMaterial &&
        customDistanceMaterial !== BLENDED_PROJECTIONS.distance
      )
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
          uniforms.automovieBendGusts.value[i]!.z = advanced < 0 ? advanced + TURN : advanced;
        });
    },
    dispose: release,
  };
}

const STILL: string = "leaves-still";
const OTHERWISE: string = "leaves-wind";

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
  const s0: number = AutoMovieGeometryMath.hypot(e[0]!, e[1]!, e[2]!);
  const s1: number = AutoMovieGeometryMath.hypot(e[4]!, e[5]!, e[6]!);
  const s2: number = AutoMovieGeometryMath.hypot(e[8]!, e[9]!, e[10]!);
  return Math.max(s0, s1, s2) / Math.min(s0, s1, s2);
}

function vector(
  { x, y, z }: { x: number; y: number; z: number },
): THREE.Vector3 {
  return new THREE.Vector3(x, y, z);
}

const TURN: number = 2 * Math.PI;
