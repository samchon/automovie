import type {
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  humanMinimumJerkSplineCyclic,
} from "../posture-curves/humanMinimumJerkSplineCyclic";
import type { IToolTargetInput } from "./prepare-use-tool-target/IToolTargetInput";
import { KNOTS } from "./prepare-use-tool-target/KNOTS";
import { prepareTrajectory } from "./prepare-use-tool-target/prepareTrajectory";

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
