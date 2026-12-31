import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigMaterial,
  IAutoMovieRigSolid,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderBodyMotion } from "../../scene/mesh/IAutoMovieRenderBodyMotion";
import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import { clearDrawFaults } from "../draw-faults/clearDrawFaults";
import { setDrawFault } from "../draw-faults/setDrawFault";
import type { IOwnedResource } from "../scene-assembly/IOwnedResource";
import { isAutoMovieSkinnedMesh } from "../three-kinds/isAutoMovieSkinnedMesh";
import { isMesh } from "../three-kinds/isMesh";
import type { IRedrawnShape } from "../vessel-drawing/IRedrawnShape";
import { prepareRedrawnShape } from "../vessel-drawing/prepareRedrawnShape";
import { markShape } from "./markShape";
import { prepareMotionRows } from "./prepareMotionRows";
import { prepareSurfaceHistory } from "./prepareSurfaceHistory";

/**
 * Prepare the dents that the other bodies of a motion press into this one, such as
 * footprints in sand, the track of a wheel or the hollow under a sleeper.
 *
 * A part gives way where the solid with its id is of a matter with `pressed` rows. It is
 * then drawn at least as deep as the solids of the others stand in it, and the share
 * `keeps` of that depth stays. How deep they stand is the motion's own answer.
 *
 * A skin and a part with shapes of its own are not dented here.
 *
 * @returns What draws the dents of a second, or `null` when nothing of the body gives way.
 */
export function prepareStagedMarks(
  { object, parts }: Pick<IAutoMovieRenderModelObject, "object" | "parts">,
  rig: IAutoMovieResolvedRig,
  { motion, body, interval }: IAutoMovieRenderBodyMotion,
  own?: (resource: IOwnedResource) => void,
  rows?: ReturnType<typeof prepareMotionRows>,
): ((second: number) => void) | null {
  clearDrawFaults(object, "marks-coarse");
  clearDrawFaults(object, "marks-history");
  const pressedMaterials: Map<string, IAutoMovieRigMaterial.IPressed> = new Map();
  const seenMaterials: Set<string> = new Set();
  for (const material of rig.rig.materials ?? []) {
    const id: string = material.id;
    if (seenMaterials.has(id)) continue;
    seenMaterials.add(id);
    if (material.pressed !== undefined)
      pressedMaterials.set(id, material.pressed);
  }
  if (pressedMaterials.size === 0) return null;

  const linkIndex: Map<string, number> = new Map();
  for (let i: number = 0; i < rig.links.length; ++i) {
    const id: string = rig.links[i]!.id;
    if (!linkIndex.has(id)) linkIndex.set(id, i);
  }
  const soft: ISoft[] = [];
  for (const link of rig.rig.links) {
    for (const solid of link.solids) {
      const pressed: IAutoMovieRigMaterial.IPressed | undefined =
        solid.material === undefined
          ? undefined
          : pressedMaterials.get(solid.material);
      if (pressed === undefined || solid.kind === "terrain") continue;
      const mesh: THREE.Object3D | undefined = parts.get(solid.id);
      if (
        mesh !== undefined &&
        isMesh(mesh) &&
        !isAutoMovieSkinnedMesh(mesh) &&
        !mesh.morphTargetInfluences?.length
      ) {
        soft.push({
          link: linkIndex.get(link.id) ?? -1,
          solid,
          pressed,
          mesh,
        });
      }
    }
  }
  if (soft.length === 0) return null;
  const resolvedRows: ReturnType<typeof prepareMotionRows> =
    rows ?? prepareMotionRows(motion);
  let retained: ReturnType<typeof prepareSurfaceHistory> | undefined;
  let current: ReturnType<typeof prepareSurfaceHistory> | undefined;
  const writes: readonly ((second: number) => void)[] = soft.map(
    ({ link, solid, pressed, mesh }): (second: number) => void => {
      const keeps: number = pressed.keeps ?? 0;
      const history = keeps > 0 && (motion.history || motion.carried)
        ? (retained ??= prepareSurfaceHistory(motion, body, interval.end, resolvedRows, true))
        : (current ??= prepareSurfaceHistory(motion, body, interval.end, resolvedRows, false));
      if (!history) return (): void => undefined;
      const shape: IRedrawnShape = prepareRedrawnShape(mesh, own);
      const surface = history({
        link,
        inLink: matrixOf(solid.transform),
        box: new THREE.Box3().setFromBufferAttribute(shape.rest.attributes.position as THREE.BufferAttribute),
      });
      if (surface.missing) setDrawFault(object, {
        code: "marks-history",
        about: solid.id,
        message: `Earlier motion is unavailable for "${solid.id}". Only dents from the available motions are drawn.`,
      });
      const { draw, errors }: ReturnType<typeof markShape> = markShape(shape, {
        seconds: surface.seconds,
        greatest: pressed.greatest,
        keeps,
        presses: surface.presses,
      });
      const coarse: readonly string[] = [
        ...errors.map(({ reason }): string => reason),
        ...(surface.whole ? [] : ["What presses it is too fast for its size, so its track has gaps."]),
      ];
      if (coarse.length) setDrawFault(object, {
        code: "marks-coarse",
        about: solid.id,
        category: "warning",
        message: `The dents in "${solid.id}" are drawn less exactly: ${coarse.join(" ")}`,
      });
      return draw;
    },
  );
  return (second): void => {
    for (const write of writes) write(second);
  };
}

/** A part that gives way. */
interface ISoft {
  readonly link: number;
  readonly solid: IAutoMovieRigSolid & { readonly transform: IAutoMovieRigidTransform };
  readonly pressed: IAutoMovieRigMaterial.IPressed;
  readonly mesh: THREE.Mesh;
}

function matrixOf(
  { position, rotation }: IAutoMovieRigidTransform,
): THREE.Matrix4 {
  return new THREE.Matrix4().compose(
    new THREE.Vector3(position.x, position.y, position.z),
    new THREE.Quaternion(rotation.x, rotation.y, rotation.z, rotation.w),
    new THREE.Vector3(1, 1, 1),
  );
}
