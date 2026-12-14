import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanStrikingBlade,
} from "@automovie/interface";

import { trajectoryArmGoal } from "../arm-placement/trajectoryArmGoal";
import {
  preparePrecisionStrokePeak,
} from "../precision-strokes/preparePrecisionStrokePeak";
import type {
  StrikingBladePlan,
} from "./prepare-traced-striking-blade/StrikingBladePlan";
import {
  readStrikingBladeEntryPace,
} from "./prepare-traced-striking-blade/readStrikingBladeEntryPace";

/** Read the traced arm trajectory, or preserve the fitted plan when a second hand supports the stage prop. */
export function prepareTracedStrikingBlade(
  plan: StrikingBladePlan,
  context: IAutoMovieMotionHumanActionContext,
  stroke: IAutoMovieMotionHumanStrikingBlade.IStroke,
  travel: number,
  soloArc: boolean = false,
): ReturnType<StrikingBladePlan> {
  // Recover two-handed strokes along their on-guard line just like one-handed
  // strokes so chained polearm/longsword actions stay on guard rather than
  // dropping back to the raw entry hold.
  if (stroke.support !== null) return plan(context, stroke, !stroke.stay);
  const prepared: ReturnType<StrikingBladePlan> = plan(
    context,
    stroke,
    !stroke.stay,
  );
  if (!prepared.success) return prepared;
  const goals: IAutoMovieMotionHumanActionPlan = prepared.value;
  const { tool, clock }: IAutoMovieMotionHumanStrikingBlade.IStroke = stroke;
  const end: number = clock.end;
  const ready: number = clock.time("strokeStart");
  const reach: number = readStrikingBladeEntryPace(travel, ready);
  // Clearance detours around the trunk and shoulder add arc length over the
  // straight goal chord; scale the admitted pace accordingly so bare-hand and
  // short-blade strokes stay within their stroke timing.
  const fastest: number =
    1.35 *
    Math.max(
      preparePrecisionStrokePeak(end)(
        goals.posture,
        tool.side === "left" ? "leftArm" : "rightArm",
      ),
      reach,
    );
  // An untargeted gesture specifies its chamber, passage and finish. Trace
  // the central quarter through the decisive cue and transport the joints
  // between keys. Interpolating a synthetic hand orientation throughout
  // the approach and return can force a change of elbow branch. Each
  // transport retains the same clearance, speed and joint admission.
  const passage: number = soloArc ? clock.time("stroke") : ready;
  const finish: number = soloArc ? clock.time("strokeEnd") : end;
  const half: number = Math.min(passage - ready, finish - passage) / 4;
  const keyed: boolean = soloArc && half > 0 && end > finish;
  const value: IAutoMovieMotionHumanActionPlan = trajectoryArmGoal({
    context,
    side: tool.side,
    plan: goals,
    span: { start: 0, ready, relax: keyed ? ready : end, end: keyed ? ready : end },
    ...(keyed ? {
      transports: [
        { start: ready, ready: passage - half, relax: passage + half, end: passage + half },
        { start: passage + half, ready: finish, relax: finish, end: finish },
        { start: finish, ready: end, relax: end, end },
      ],
    } : {}),
    pace: (): number => fastest,
  });
  return { ...prepared, value };
}
