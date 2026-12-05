import type {
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import type {
  IHumanMinimumJerkSplineDerivatives,
} from "../posture-curves/IHumanMinimumJerkSplineDerivatives";
import {
  humanMinimumJerkSplineCyclic,
} from "../posture-curves/humanMinimumJerkSplineCyclic";
import {
  prepareHumanMinimumJerkSplineQuintic,
} from "../posture-curves/prepareHumanMinimumJerkSplineQuintic";
import type { IToolGripPose } from "./IToolGripPose";

/**
 * A reader of the hand's complete grip goal at a second: the work's cycle at its stroke
 * period between the ready and recovery instants and its half-phase edge
 * outside them, with the arm's bend on a via-point trajectory.
 *
 * Preparation supplies the bend on the entry trunk at each cycle knot.
 * Between knots it runs on the minimum-jerk path through them, the via-point solution of Flash
 * and Hogan 1985 (J Neurosci 5(7):1688-1703) in its periodic form
 * (`humanMinimumJerkSplineCyclic`): quintic segments whose jerk and snap are
 * continuous at every knot, the last joined to the first across the cycle. A
 * read evaluates the path; it solves nothing.
 * Parameter prepared: What the plan prepared for it.
 * Returns: The plan's `target`.
 */
export function prepareUseToolTarget(
  prepared: IToolTargetInput,
): (
  posture: IAutoMovieMotionHumanPosture,
  t: number,
) => IAutoMovieMotionHumanArmTarget.ITarget {
  const { cycle, amplitude, ready, recover, edge, phaseAt, bend } = prepared;

  // The bend at each knot, solved once on the entry's trunk.
  const solved: IAutoMovieVector3[] = Array.from(
    { length: KNOTS },
    (_: unknown, j: number): IAutoMovieVector3 => {
      const at: ReturnType<IToolTargetInput["cycle"]> = cycle(
        j / KNOTS,
      );
      return bend(at, j === 0);
    },
  );
  const h: number = 1 / KNOTS;
  const times: number[] = solved.map(
    (_: IAutoMovieVector3, j: number): number => j * h,
  );
  const x: number[][] = solved.map((p: IAutoMovieVector3): number[] => [
    p.x,
    p.y,
    p.z,
  ]);
  const bendAt: (ratio: number) => IAutoMovieVector3 =
    prepareTrajectory(
      x,
      humanMinimumJerkSplineCyclic(times, x, 1),
      h,
    );

  // The edge holds the half phase, a knot.
  const held: IAutoMovieVector3 = solved[KNOTS / 2]!;
  return (
    _posture: IAutoMovieMotionHumanPosture,
    t: number,
  ): IAutoMovieMotionHumanArmTarget.ITarget => {
    const working: boolean = ready <= t && t < recover;
    const ratio: number = phaseAt(t);
    const at: ReturnType<IToolTargetInput["cycle"]> = working
      ? cycle(ratio, amplitude(t))
      : edge;
    return {
      surface: "grip",
      shape: "relaxed",
      point: at.grip,
      rotation: at.rotation,
      bend: working ? bendAt(ratio) : { ...held },
    };
  };
}

/** Inputs prepared for a periodic grip and bend target. */
interface IToolTargetInput {
  /**
   * The work's hand at a ratio, 0 at a contact and periodic in 1, its free
   * excursion scaled by an amplitude.
   */
  cycle: (
    ratio: number,
    amplitude?: number,
  ) => IToolGripPose;

  /**
   * The stroke amplitude at a second of the work, 1 at its two ends.
   */
  amplitude: (t: number) => number;

  /**
   * Seconds at which the work begins.
   */
  ready: number;

  /**
   * Seconds at which the recovery begins.
   */
  recover: number;

  /**
   * The hand at the cycle's half phase, held outside the work.
   */
  edge: ReturnType<IToolTargetInput["cycle"]>;

  /**
   * The work's phase at an action second, held at its edge outside the work.
   */
  phaseAt: (t: number) => number;

  /**
   * Read the elbow at a cycle knot using the same prepared arm and wrist
   * geometry as the working pose's admission. The first knot is phase zero.
   */
  bend: (
    pose: ReturnType<IToolTargetInput["cycle"]>,
    first: boolean,
  ) => IAutoMovieVector3;
}

/** Quarter-phase knots where the cycle changes curvature or direction. */
const KNOTS: number = 4;

/** Read the minimum-jerk elbow spline between prepared knots. */
function prepareTrajectory(
  x: readonly (readonly number[])[],
  path: readonly IHumanMinimumJerkSplineDerivatives[],
  h: number,
): (ratio: number) => IAutoMovieVector3 {
  const segments: readonly ((u: number) => number[])[] = x.map(
    (place: readonly number[], k: number): ((u: number) => number[]) => {
      const next: number = (k + 1) % x.length;
      return prepareHumanMinimumJerkSplineQuintic(
        place,
        x[next]!,
        path[k]!.velocity,
        path[next]!.velocity,
        path[k]!.acceleration,
        path[next]!.acceleration,
        h,
      );
    },
  );
  return (ratio: number): IAutoMovieVector3 => {
    const k: number = Math.min(segments.length - 1, Math.floor(ratio / h));
    const p: number[] = segments[k]!((ratio - k * h) / h);
    return { x: p[0]!, y: p[1]!, z: p[2]! };
  };
}
