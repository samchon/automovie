import { AutoMovieGeometryMath } from "@automovie/geometry";
import { AutoMoviePhysicsWind } from "@automovie/physics";
import * as THREE from "three";

import type { IAutoMovieRenderPrepareWindBendProps } from "../../scene/mesh/IAutoMovieRenderPrepareWindBendProps";
import type { IAutoMovieRenderWindBendObject } from "../../scene/mesh/IAutoMovieRenderWindBendObject";
import { clearDrawFaults } from "../draw-faults/clearDrawFaults";
import { setDrawFault } from "../draw-faults/setDrawFault";
import { BLENDED_PROJECTIONS } from "../environment-lighting/BLENDED_PROJECTIONS";
import { copyRenderMaterial } from "../material-textures/copyRenderMaterial";
import { restoreRenderModeState } from "../render-modes/restoreRenderModeState";
import { updateWorldPlacement } from "../scene-assembly/updateWorldPlacement";
import { isBatchedMesh } from "../three-kinds/isBatchedMesh";
import { isInstancedMesh } from "../three-kinds/isInstancedMesh";
import { isSkinnedMesh } from "../three-kinds/isSkinnedMesh";
import type { IPlacedDeformation } from "../vertex-deformation/IPlacedDeformation";
import type { IVertexDeformation } from "../vertex-deformation/IVertexDeformation";
import { bindVertexDeformations } from "../vertex-deformation/bindVertexDeformations";
import { castVertexDeformations } from "../vertex-deformation/castVertexDeformations";
import { readVertexDeformations } from "../vertex-deformation/readVertexDeformations";
import type { IWindBend } from "./IWindBend";
import type { IWindBlades } from "./IWindBlades";
import { createWindBendDeformation } from "./createWindBendDeformation";
import { readWindBlades } from "./readWindBlades";

/**
 * Bind flexible plate meshes to turn on their anchors in a declared wind field.
 *
 * `AutoMoviePhysicsWind.prepare` reads the wind once for all meshes, and
 * `AutoMoviePhysicsWind.plates` supplies the beam response of each. Each
 * connected piece's anchor and tip are extracted ({@link readWindBlades}) into
 * two vertex attributes, and every material drawing the mesh (including shadow
 * projections) shares one deformation patch. Materials are copied and restored
 * on `dispose`.
 *
 * The bounds grow by `2 r sin(θ / 2) κ`: `r` the farthest vertex from its anchor,
 * `θ` the greatest turn at the mesh's height when prepared and `κ` the greatest
 * over the least scale of its placements. A mesh carried higher later in a
 * sheared wind is bounded at that height.
 *
 * The turn is a function of the rest vertex, ahead of the mesh's own ones, so it
 * works on any mesh: rigid, skinned, morphed, in a crowd or in a batch. A mesh
 * that moves by its bones or as a batch is drawn without culling, since its bounds
 * at rest do not hold it.
 *
 * A mesh stands still, and names why, when a piece has no anchor and tip, and
 * when nothing of the wind or of the beam can be read. A wind of which only a part
 * can be read turns it by that part, and the mesh names the rest. A mesh that turns
 * names as warnings what was assumed of its beam, and a wind that can bend it
 * beyond the slopes for which the beam law holds, at its height when prepared.
 */
export function prepareWindBend(
  props: IAutoMovieRenderPrepareWindBendProps,
): IAutoMovieRenderWindBendObject {
  const undo: Array<() => void> = [];
  const bound: [IWindBend, readonly AutoMoviePhysicsWind.IGust[]][] = [];
  const bladeCache: Map<THREE.BufferGeometry, IWindBlades | string> = new Map();
  const geometryAttributed: Set<THREE.BufferGeometry> = new Set();
  function release(primary?: { readonly error: unknown }): void {
    const steps: (() => void)[] = undo.splice(0).reverse();
    if (primary !== undefined) restoreRenderModeState(steps, primary);
    else restoreRenderModeState(steps);
  }
  if (props.plates.length === 0)
    return { apply: (): void => {}, dispose: (): void => {} };
  // All plates stand in one wind, so its gusts are drawn once.
  const air: ReturnType<typeof AutoMoviePhysicsWind.prepare> =
    AutoMoviePhysicsWind.prepare(props.wind);
  const unread: readonly string[] = air.success
    ? []
    : air.errors.map((error) => error.expected);
  try {
    for (const { mesh, beam } of props.plates) {
      const { customDepthMaterial, customDistanceMaterial }: THREE.Mesh = mesh;
      function stand(reason: string): void {
        setDrawFault(mesh, {
          code: STILL,
          message: `The wind-bending mesh "${mesh.name}" stands still, because ${reason}.`,
        });
      }
      clearDrawFaults(mesh, STILL);
      clearDrawFaults(mesh, OTHERWISE);
      clearDrawFaults(mesh, ROUGH);
      const others: readonly IVertexDeformation[] = readVertexDeformations(
        mesh,
      );
      const result: ReturnType<typeof AutoMoviePhysicsWind.plates> =
        AutoMoviePhysicsWind.plates(beam, air.value);
      const plates: AutoMoviePhysicsWind.IPlates = result.value;
      const refused: string = [
        ...unread,
        ...(result.success ? [] : result.errors.map((error) => error.expected)),
      ].join("; ");
      if (plates.peak(Infinity) === 0) {
        if (refused) stand(refused);
        continue;
      }
      if (refused)
        setDrawFault(mesh, {
          code: OTHERWISE,
          category: "warning",
          message: `The wind-bending mesh "${mesh.name}" turns in what could be read of the wind: ${refused}.`,
        });
      const { geometry } = mesh;
      let blades: IWindBlades | string | undefined = bladeCache.get(geometry);
      if (blades === undefined) {
        blades = readWindBlades(geometry);
        bladeCache.set(geometry, blades);
      }
      if (typeof blades === "string") {
        stand(blades);
        continue;
      }
      const { harmonics } = plates;
      if (!geometryAttributed.has(geometry)) {
        geometryAttributed.add(geometry);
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
      }

      updateWorldPlacement(mesh);
      if (geometry.boundingBox === null) geometry.computeBoundingBox();
      const { top, maxSpread, unbounded } = measurePlacements(
        mesh,
        geometry.boundingBox!,
      );
      function rough(about: string, reason: string): void {
        setDrawFault(mesh, {
          code: ROUGH,
          about,
          category: "warning",
          message: `The wind-bending mesh "${mesh.name}" turns only roughly: ${reason}`,
        });
      }
      for (const { axis, reason } of result.warnings ?? []) rough(axis, reason);
      const highest: number = plates.peak(top);
      // Under shear the slope depends on the height, so Physics cannot tell it beforehand.
      if (plates.shear !== null && highest >= STEEP)
        rough(
          "beam.stiffness",
          `The wind at its height can turn a tip by ${highest.toFixed(1)} degrees, and the law of the beam holds well below ${STEEP}.`,
        );
      const peak: number = (highest * Math.PI) / 180;
      const reach: number = 2 *
        AutoMovieGeometryMath.sin(peak / 2) *
        blades.reach *
        maxSpread;

      const bend: IWindBend = {
        uniforms: {
          automovieBendMean: { value: vector(plates.mean) },
          automovieBendDirection: { value: vector(plates.direction) },
          automovieBendShear: {
            value: new THREE.Vector2(
              plates.shear?.height ?? 1,
              plates.shear?.exponent ?? 0,
            ),
          },
          automovieBendSlope: { value: plates.slope },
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

      // Grow the rest bounds by the reach, so culling never cuts a turned piece.
      const box: THREE.Box3 = geometry.boundingBox!.clone();
      if (geometry.boundingSphere === null) geometry.computeBoundingSphere();
      const sphere: THREE.Sphere = geometry.boundingSphere!.clone();
      geometry.boundingBox!.expandByScalar(reach);
      geometry.boundingSphere!.radius += reach;
      if (isInstancedMesh(mesh)) {
        mesh.boundingBox = null;
        mesh.boundingSphere = null;
      }
      if (isSkinnedMesh(mesh) || isBatchedMesh(mesh) || unbounded) {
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
      const deformation: IPlacedDeformation =
        createWindBendDeformation(bend);
      // Register restoration before mutating materials or shadow clones so any
      // partial-installation failure unwinds every binding and acquired copy.
      undo.push((): void => {
        mesh.material = own;
        mesh.customDepthMaterial = customDepthMaterial;
        mesh.customDistanceMaterial = customDistanceMaterial;
        bindVertexDeformations(mesh, others);
      });
      const copy = (source: THREE.Material): THREE.Material => {
        const made: THREE.Material = copyRenderMaterial(source);
        undo.push((): void => made.dispose());
        deformation.install(made);
        return made;
      };
      mesh.material = Array.isArray(own) ? own.map(copy) : copy(own);
      bindVertexDeformations(mesh, [deformation, ...others]);
      castVertexDeformations(mesh, (made: THREE.Material): void => {
        undo.push((): void => made.dispose());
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
    }
  } catch (error) {
    release({ error });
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
    dispose: (): void => release(),
  };
}

const STILL: string = "wind-bend-still";
const OTHERWISE: string = "wind-bend-partial";
const ROUGH: string = "wind-bend-rough";
/** Degrees of the turn at a slope of 1, from which on the beam law bounds nothing. */
const STEEP: number = 45;

/** Measure highest world Y and maximum scale anisotropy across all placements. */
function measurePlacements(
  mesh: THREE.Mesh,
  baseBox: THREE.Box3,
): { top: number; maxSpread: number; unbounded: boolean } {
  const transformed: THREE.Box3 = new THREE.Box3();
  if (!isInstancedMesh(mesh)) {
    transformed.copy(baseBox).applyMatrix4(mesh.matrixWorld);
    const placed = spread(mesh.matrixWorld);
    return {
      top: transformed.isEmpty() ? 0 : transformed.max.y,
      maxSpread: placed.ratio,
      unbounded: placed.unbounded,
    };
  }
  if (mesh.count <= 0) {
    transformed.copy(baseBox).applyMatrix4(mesh.matrixWorld);
    const placed = spread(mesh.matrixWorld);
    return {
      top: transformed.isEmpty() ? 0 : transformed.max.y,
      maxSpread: placed.ratio,
      unbounded: placed.unbounded,
    };
  }
  const own: THREE.Matrix4 = new THREE.Matrix4();
  const world: THREE.Matrix4 = new THREE.Matrix4();
  let top: number = -Infinity;
  let maxSpread: number = 1;
  let unbounded: boolean = false;
  for (let i: number = 0; i < mesh.count; ++i) {
    mesh.getMatrixAt(i, own);
    world.multiplyMatrices(mesh.matrixWorld, own);
    transformed.copy(baseBox).applyMatrix4(world);
    if (!transformed.isEmpty() && transformed.max.y > top)
      top = transformed.max.y;
    const placed = spread(world);
    if (placed.ratio > maxSpread) maxSpread = placed.ratio;
    if (placed.unbounded) unbounded = true;
  }
  return {
    top: top === -Infinity ? 0 : top,
    maxSpread,
    unbounded,
  };
}

/**
 * The greatest over the least scale of a placement without shear.
 * A collapsed zero-scale axis paired with a nonzero axis cannot be bounded by
 * finite local box padding, so it returns a finite fallback ratio and marks
 * culling bounds untrusted.
 */
function spread(place: THREE.Matrix4): { ratio: number; unbounded: boolean } {
  const e: number[] = place.elements;
  const s0: number = AutoMovieGeometryMath.hypot(e[0]!, e[1]!, e[2]!);
  const s1: number = AutoMovieGeometryMath.hypot(e[4]!, e[5]!, e[6]!);
  const s2: number = AutoMovieGeometryMath.hypot(e[8]!, e[9]!, e[10]!);
  const maxScale: number = Math.max(s0, s1, s2);
  if (maxScale <= 0) return { ratio: 0, unbounded: false };
  const minScale: number = Math.min(s0, s1, s2);
  if (minScale <= 0) {
    const smallestPositive: number = Math.min(
      s0 > 0 ? s0 : Infinity,
      s1 > 0 ? s1 : Infinity,
      s2 > 0 ? s2 : Infinity,
    );
    return {
      ratio: smallestPositive === Infinity ? 1 : maxScale / smallestPositive,
      unbounded: true,
    };
  }
  return { ratio: maxScale / minScale, unbounded: false };
}

function vector(
  { x, y, z }: { x: number; y: number; z: number },
): THREE.Vector3 {
  return new THREE.Vector3(x, y, z);
}

const TURN: number = 2 * Math.PI;
