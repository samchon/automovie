import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMotionSampling,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanArmTrajectory,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMovieMotionHumanReach,
} from "@automovie/interface";

import type { HumanReachTrajectoryRead } from "../../internal/reach-placement/HumanReachTrajectoryRead";
import { humanArmPlannedPlanned } from "../../compose/internal/humanArmPlannedPlanned";
import { prepareHumanArmAnglesAngles } from "../arm-placement/prepareHumanArmAnglesAngles";
import { prepareHumanArmPlayedWritten } from "../arm-contact-playback/prepareHumanArmPlayedWritten";
import { prepareHumanClearanceSubjectsKeeper } from "../../internal/pose-clearance/prepareHumanClearanceSubjectsKeeper";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanBeneath } from "../reference-frames/prepareHumanBeneath";
import { prepareHumanKeptReachAdmission } from "../../authoring/internal/prepareHumanKeptReachAdmission";
import { prepareHumanReachPartnerClearance } from "./prepareHumanReachPartnerClearance";

/* Plan clearance over the swept arm, then play the joints that were checked. */
export function prepareHumanKeptReach(
  context: IAutoMovieMotionHumanActionContext,
  props: IKeptReach,
): IAutoMovieMotionHumanPreparedPosture {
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
  ): IAutoMovieMotionHumanArmTrajectory.Played =>
    humanArmPlannedPlanned(context.body, span, [arm], before)[0]!;
  const write: ReturnType<typeof prepareHumanArmPlayedWritten> =
    prepareHumanArmPlayedWritten(side);
  let refined = span;
  let played = plan(refined);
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
        throw new AutoMovieMotionHumanRefusal({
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
        });
      refined = {
        ...refined,
        knots: [...new Set([...(refined.knots ?? []), ...overlap.map(({ time }) => time)])],
      };
      played = plan(refined);
    }
  }
  return {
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
  };
}

interface IKeptReach {
  end: number;
  goal: HumanReachTrajectoryRead;
  keep: IAutoMovieMotionHumanReach.IKeep;
  on?: AutoMovieHumanoidBone;
  rise?: (ratio: number) => number;
  side: AutoMovieHumanSide;
  span: IAutoMovieMotionHumanArmPlanned.ISpan;
}
