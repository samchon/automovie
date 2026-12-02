import type {
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionHumanBend,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { placeHumanHandSurface } from "../../posture/internal/placeHumanHandSurface";
import type { useToolCycle } from "./useToolCycle";
import type { IHumanMinimumJerkSplineDerivatives } from "../../posture/internal/IHumanMinimumJerkSplineDerivatives";
import { prepareHumanMinimumJerkSplineQuintic } from "../../posture/internal/humanMinimumJerkSplineQuintic";
import { humanMinimumJerkSplineCyclic } from "../../posture/internal/humanMinimumJerkSplineCyclic";
import type { IToolWork } from "../../compose/tool/IToolWork";

/*
 * A reader of the hand's complete grip goal at a second: the work's cycle at its stroke
 * period between the ready and recovery instants and its half-phase edge
 * outside them, with the arm's bend on a via-point trajectory.
 *
 * The bend is solved only at the cycle's knots, when the plan is made
 * (`AutoMovieMotionHumanBend.solve` on the entry's trunk). Between knots it
 * runs on the minimum-jerk path through them, the via-point solution of Flash
 * and Hogan 1985 (J Neurosci 5(7):1688-1703) in its periodic form
 * (`humanMinimumJerkSplineCyclic`): quintic segments whose jerk and snap are
 * continuous at every knot, the last joined to the first across the cycle. A
 * read evaluates the path; it solves nothing.
 * Parameter prepared: What the plan prepared for it.
 * Returns: The plan's `target`.
 */
export function prepareUseToolTarget(
  prepared: useToolTarget.IPrepared,
): (
  posture: IAutoMovieMotionHumanPosture,
  t: number,
) => IAutoMovieMotionHumanArmTarget.ITarget {
  const {
    cycle,
    amplitude,
    ready,
    recover,
    edge,
    phaseAt,
    arm,
    gripOffset,
  }: useToolTarget.IPrepared = prepared;

  // The bend at each knot, solved once on the entry's trunk.
  const solved: IAutoMovieVector3[] = Array.from(
    { length: useToolTarget.KNOTS },
    (_: unknown, j: number): IAutoMovieVector3 => {
      const at: ReturnType<useToolTarget.IPrepared["cycle"]> = cycle(
        j / useToolTarget.KNOTS,
      );
      return AutoMovieMotionHumanBend.solve({
        ...arm,
        point: placeHumanHandSurface(gripOffset, at.grip, at.rotation).point,
        rotation: at.rotation,
        fallback: "hang",
      });
    },
  );
  const h: number = 1 / useToolTarget.KNOTS;
  const times: number[] = solved.map(
    (_: IAutoMovieVector3, j: number): number => j * h,
  );
  const x: number[][] = solved.map((p: IAutoMovieVector3): number[] => [
    p.x,
    p.y,
    p.z,
  ]);
  const bendAt: (ratio: number) => IAutoMovieVector3 =
    useToolTarget.prepareTrajectory(
      x,
      humanMinimumJerkSplineCyclic(times, x, 1),
      h,
    );

  // The edge holds the half phase, a knot.
  const held: IAutoMovieVector3 = solved[useToolTarget.KNOTS / 2]!;
  return (
    _posture: IAutoMovieMotionHumanPosture,
    t: number,
  ): IAutoMovieMotionHumanArmTarget.ITarget => {
    const working: boolean = ready <= t && t < recover;
    const ratio: number = phaseAt(t);
    const at: ReturnType<useToolTarget.IPrepared["cycle"]> = working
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

/*
 * The `target` of `the tool planner`, built from what that plan prepared.
 */
export namespace useToolTarget {
  /*
   * What `the tool planner` prepared for its `target`.
   */
  export interface IPrepared {
    /*
     * The work's hand at a ratio, 0 at a contact and periodic in 1, its free
     * excursion scaled by an amplitude.
     */
    cycle: (
      ratio: number,
      amplitude?: number,
    ) => Pick<IToolWork, useToolCycle.PlanCycle>;

    /*
     * The stroke amplitude at a second of the work, 1 at its two ends.
     */
    amplitude: (t: number) => number;

    /*
     * Seconds at which the work begins.
     */
    ready: number;

    /*
     * Seconds at which the recovery begins.
     */
    recover: number;

    /*
     * The hand at the cycle's half phase, held outside the work.
     */
    edge: ReturnType<IPrepared["cycle"]>;

    /*
     * The work's phase at an action second, held at its edge outside the work.
     */
    phaseAt: (t: number) => number;

    /*
     * The body, the entry trunk both arms share and the arm the elbow is solved on, also
     * used to choose the saw slope.
     */
    arm: Pick<
      IAutoMovieMotionHumanBend.ISolve,
      "body" | "posture" | "trunk" | "side"
    >;

    /*
     * The grip's offset in the hand's frame.
     */
    gripOffset: IAutoMovieVector3;
  }

  /*
   * The cycle's knots: the phases where its sinusoid is at an extreme or an
   * inflection, the quarter phases, at which the bend is solved once. These are
   * the sinusoid's analytic branch points, exact in closed form, so no adaptive
   * placement (`prepareHumanAdaptiveKnots`) has a knot to add between them.
   */
  export const KNOTS: number = 4;

  /*
   * A reader of the bend's trajectory at a ratio of the cycle: the minimum-jerk
   * segment between the two knots around it (`humanMinimumJerkSplineQuintic`),
   * the wrap segment from the last knot to the first.
   * Parameter x: The knots' places, world metres.
   * Parameter path: Each knot's velocity and acceleration on the periodic path.
   * Parameter h: The ratio between two knots.
   * Returns: A reader of the elbow's place, world metres, by the ratio, in [0, 1).
   */
  export function prepareTrajectory(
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
}
