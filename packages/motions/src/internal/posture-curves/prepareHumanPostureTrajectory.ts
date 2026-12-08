import {
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { ZERO_TUPLE } from "../reference-frames/ZERO_TUPLE";
import type { IHumanKnot } from "./IHumanKnot";
import type { IHumanPostureTrajectoryHeld } from "./IHumanPostureTrajectoryHeld";
import type { IHumanPostureTrajectoryTraced } from "./IHumanPostureTrajectoryTraced";
import type { IPrepareHumanKnotTrajectoryTrajectory } from "./IPrepareHumanKnotTrajectoryTrajectory";
import type { IPrepareHumanPostureTrajectoryKnot } from "./IPrepareHumanPostureTrajectoryKnot";
import { prepareHumanKnotTrajectory } from "./prepareHumanKnotTrajectory";
import { prepareHumanLastAtOrBelow } from "./prepareHumanLastAtOrBelow";
import { prepareHumanPostureTrajectoryPointAt as pointAt } from "./prepareHumanPostureTrajectoryPointAt";

/**
 * Prepare a posture trajectory through key postures solved in preparation and
 * return its pure reader.
 *
 * Every continuous field of the knots' postures becomes one coordinate of a
 * knot trajectory (`prepareHumanKnotTrajectory`, a minimum-jerk path through the knots
 * at their seconds after Flash and Hogan 1985, J. Neurosci. 5(7):1688, at rest
 * at the first and the last knot): the root, the heading unwrapped knot to knot
 * so it turns the short way, the tips, each joint's clinical angles (a joint a
 * knot leaves out at zero), each unwrapped the same way so a twist through ±180
 * degrees takes the short way, and, for a limb every knot sets, its goal's
 * point, bend, contact and rotation, the rotation kept in the previous knot's
 * hemisphere and normalized after the read. A limb only some knots set, a
 * goal's other fields and the posture's own rotation and digits are taken from
 * the last knot at or before the instant. A read evaluates the trajectory once, so
 * it answers any instant in any order with no search beyond the trajectory's own.
 * Parameter knots: The key postures at their seconds, one or more, the seconds
 * strictly ascending.
 * Returns: The posture at a second, the first knot's before the first second
 * and the last knot's after the last.
 */
export function prepareHumanPostureTrajectory(
  knots: readonly IPrepareHumanPostureTrajectoryKnot[],
): (t: number) => IAutoMovieMotionHumanPosture {
  const first: IAutoMovieMotionHumanPosture = knots[0]!.posture;
  const bones: AutoMovieHumanoidBone[] = Object.keys(
    Object.assign(
      {},
      ...knots.map(
        (
          knot: IPrepareHumanPostureTrajectoryKnot,
        ): IAutoMovieMotionHumanPosture["joints"] => knot.posture.joints,
      ),
    ),
  ) as AutoMovieHumanoidBone[];
  const limbs: AutoMovieHumanLimb[] = (
    Object.keys(first.limbs) as AutoMovieHumanLimb[]
  ).filter((limb: AutoMovieHumanLimb): boolean =>
    knots.every(
      (knot: IPrepareHumanPostureTrajectoryKnot): boolean =>
        knot.posture.limbs[limb] !== undefined,
    ),
  );
  const contacted: AutoMovieHumanLimb[] = limbs.filter(
    (limb: AutoMovieHumanLimb): boolean =>
      knots.every(
        (knot: IPrepareHumanPostureTrajectoryKnot): boolean =>
          knot.posture.limbs[limb]!.contact !== undefined,
      ),
  );
  const rotated: AutoMovieHumanLimb[] = limbs.filter(
    (limb: AutoMovieHumanLimb): boolean =>
      knots.every(
        (knot: IPrepareHumanPostureTrajectoryKnot): boolean =>
          knot.posture.limbs[limb]!.rotation !== undefined,
      ),
  );

  // Each field along the knots, continued from the knot before.
  const yaws: readonly number[] = knots.reduce(
    (before: readonly number[], { posture }): readonly number[] => {
      const yaw: number = before.at(-1) ?? first.yaw;
      return [
        ...before,
        yaw + AutoMovieEngineMath.wrapDegrees(posture.yaw - yaw),
      ];
    },
    [],
  );
  const angles: (readonly (readonly number[])[])[] = bones.map((bone) =>
    knots.reduce(
      (
        rows: readonly (readonly number[])[],
        { posture },
      ): readonly (readonly number[])[] => {
        const raw: readonly number[] = posture.joints[bone] ?? ZERO_TUPLE;
        const before: readonly number[] | undefined = rows.at(-1);
        return [
          ...rows,
          before === undefined
            ? raw
            : raw.map(
                (v: number, i: number): number =>
                  v - 360 * Math.round((v - before[i]!) / 360),
              ),
        ];
      },
      [],
    ),
  );
  const turns: (readonly IAutoMovieQuaternion[])[] = rotated.map((limb) =>
    knots.reduce(
      (
        rows: readonly IAutoMovieQuaternion[],
        { posture },
      ): readonly IAutoMovieQuaternion[] => {
        const q: IAutoMovieQuaternion = posture.limbs[limb]!.rotation!;
        const near: IAutoMovieQuaternion = rows.at(-1) ?? q;
        const sign: number =
          q.x * near.x + q.y * near.y + q.z * near.z + q.w * near.w < 0
            ? -1
            : 1;
        return [
          ...rows,
          { x: sign * q.x, y: sign * q.y, z: sign * q.z, w: sign * q.w },
        ];
      },
      [],
    ),
  );

  // Each knot's coordinates, in the layout the reader takes them back from.
  const positions: number[][] = knots.map(
    ({ posture: p }: IPrepareHumanPostureTrajectoryKnot, k): number[] => [
      p.root.x,
      p.root.y,
      p.root.z,
      yaws[k]!,
      p.pitch,
      p.roll,
      ...angles.flatMap((rows): readonly number[] => rows[k]!),
      ...limbs.flatMap((limb): number[] => {
        const goal: IAutoMovieHumanLimbGoal = p.limbs[limb]!;
        return [
          ...AutoMovieEngineVector3.toTuple(goal.point),
          ...AutoMovieEngineVector3.toTuple(goal.bend),
        ];
      }),
      ...contacted.flatMap((limb): number[] =>
        AutoMovieEngineVector3.toTuple(p.limbs[limb]!.contact!),
      ),
      ...turns.flatMap((rows): number[] => {
        const q: IAutoMovieQuaternion = rows[k]!;
        return [q.x, q.y, q.z, q.w];
      }),
    ],
  );
  const times: number[] = knots.map(
    (knot: IPrepareHumanPostureTrajectoryKnot): number => knot.time,
  );
  const trajectory: IPrepareHumanKnotTrajectoryTrajectory = prepareHumanKnotTrajectory(
    positions.map((position: number[]): IHumanKnot => ({ position, dwell: 0 })),
    { kind: "fixed", times },
  );

  // Where each field stands among the coordinates.
  const limbStart: number = 6 + 3 * bones.length;
  const contactStart: number = limbStart + 6 * limbs.length;
  const turnStart: number = contactStart + 3 * contacted.length;
  const joint: readonly { bone: AutoMovieHumanoidBone; at: number }[] = bones.map(
    (
      bone: AutoMovieHumanoidBone,
      b: number,
    ): { bone: AutoMovieHumanoidBone; at: number } => ({ bone, at: 6 + 3 * b }),
  );
  const traced: readonly IHumanPostureTrajectoryTraced[] = limbs.map(
    (limb: AutoMovieHumanLimb, l: number): IHumanPostureTrajectoryTraced => {
      const contact: number = contacted.findIndex(
        (own: AutoMovieHumanLimb): boolean => own === limb,
      );
      const turn: number = rotated.findIndex(
        (own: AutoMovieHumanLimb): boolean => own === limb,
      );
      return {
        limb,
        point: limbStart + 6 * l,
        bend: limbStart + 6 * l + 3,
        contact: contact === -1 ? undefined : contactStart + 3 * contact,
        turn: turn === -1 ? undefined : turnStart + 4 * turn,
      };
    },
  );

  // What each knot holds until the next: the limbs only some knots set, the
  // traced limbs' other fields and the posture's own rotation and digits.
  const held: readonly IHumanPostureTrajectoryHeld[] = knots.map(({ posture }: IPrepareHumanPostureTrajectoryKnot): IHumanPostureTrajectoryHeld => ({
    limbs: Object.fromEntries(
      Object.entries(posture.limbs).filter(([name]): boolean =>
        limbs.every((limb): boolean => limb !== name),
      ),
    ) as IAutoMovieMotionHumanPosture["limbs"],
    goals: limbs.map(
      (limb): IAutoMovieHumanLimbGoal => posture.limbs[limb]!,
    ),
    rest: {
      ...(posture.rotation === undefined ? {} : { rotation: posture.rotation }),
      ...(posture.digits === undefined ? {} : { digits: posture.digits }),
    },
  }));
  const find: ReturnType<typeof prepareHumanLastAtOrBelow> = prepareHumanLastAtOrBelow(
    times,
    knots.length - 1,
  );
  return (t: number): IAutoMovieMotionHumanPosture => {
    const c: number[] = trajectory.position(t);
    const { limbs: kept, goals, rest } = held[find(t)]!;
    const joints: IAutoMovieMotionHumanPosture["joints"] = {};
    for (const { bone, at } of joint)
      joints[bone] = [c[at]!, c[at + 1]!, c[at + 2]!];
    const out: IAutoMovieMotionHumanPosture["limbs"] = { ...kept };
    traced.forEach(({ limb, point, bend, contact, turn }, l): void => {
      out[limb] = {
        ...goals[l]!,
        point: pointAt(c, point),
        bend: pointAt(c, bend),
        ...(contact === undefined ? {} : { contact: pointAt(c, contact) }),
        ...(turn === undefined
          ? {}
          : {
              rotation: AutoMovieEngineQuaternion.normalize({
                x: c[turn]!,
                y: c[turn + 1]!,
                z: c[turn + 2]!,
                w: c[turn + 3]!,
              }),
            }),
      };
    });
    return {
      root: pointAt(c, 0),
      yaw: c[3]!,
      pitch: c[4]!,
      roll: c[5]!,
      joints,
      limbs: out,
      ...rest,
    };
  };
}
