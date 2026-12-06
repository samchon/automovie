import {
  AutoMovieEngineRomTolerance,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieMotionHumanArmTrajectory,
} from "@automovie/interface";

import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../../../../../../packages/motions/src/internal/body-kinematics/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import { prepareClampHumanArmJoint } from "../../../../../../packages/motions/src/internal/arm-trajectory/kinematics/prepareClampHumanArmJoint";
import { prepareEncodeHumanArm } from "../../../../../../packages/motions/src/internal/arm-placement/prepareEncodeHumanArm";
import {
  prepareHumanArmTrajectoryContext,
} from "../../../../../../packages/motions/src/internal/arm-trajectory/prepareHumanArmTrajectoryContext";
import { prepareHumanArmTrajectoryEvaluate } from "../../../../../../packages/motions/src/internal/arm-trajectory/solver/prepareHumanArmTrajectoryEvaluate";
import { preparePlaceHumanArm } from "../../../../../../packages/motions/src/internal/arm-placement/preparePlaceHumanArm";
import type { IProblem as IHumanArmTrajectoryProblem } from "../../../../../../packages/motions/src/internal/arm-trajectory/human-arm-trajectory/IProblem";
import type { ISolved as IHumanArmTrajectorySolved } from "../../../../../../packages/motions/src/internal/arm-trajectory/human-arm-trajectory/ISolved";
import type { IContext as IHumanArmTrajectoryModelContext } from "../../../../../../packages/motions/src/internal/arm-trajectory/human-arm-trajectory-model/IContext";
import { prepareLocated as humanArmTrajectoryPairsPrepareLocated } from "../../../../../../packages/motions/src/internal/arm-trajectory/human-arm-trajectory-pairs/prepareLocated";
import { preparePad as humanArmTrajectoryPairsPreparePad } from "../../../../../../packages/motions/src/internal/arm-trajectory/human-arm-trajectory-pairs/preparePad";

/** Report distal range violations and discontinuous joints in played motion. */
export function armPlannerPlayback(
  setup: IAutoMovieMotionHumanArmGeometry.ISetup,
  play: IAutoMovieMotionHumanArmTrajectory.Trajectory,
  knots: readonly number[],
): string[] {
  const lower = prepareClampHumanArmJoint(setup, setup.bones.lower);
  const hand = prepareClampHumanArmJoint(setup, setup.bones.hand);
  const encode = prepareEncodeHumanArm(setup);
  const start = knots[0]!;
  const end = knots[knots.length - 1]!;
  const failures: string[] = [];
  for (const t of [
    ...Array.from({ length: Math.floor((end - start) / 0.005) + 1 }, (_, i) =>
      start + i * 0.005,
    ),
    end,
  ]) {
    const arm = play(t);
    if (
      lower(arm.lower).some(
        (value, i) =>
          Math.abs(value - arm.lower[i]!) > AutoMovieEngineRomTolerance,
      ) ||
      hand(arm.hand).some(
        (value, i) =>
          Math.abs(value - arm.hand[i]!) > AutoMovieEngineRomTolerance,
      )
    )
      failures.push(`distal joint past its range at ${t.toFixed(3)} s`);
  }
  knots.slice(1, -1).forEach((t, i) => {
    const h = Math.min(t - knots[i]!, knots[i + 2]! - t) / 8;
    const kinks = quinticKinks(
      (s) => {
        const shown = play(s);
        return [...encode(shown).slice(0, 3), ...shown.lower, ...shown.hand];
      },
      t,
      h,
    );
    for (const d of kinks)
      failures.push(`joint coordinate ${d} kinks at ${t.toFixed(3)} s`);
  });
  return failures;
}

/** Verify the displayed trajectories against authored sites and physical limits. */
export namespace armPlannerPlayback {
  /** Read the played arms on an authored grid with sites and physical constraints. */
  export function model(
    problem: IHumanArmTrajectoryProblem,
    solved: IHumanArmTrajectorySolved,
    speed?: IHumanArmTrajectoryModelContext["speed"],
  ): string[] {
    const prepared = prepareHumanArmTrajectoryContext(
      problem.body,
      problem.arms.map(({ side }) => side),
    )(problem);
    const context = speed === undefined ? prepared : { ...prepared, speed };
    const failures: string[] = [];
    const coordinates = context.setups.map((setup, a) => {
      const encode = prepareEncodeHumanArm(setup);
      const play = solved.trajectories[a]!;
      failures.push(...armPlannerPlayback(setup, play, solved.state.times));
      return problem.times.map((t) => encode(play(t)));
    });
    const placements = context.setups.map((setup, a) => {
      const place = preparePlaceHumanArm(setup, false);
      return coordinates[a]!.map((q, k) => place(context.frames[a]![k]!)(q));
    });
    context.sites.forEach((sites, a) => {
      const locate = humanArmTrajectoryPairsPrepareLocated(context, a);
      sites.forEach((site, k) => {
        if (site === undefined) return;
        const target = locate(k, site)((arm) => placements[arm]![k]!);
        const pad = humanArmTrajectoryPairsPreparePad(site.contact);
        const gap = AutoMovieEngineVector3.distance(
          pad(placements[a]![k]!),
          target.point,
        );
        const excess = 1000 * (gap - site.disc);
        if (excess > HUMAN_ARM_TRAJECTORY_TOLERANCE)
          failures.push(
            `the ${problem.arms[a]!.side} hand is ${excess.toFixed(2)} mm past its site at ${problem.times[k]!.toFixed(3)} s`,
          );
      });
    });
    const { worst } = prepareHumanArmTrajectoryEvaluate(context)(coordinates);
    if (worst.value > HUMAN_ARM_TRAJECTORY_TOLERANCE)
      failures.push(`the played grid: ${worst.what}`);
    return failures;
  }
}

/** First two derivatives of the degree-five Lagrange basis at the join. */
const QUINTIC_STENCIL: readonly (readonly number[])[] = [
  [300, -300, 200, -75, 12],
  [-154, 214, -156, 61, -10],
];

/** Compare the two polynomial pieces' derivatives at their shared time. */
function quinticKinks(
  read: (t: number) => readonly number[],
  t: number,
  h: number,
): number[] {
  const zero = read(t);
  const side = (sign: number): (readonly number[])[] =>
    QUINTIC_STENCIL[0]!.map((_, i) => read(t + sign * (i + 1) * h));
  const left = side(-1);
  const right = side(1);
  return zero.flatMap((centre, d) => {
    const scale = Math.max(
      180,
      Math.abs(centre),
      ...left.map((point) => Math.abs(point[d]!)),
      ...right.map((point) => Math.abs(point[d]!)),
    );
    // The quintic coefficient expansion amplifies arithmetic roundoff by at
    // most 3^5, and a sample's clock rounds at a slope of at most 10 controls
    // over the local span of at least 8h.
    const clock = 4 * Number.EPSILON * Math.max(1, Math.abs(t));
    const sample =
      scale * (20 * 3 ** 5 * Number.EPSILON + (10 * clock) / (8 * h));
    return QUINTIC_STENCIL.some((weights, order) => {
      const weighted = (points: (readonly number[])[]): number =>
        weights.reduce(
          (sum, weight, i) => sum + weight * (points[i]![d]! - centre),
          0,
        );
      const uncertainty =
        4 * sample * weights.reduce((sum, weight) => sum + Math.abs(weight), 0);
      return (
        Math.abs(weighted(right) - (order === 0 ? -1 : 1) * weighted(left)) >
        uncertainty
      );
    })
      ? [d]
      : [];
  });
}
