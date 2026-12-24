import { AutoMovieGeometrySurfaceMarks } from "@automovie/geometry";
import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigidTransform,
  IAutoMovieRigMaterial,
  IAutoMovieRigSolid,
  IAutoMovieStagedSample,
} from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";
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
import { leastHalfOf } from "./leastHalfOf";
import { markShape } from "./markShape";

/** Seconds between two readings of what presses. */
const STEP: number = 1 / 30;

/** Most readings in one step, for a link that moves faster than its marks are seen. */
const MOST: number = 8;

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
): ((second: number) => void) | null {
  const soft: readonly ISoft[] = rig.rig.links.flatMap((link): readonly ISoft[] =>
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
  const { value: reader }: ReturnType<typeof AutoMovieKinematicsMotionPlaying.prepare> =
    AutoMovieKinematicsMotionPlaying.prepare({ motion });
  if (!reader) return null;

  const others: readonly IOther[] = motion.bodies.flatMap(
    ({ rig: other }, number): readonly IOther[] => number === body
      ? []
      : other.links.flatMap(({ id }, link): readonly IOther[] =>
        (other.rig.links.find((one): boolean => one.id === id)?.solids ?? []).map(
          (solid): IOther => ({ body: number, link, solid }),
        )),
  );
  const samples: readonly IAutoMovieStagedSample[] = readingsOf(
    (second): IAutoMovieStagedSample => reader.read({ second }),
    interval.start,
    interval.end,
    others.reduce((least, { solid }): number => Math.min(least, leastHalfOf(solid)), Infinity),
  );
  const seconds: readonly number[] = samples.map(({ second }): number => second);
  const writes: readonly ((second: number) => void)[] = soft.map(
    ({ link, solid, pressed, mesh }): (second: number) => void => {
      const shape: IRedrawnShape = prepareRedrawnShape(mesh, own);
      // The solid of a part stands where the part is drawn, so its axes are those of the mesh.
      const inLink: THREE.Matrix4 = matrixOf(solid.transform);
      const toMesh: readonly (THREE.Matrix4 | null)[] = samples.map((sample): THREE.Matrix4 | null =>
        frameOf(sample, body, link)?.multiply(inLink).invert() ?? null);
      const { draw, errors }: ReturnType<typeof markShape> = markShape(shape, {
        seconds,
        greatest: pressed.greatest,
        keeps: pressed.keeps ?? 0,
        presses: others.map((other): AutoMovieGeometrySurfaceMarks.IPress => ({
          solid: other.solid,
          places: samples.map((sample, row): IAutoMovieRigidTransform | null => {
            const frame: THREE.Matrix4 | null = frameOf(sample, other.body, other.link);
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

/** A solid of another body. */
interface IOther {
  readonly body: number;
  readonly link: number;
  readonly solid: IAutoMovieRigSolid;
}

/**
 * Read a motion so often that no link goes farther than `move` between two readings. That
 * is half the least side of what presses, so the marks of two readings overlap in a track.
 */
function readingsOf(
  read: (second: number) => IAutoMovieStagedSample,
  start: number,
  end: number,
  move: number,
): readonly IAutoMovieStagedSample[] {
  const count: number = Math.max(1, Math.ceil((end - start) / STEP));
  const out: IAutoMovieStagedSample[] = [read(start)];
  for (let step: number = 1; step <= count; ++step) {
    const [from, to]: readonly [number, number] = [step - 1, step].map(
      (one): number => start + ((end - start) * one) / count,
    ) as [number, number];
    const next: IAutoMovieStagedSample = read(to);
    const parts: number = Math.min(MOST, Math.ceil(wayOf(out.at(-1)!, next) / move) || 1);
    for (let part: number = 1; part < parts; ++part)
      out.push(read(from + ((to - from) * part) / parts));
    out.push(next);
  }
  return out;
}

/** The greatest way of a link between two samples, metres. */
function wayOf(
  { bodies }: IAutoMovieStagedSample,
  next: IAutoMovieStagedSample,
): number {
  let way: number = 0;
  for (const [number, a] of bodies.entries()) {
    const b: IAutoMovieStagedSample["bodies"][number] = next.bodies[number]!;
    if (a.type !== "present" || b.type !== "present") continue;
    for (let at: number = 0; at < a.frames.length; at += 7)
      way = Math.max(way, Math.hypot(
        a.frames[at]! - b.frames[at]!,
        a.frames[at + 1]! - b.frames[at + 1]!,
        a.frames[at + 2]! - b.frames[at + 2]!,
      ));
  }
  return way;
}

function frameOf(
  { bodies }: IAutoMovieStagedSample,
  body: number,
  link: number,
): THREE.Matrix4 | null {
  const sample: IAutoMovieStagedSample["bodies"][number] = bodies[body]!;
  if (sample.type !== "present") return null;
  return new THREE.Matrix4().compose(
    new THREE.Vector3().fromArray(sample.frames, 7 * link),
    new THREE.Quaternion().fromArray(sample.frames, 7 * link + 3),
    new THREE.Vector3(1, 1, 1),
  );
}

function matrixOf({ position, rotation }: IAutoMovieRigidTransform): THREE.Matrix4 {
  return new THREE.Matrix4().compose(
    new THREE.Vector3(position.x, position.y, position.z),
    new THREE.Quaternion(rotation.x, rotation.y, rotation.z, rotation.w),
    new THREE.Vector3(1, 1, 1),
  );
}

function transformOf(matrix: THREE.Matrix4): IAutoMovieRigidTransform {
  const position: THREE.Vector3 = new THREE.Vector3();
  const rotation: THREE.Quaternion = new THREE.Quaternion();
  matrix.decompose(position, rotation, new THREE.Vector3());
  return {
    position: { x: position.x, y: position.y, z: position.z },
    rotation: { x: rotation.x, y: rotation.y, z: rotation.z, w: rotation.w },
  };
}
