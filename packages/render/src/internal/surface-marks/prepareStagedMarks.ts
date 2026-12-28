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
  rows: ReturnType<typeof prepareMotionRows> = prepareMotionRows(motion),
): ((second: number) => void) | null {
  const soft: readonly ISoft[] = rig.rig.links.flatMap((
    link,
  ): readonly ISoft[] =>
    link.solids.flatMap((solid): readonly ISoft[] => {
      const pressed: IAutoMovieRigMaterial.IPressed | undefined = rig.rig.materials?.find(
        ({ id }): boolean => id === solid.material,
      )?.pressed;
      const mesh: THREE.Object3D | undefined = parts.get(solid.id);
      return pressed && solid.kind !== "terrain" && mesh && isMesh(mesh) &&
          !isAutoMovieSkinnedMesh(mesh) && !mesh.morphTargetInfluences?.length
        ? [{ link: rig.links.findIndex(({ id }): boolean => id === link.id), solid, pressed, mesh }]
        : [];
    }));
  clearDrawFaults(object, "marks-coarse");
  clearDrawFaults(object, "marks-history");
  if (!soft.length) return null;
  let retained: ReturnType<typeof prepareSurfaceHistory> | undefined;
  let current: ReturnType<typeof prepareSurfaceHistory> | undefined;
  const writes: readonly ((second: number) => void)[] = soft.map(
    ({ link, solid, pressed, mesh }): (second: number) => void => {
      const keeps: number = pressed.keeps ?? 0;
      const history = keeps > 0 && (motion.history || motion.carried)
        ? (retained ??= prepareSurfaceHistory(motion, body, interval.end, rows, true))
        : (current ??= prepareSurfaceHistory(motion, body, interval.end, rows, false));
      const surface = history(link, matrixOf(solid.transform));
      if (!surface) return (): void => undefined;
      if (surface.missing) setDrawFault(object, {
        code: "marks-history",
        about: solid.id,
        message: `Earlier motion is unavailable for "${solid.id}". Only dents from the available motions are drawn.`,
      });
      const shape: IRedrawnShape = prepareRedrawnShape(mesh, own);
      const { draw, errors }: ReturnType<typeof markShape> = markShape(shape, {
        seconds: surface.seconds,
        greatest: pressed.greatest,
        keeps,
        presses: surface.presses,
      });
      if (errors.length) setDrawFault(object, {
        code: "marks-coarse",
        about: solid.id,
        category: "warning",
        message: `The dents in "${solid.id}" are drawn less exactly: ${errors.map(({ reason }): string => reason).join(" ")}`,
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
