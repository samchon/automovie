import type {
  AutoMovieHumanSide,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanStrikingAdvance,
} from "@automovie/interface";
import { humanBaseUnder } from "../../compose/internal/humanBaseUnder";
import { prepareMotionClock } from "../../compose/internal/prepareMotionClock";
import { readStrikingAdvanceTravel } from "./readStrikingAdvanceTravel";
import { readStrikingAdvancePlants } from "./readStrikingAdvancePlants";
import { prepareStrikingAdvanceStance } from "./prepareStrikingAdvanceStance";

/** Prepare the entry base and the lead foot's authored advance and recovery. */
export function prepareStrikingAdvanceBase(
  context: IAutoMovieMotionHumanActionContext,
  stroke: IAutoMovieMotionHumanStrikingAdvance.IBaseStroke,
): IAutoMovieMotionHumanActionPlan {
  const clock: IAutoMovieMotionClock = stroke.clock;
  const end: number = clock.end;
  if (stroke.advance === "none") return humanBaseUnder(context, end);
  const length: number = stroke.travel ?? readStrikingAdvanceTravel(context, stroke.advance);
  const lead: AutoMovieHumanSide = stroke.tool.side;
  const lift: number = 0.02 * context.body.measure.stature;
  const out: (t: number) => number = prepareMotionClock(
    clock,
    "strokeStart",
    "stroke",
  ).progress;
  const back: (t: number) => number = stroke.stay
    ? (): number => 0
    : prepareMotionClock(clock, "relax", "end").progress;
  const stand: ReturnType<typeof prepareStrikingAdvanceStance> = prepareStrikingAdvanceStance(
    context,
    lead,
    stroke.line,
  );
  return {
    end,
    events: [],
    contacts: readStrikingAdvancePlants(lead, clock, stroke.stay),
    posture: (t: number): IAutoMovieMotionHumanPosture => {
      const going: number = out(t);
      const coming: number = back(t);
      const along: number = going - coming;
      const swinging: boolean =
        (going > 0 && going < 1) || (coming > 0 && coming < 1);
      const u: number = going < 1 ? going : coming;
      return stand(length * along, swinging ? lift * 4 * u * (1 - u) : null);
    },
  };
}
