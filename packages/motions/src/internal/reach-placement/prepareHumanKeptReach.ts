import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMotionSampling,
} from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanArmTrajectory,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareHumanArmPlayedWritten } from "../arm-contact-playback/prepareHumanArmPlayedWritten";
import { prepareHumanArmAnglesAngles } from "../arm-placement/prepareHumanArmAnglesAngles";
import { humanArmPlannedPlanned } from "../arm-pose-planning/humanArmPlannedPlanned";
import { prepareHumanClearanceSubjectsKeeper } from "../pose-clearance/prepareHumanClearanceSubjectsKeeper";
import { prepareHumanBeneath } from "../reference-frames/prepareHumanBeneath";
import type { IKeptReach } from "./prepare-human-kept-reach/IKeptReach";
import { prepareHumanKeptReachAdmission } from "./prepareHumanKeptReachAdmission";
import { prepareHumanReachPartnerClearance } from "./prepareHumanReachPartnerClearance";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";

/** Plan clearance over the swept arm, then play the joints that were checked. */
export function prepareHumanKeptReach(
  context: IAutoMovieMotionHumanActionContext,
  props: IKeptReach,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPosture, IAutoMovieMotionError, null> {
  const { side, span } = props;
  const before: ReturnType<typeof prepareHumanBeneath> = prepareHumanBeneath(
    context,
    props.end,
  );
  const keep: ReturnType<typeof prepareHumanClearanceSubjectsKeeper> =
    prepareHumanClearanceSubjectsKeeper(context, props.keep);
  const partner =
    props.keep.onPartner === undefined
      ? undefined
      : prepareHumanReachPartnerClearance(context, props.keep.onPartner);
  const { share }: ReturnType<typeof AutoMovieEngineMotionSampling.prepareMinimumJerk> =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const rise: (ratio: number) => number = props.rise ?? share;
  const arm: IAutoMovieMotionHumanArmPlanned.IPlanned = {
    side,
    rest: prepareHumanArmAnglesAngles(side)(context.entry.pose),
    goal: (posture, t): IAutoMovieHumanLimbGoal => {
      const goal: IAutoMovieHumanLimbGoal = props.goal(posture, t);
      if (partner === undefined) return keep(goal, t);
      const { clear, rests } = partner(t);
      return keep(
        {
          ...goal,
          clear: goal.clear === undefined ? clear : [...goal.clear, ...clear],
          rests: goal.rests === undefined ? rests : [...goal.rests, ...rests],
        },
        t,
      );
    },
    weight: (t: number): number => {
      if (t < span.ready) return rise((t - span.start) / (span.ready - span.start));
      if (t <= span.relax) return 1;
      return 1 - share((t - span.relax) / (span.end - span.relax));
    },
    ...(props.on === undefined ? {} : { on: props.on }),
  };
  const plan = (
    span: IAutoMovieMotionHumanArmPlanned.ISpan,
  ): ReturnType<typeof humanArmPlannedPlanned> =>
    humanArmPlannedPlanned(context.body, span, [arm], before);
  const write: ReturnType<typeof prepareHumanArmPlayedWritten> =
    prepareHumanArmPlayedWritten(side);
  let refined = span;
  let planned = plan(refined);
  if (!planned.success) return planned;
  let played: IAutoMovieMotionHumanArmTrajectory.Played = planned.value[0]!;
  if (props.keep.onPartner !== undefined) {
    const admit = prepareHumanKeptReachAdmission(
      context,
      side,
      props.keep.onPartner,
    );
    for (let attempt = 0; ; ++attempt) {
      const overlap = admit(refined, (t) => {
        const arm = played(t);
        return write(before(t), arm, arm.digits);
      });
      if (overlap.length === 0) break;
      const worst = overlap.reduce((a, b) => a.depth >= b.depth ? a : b);
      if (attempt === 2)
        return refuseHumanMotion({
          kind: "reach",
          axis: "region",
          value: worst.depth,
          feasible: {
            kind: "range",
            minimum: 0,
            maximum: AutoMovieEngineFilmTolerance.SELF,
            unit: "m",
          },
          reason: `the displayed arm overlaps the partner by ${(worst.depth * 1000).toFixed(1)} mm at ${worst.time.toFixed(3)} s`,
          fix: "stage the body nearer the touched side or allow more room for the arm",
        }, context.offset + worst.time);
      refined = {
        ...refined,
        knots: [...new Set([...(refined.knots ?? []), ...overlap.map(({ time }) => time)])],
      };
      planned = plan(refined);
      if (!planned.success) return planned;
      played = planned.value[0]!;
    }
  }
  return {
    ...planned,
    value: {
      type: "posture",
      name: `reach.keep.${side}.${span.start}.${span.end}`,
      slot: 0,
      start: span.start,
      end: span.end,
      over: true,
      channels: [`${side}Arm`, `${side}Hand`],
      driven: [`${side}Arm`],
      read(t: number): IAutoMovieMotionHumanPosture {
        const arm: IAutoMovieMotionHumanArmTrajectory.IPlayed = played(t);
        return write(context.entry.posture, arm, arm.digits);
      },
    },
  };
}
