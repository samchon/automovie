import {
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanArmTrajectoryTerms } from "../../posture/internal/HumanArmTrajectoryTerms";
import { prepareHumanAdaptiveKnots } from "../../posture/internal/prepareHumanAdaptiveKnots";
import { HumanPerformanceRead } from "./HumanPerformanceRead";
import type { PrepareHumanAdaptiveKnotsTolerance } from "../../posture/internal/PrepareHumanAdaptiveKnotsTolerance";
import type { IPrepareHumanKnotTrajectoryTrajectory } from "../../posture/internal/IPrepareHumanKnotTrajectoryTrajectory";

/*
 * A hand span's hand trajectory: the holder's displayed grip socket frame over the
 * span, solved once the performance's actions are prepared, so a read of the
 * held prop (`HumanPerformanceHoldKit`) reads this trajectory and never the
 * holder's live posture.
 *
 * The frame is carried as three points a hand length apart: the socket, and the
 * socket moved along the frame's `+X` and `+Z` by the holder's hand length.
 * Their nine coordinates are knotted by AutoKnots (Vitenti et al. 2024,
 * arXiv:2412.13423; `prepareHumanAdaptiveKnots`) to the arm solver's own
 * millimetre (`HumanArmTrajectoryTerms.TOLERANCE`). The grip is read
 * continuously so its spatial requirement decides the knot density. A read
 * takes the socket and the frame the two axes span, orthonormalized
 * (Gram-Schmidt). Action and overlay boundaries separate independently fitted
 * trajectories. They meet at the same sampled frame with zero fitted rates. When
 * the following action keeps the entry frame, its later frames cannot change
 * the earlier interpolation. Each custody instant inside the span (another
 * span of a prop it carries starts or ends: a handover's closing grip) is a
 * required knot, so the trajectory is the displayed hand there exactly and a
 * prop handed on at that second does not step by the trajectory's error (the
 * knots AutoKnots retains at event times).
 * Parameter self: The performance, its actions prepared.
 * Parameter grip: The hand span.
 * Parameter handoffs: The custody instants inside the span, film seconds.
 * Returns: The hand frame at a film second of the span.
 */
export function prepareHumanGripHand(
  self: IAutoMovieMotionHumanPerformanceState,
  grip: IAutoMovieMotionHumanPerformanceState.IGrip,
  handoffs: readonly number[] = [],
): (seconds: number) => IAutoMovieRigidTransform {
  // A hand that holds its prop from before the film (`IAutoMovieMotionHumanProp
  // .held`) is shown from the film's first second.
  const from: number = Math.max(0, grip.from);
  const to: number = Math.min(grip.to, self.duration);
  const person: ReturnType<typeof HumanPerformanceRead.person> =
    HumanPerformanceRead.person(self, grip.subject);
  const length: number = person.performer.body.measure.hand;
  function read(seconds: number): IAutoMovieRigidTransform {
    return HumanPerformanceRead.hand(self, grip.subject, grip.side, seconds);
  }
  if (to <= from) {
    const frame: IAutoMovieRigidTransform = read(from);
    return (): IAutoMovieRigidTransform => ({
      position: { ...frame.position },
      rotation: { ...frame.rotation },
    });
  }

  // The norm of three coordinate errors of size e is at most sqrt(3)e.
  const tolerance: PrepareHumanAdaptiveKnotsTolerance = {
    kind: "absolute",
    absolute: HumanArmTrajectoryTerms.TOLERANCE / (1000 * Math.sqrt(3)),
  };
  const readCoordinates: (seconds: number) => readonly number[] = prepare();
  return (seconds: number): IAutoMovieRigidTransform => {
    const v: readonly number[] = readCoordinates(
      Math.min(to, Math.max(from, seconds)),
    );
    const position: IAutoMovieVector3 = { x: v[0]!, y: v[1]!, z: v[2]! };
    const xAxis: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.subtract(
        { x: v[3]!, y: v[4]!, z: v[5]! },
        position,
      ),
    );
    const toward: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      { x: v[6]!, y: v[7]!, z: v[8]! },
      position,
    );
    const zAxis: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.subtract(
        toward,
        AutoMovieEngineVector3.scale(
          xAxis,
          AutoMovieEngineVector3.dot(toward, xAxis),
        ),
      ),
    );
    return {
      position,
      rotation: AutoMovieEngineMath.quaternionFromBasis(
        xAxis,
        AutoMovieEngineVector3.cross(zAxis, xAxis),
        zAxis,
      ),
    };
  };

  /*
   * Fit over each action interval using only that interval's hand frames.
   */
  function prepare(): (seconds: number) => readonly number[] {
    const breaks: Set<number> = new Set();
    for (const parts of [person.segments, person.overlays])
      for (const { entryTime, end } of parts) {
        if (from < entryTime && entryTime < to) breaks.add(entryTime);
        if (from < end && end < to) breaks.add(end);
      }
    if (breaks.size === 0)
      return prepareHumanAdaptiveKnots({
        from,
        to,
        evaluate: coordinates,
        tolerance,
        finest: FINEST,
        requiredTimes: handoffs,
      }).trajectory.position;

    const times: number[] = [
      from,
      ...[...breaks].sort((a: number, b: number): number => a - b),
      to,
    ];
    const trajectories: IPrepareHumanKnotTrajectoryTrajectory[] = [];
    let opening: readonly number[] = coordinates(from);
    for (let i: number = 0; i + 1 < times.length; ++i) {
      const start: number = times[i]!;
      const end: number = times[i + 1]!;
      const first: readonly number[] = opening;
      const last: readonly number[] = coordinates(end);
      trajectories.push(
        prepareHumanAdaptiveKnots({
          from: start,
          to: end,
          evaluate: (t: number): readonly number[] =>
            t === start ? first : t === end ? last : coordinates(t),
          tolerance,
          finest: FINEST,
          requiredTimes: handoffs,
        }).trajectory,
      );
      opening = last;
    }
    return (at: number): readonly number[] => {
      let low: number = 0;
      let high: number = trajectories.length - 1;
      while (low < high) {
        const mid: number = (low + high) >> 1;
        if (at < times[mid + 1]!) high = mid;
        else low = mid + 1;
      }
      return trajectories[low]!.position(at);
    };
  }

  /*
   * Position and two frame axes, with a Euclidean millimetre budget.
   */
  function coordinates(seconds: number): readonly number[] {
    const frame: IAutoMovieRigidTransform = read(seconds);
    const x: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      frame.position,
      AutoMovieEngineQuaternion.rotateVector(frame.rotation, {
        x: length,
        y: 0,
        z: 0,
      }),
    );
    const z: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      frame.position,
      AutoMovieEngineQuaternion.rotateVector(frame.rotation, {
        x: 0,
        y: 0,
        z: length,
      }),
    );
    return [
      frame.position.x,
      frame.position.y,
      frame.position.z,
      x.x,
      x.y,
      x.z,
      z.x,
      z.y,
      z.z,
    ];
  }
}

/*
 * The narrowest knot spacing a hand trajectory refines to, seconds: half a frame
 * at 60 frames a second. A solved arm that flips branch for an instant gives
 * the hand a millimetre jump no trajectory meets, and AutoKnots would halve around
 * it down to binary64's resolution of the second, one arm solve per knot; the
 * minimum-jerk spline through those crowded knots then rings by tenths of a
 * metre beside them. Bounded here, a span refines no finer than a frame
 * resolves, and a span that converges coarser keeps every knot it had.
 */
const FINEST: number = 1 / 120;
