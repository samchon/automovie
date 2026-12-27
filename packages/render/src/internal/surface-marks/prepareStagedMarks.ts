import { AutoMovieGeometrySurfaceMarks } from "@automovie/geometry";
import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigMaterial,
  IAutoMovieRigSolid,
  IAutoMovieRigidTransform,
  IAutoMovieStagedSample,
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
import type { IMotionRow } from "./IMotionRow";
import type { IPassingSolid } from "./IPassingSolid";
import { frameOfLink } from "./frameOfLink";
import { leastHalfOf } from "./leastHalfOf";
import { listPassingSolids } from "./listPassingSolids";
import { markShape } from "./markShape";
import { prepareMotionRows } from "./prepareMotionRows";
import { readStagedRows } from "./readStagedRows";
import { transformOf } from "./transformOf";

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
  if (!soft.length) return null;
  const read: IMotionRow | null = rows();
  if (!read) return null;

  const others: readonly IPassingSolid[] = listPassingSolids(
    motion,
    (number): boolean => number !== body,
  );
  // What was pressed before the seconds that are played is still seen in them.
  const samples: readonly IAutoMovieStagedSample[] = readStagedRows(
    read,
    { start: motion.interval.start, end: interval.end },
    others.reduce(
      (least, { solid }): number => Math.min(least, leastHalfOf(solid)),
      Infinity,
    ),
  );
  const seconds: readonly number[] = samples.map(
    ({ second }): number => second,
  );
  const writes: readonly ((second: number) => void)[] = soft.map(
    ({ link, solid, pressed, mesh }): (second: number) => void => {
      const shape: IRedrawnShape = prepareRedrawnShape(mesh, own);
      // The solid of a part stands where the part is drawn, so its axes are those of the mesh.
      const inLink: THREE.Matrix4 = matrixOf(solid.transform);
      const toMesh: readonly (THREE.Matrix4 | null)[] = samples.map((
        sample,
      ): THREE.Matrix4 | null =>
        frameOfLink(sample, body, link)?.multiply(inLink).invert() ?? null);
      const { draw, errors }: ReturnType<typeof markShape> = markShape(shape, {
        seconds,
        greatest: pressed.greatest,
        keeps: pressed.keeps ?? 0,
        presses: others.map((other): AutoMovieGeometrySurfaceMarks.IPress => ({
          solid: other.solid,
          places: samples.map((
            sample,
            row,
          ): IAutoMovieRigidTransform | null => {
            const frame: THREE.Matrix4 | null = frameOfLink(sample, other.body, other.link);
            const back: THREE.Matrix4 | null = toMesh[row]!;
            return frame && back ? transformOf(frame.premultiply(back)) : null;
          }),
        })),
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
