import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanStrikingBlade,
} from "@automovie/interface";
import { trajectoryArmGoal } from "../../compose/internal/trajectoryArmGoal";
import { preparePrecisionStrokePeak } from "../precision-strokes/preparePrecisionStrokePeak";

/** Read the traced arm trajectory, or preserve the fitted plan when a second hand supports the stage prop. */
export function prepareTracedStrikingBlade(
  plan: StrikingBladePlan,
  context: IAutoMovieMotionHumanActionContext,
  stroke: IAutoMovieMotionHumanStrikingBlade.IStroke,
  travel: number,
): IAutoMovieMotionHumanActionPlan {
  if (stroke.support !== null) return plan(context, stroke);
  const goals: IAutoMovieMotionHumanActionPlan = plan(
    context,
    stroke,
    !stroke.stay,
  );
  const { tool, clock }: IAutoMovieMotionHumanStrikingBlade.IStroke = stroke;
  const end: number = clock.end;
  const ready: number = clock.time("strokeStart");
  const reach: number = readStrikingBladeEntryPace(travel, ready);
  const fastest: number = Math.max(
    preparePrecisionStrokePeak(end)(
      goals.posture,
      tool.side === "left" ? "leftArm" : "rightArm",
    ),
    reach,
  );
  return trajectoryArmGoal({
    context,
    side: tool.side,
    plan: goals,
    span: { start: 0, ready, relax: end, end },
    pace: (): number => fastest,
  });
}

type StrikingBladePlan = (
  context: IAutoMovieMotionHumanActionContext,
  stroke: IAutoMovieMotionHumanStrikingBlade.IStroke,
  along?: boolean,
) => IAutoMovieMotionHumanActionPlan;

function readStrikingBladeEntryPace(travel: number, ready: number): number {
  return ready > 0 ? ((15 / 8) * travel) / ready : 0;
}
