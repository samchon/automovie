import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMath,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanBeneath } from "../../authoring/internal/prepareHumanBeneath";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { prepareHipJoints } from "../../posture/internal/prepareHipJoints";
import type { IHumanChangeKey } from "../../compose/prepared/IHumanChangeKey";
import { prepareHumanLegChange } from "../action-preparation/prepareHumanLegChange";
import { prepareHumanPart } from "../../compose/prepared/prepareHumanPart";
import { prepareHumanRootChange } from "../action-preparation/prepareHumanRootChange";
import type { HumanReachTrajectoryRead } from "./HumanReachTrajectoryRead";
import { prepareHumanLegGoal } from "../../compose/internal/prepareHumanLegGoal";

/** Prepare a level shift and close the opposite leg on its entry plant. */
export function prepareHumanReachLegShift(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  trajectory: ILegShiftTrajectory,
  actionEnd: number,
): IAutoMovieMotionHumanPreparedPart | undefined {
  const standing: AutoMovieHumanSide = side === "left" ? "right" : "left";
  const foot: IAutoMovieMotionHumanActionContext["entry"]["feet"][AutoMovieHumanSide] =
    context.entry.feet[standing];
  const plant: IAutoMovieMotionHumanEntryState.ISupport | undefined =
    context.entry.supports.find(
      ({ kind, part }): boolean => kind === "plant" && part === `${standing}Foot`,
    );
  const beneath: ReturnType<typeof prepareHumanBeneath> =
    prepareHumanBeneath(context);
  const hipsOf: ReturnType<typeof prepareHipJoints> = prepareHipJoints(
    context.body,
  );
  const { thigh, shank }: typeof context.body.measure = context.body.measure;
  const reach: number = thigh + shank;
  const fittedReach: number = reach - AutoMovieEngineFilmTolerance.REFINEMENT;
  const times: number[] = [trajectory.start];
  for (const { time } of trajectory.keys)
    if (time > times[times.length - 1]!) times.push(time);
  const end: number = trajectory.end ?? actionEnd;
  if (trajectory.end !== undefined && end > times[times.length - 1]!)
    times.push(end);
  const changes: IHumanChangeKey[] = [];
  let shifted: boolean = false;
  for (const time of times) {
    const base: IAutoMovieMotionHumanPosture = beneath(
      time === actionEnd
        ? AutoMovieEngineMath.adjacentFloat64(time, false)
        : time,
    );
    let root: IAutoMovieVector3 = base.root;
    if (time !== trajectory.start && time !== trajectory.end) {
      const goal: IAutoMovieVector3 = trajectory.read(base, time).point;
      const hips: Record<AutoMovieHumanSide, IAutoMovieVector3> = hipsOf(
        base.root,
        humanPostureHeading(base),
        base.joints.hips,
      );
      if (AutoMovieEngineVector3.distance(hips[side], goal) > reach) {
        if (!foot.planted || plant === undefined)
          throw new AutoMovieMotionHumanRefusal({
            kind: "base",
            axis: "shift",
            value: standing,
            reason: "a level reaching shift needs the opposite foot planted",
            fix: "plant the other foot before the leg reaches",
          });
        const reaching: IReachDisc | undefined = reachDisc(
          hips[side],
          goal,
          fittedReach,
        );
        const support: IReachDisc | undefined = reachDisc(
          hips[standing],
          foot.ankle,
          reach,
        );
        const move: IAutoMovieVector3 | undefined =
          reaching === undefined || support === undefined
            ? undefined
            : nearestInDiscs(reaching, support);
        if (move === undefined)
          throw new AutoMovieMotionHumanRefusal({
            kind: "reach",
            axis: "shift",
            value: { time, goal },
            reason: "no level root shift keeps both ankles within reach",
            fix: "bring the goal nearer or set the supporting foot closer",
          });
        root = AutoMovieEngineVector3.add(base.root, move);
        shifted = true;
      }
    }
    changes.push({
      type: "stop",
      time,
      beneath: base,
      changed: { ...base, root },
    });
  }
  if (!shifted || plant === undefined) return undefined;
  const stand: ReturnType<typeof prepareHumanLegGoal> = prepareHumanLegGoal(
    context.body,
    standing,
    foot,
    true,
  );
  for (const { changed } of changes)
    changed.limbs = { [`${standing}Leg`]: stand(changed) };
  const tracks: IAutoMovieMotionHumanPreparedTrack[] = [
    ...prepareHumanRootChange(changes, trajectory.start, end),
    ...prepareHumanLegChange(context, changes, standing, trajectory.start, end),
  ];
  return prepareHumanPart({
    tracks,
    contacts: [
      { ...plant, start: trajectory.start / actionEnd, end: end / actionEnd },
    ],
  });
}

interface ILegShiftTrajectory {
  start: number;
  end?: number;
  keys: readonly ILegShiftKey[];
  read: HumanReachTrajectoryRead;
}

interface ILegShiftKey {
  time: number;
}

interface IReachDisc {
  center: IAutoMovieVector3;
  radius: number;
}

/** Slice the three-dimensional reach sphere at the hip's fixed height. */
function reachDisc(
  hip: IAutoMovieVector3,
  ankle: IAutoMovieVector3,
  reach: number,
): IReachDisc | undefined {
  const delta: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(ankle, hip);
  const squared: number = reach * reach - delta.y * delta.y;
  return squared < 0
    ? undefined
    : {
        center: { x: delta.x, y: 0, z: delta.z },
        radius: Math.sqrt(squared),
      };
}

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/** The displacement closest to zero in the two reach discs. */
function nearestInDiscs(
  first: IReachDisc,
  second: IReachDisc,
): IAutoMovieVector3 | undefined {
  const one: IAutoMovieVector3 = nearestInDisc(first);
  if (contains(second, one)) return one;
  const two: IAutoMovieVector3 = nearestInDisc(second);
  if (contains(first, two)) return two;
  // Both constraints bind. Eberly, Intersection of Linear and Circular
  // Components in 2D, section 4, constructs the common chord.
  // https://www.geometrictools.com/Documentation/IntersectionLine2Circle2.pdf
  const delta: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    second.center,
    first.center,
  );
  const distance: number = AutoMovieEngineVector3.length(delta);
  if (
    distance === 0 ||
    distance > first.radius + second.radius ||
    distance < Math.abs(first.radius - second.radius)
  )
    return undefined;
  const along: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    delta,
    1 / distance,
  );
  const offset: number =
    (first.radius ** 2 - second.radius ** 2 + distance ** 2) / (2 * distance);
  const center: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
    first.center,
    along,
    offset,
  );
  const half: number = Math.sqrt(Math.max(0, first.radius ** 2 - offset ** 2));
  const across: IAutoMovieVector3 = { x: -along.z, y: 0, z: along.x };
  return AutoMovieEngineVector3.addScaled(
    center,
    across,
    AutoMovieEngineVector3.dot(center, across) > 0 ? -half : half,
  );
}

function nearestInDisc({ center, radius }: IReachDisc): IAutoMovieVector3 {
  const distance: number = AutoMovieEngineVector3.length(center);
  return distance <= radius
    ? ZERO
    : AutoMovieEngineVector3.scale(center, (distance - radius) / distance);
}

function contains(disc: IReachDisc, point: IAutoMovieVector3): boolean {
  return AutoMovieEngineVector3.distance(disc.center, point) <= disc.radius;
}
