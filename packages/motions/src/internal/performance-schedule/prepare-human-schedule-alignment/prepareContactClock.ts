import type {
  IAutoMovieIntent,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionHumanTouch,
} from "@automovie/interface";

import { AutoMovieMotionHumanDominance } from "../../../primitives/human/authoring/variation/AutoMovieMotionHumanDominance";
import { AutoMovieMotionHumanStageFight } from "../../../templates/activity/striking/AutoMovieMotionHumanStageFight";
import { AutoMovieMotionHumanTouch } from "../../../templates/interaction/touch/AutoMovieMotionHumanTouch";
import type { HumanPlacementClock } from "../../action-placement/HumanPlacementClock";
import { readHumanPlaying } from "../../instrument-performance/readHumanPlaying";
import { HUMAN_STAGE_TOUCH } from "../../touch-contact/HUMAN_STAGE_TOUCH";
import { act } from "../../touch-contact/prepare-human-touch-action/act";

/** Project only native contacts whose binding uses a single partner site without a seeded aim offset. */
export function prepareContactClock(
  intent: IAutoMovieIntent,
  people: readonly IAutoMovieMotionHumanSegment.IPerson[],
  instant: "ready" | "impact" = "ready",
): HumanPlacementClock | undefined {
  const { template } = readHumanPlaying(intent);
  function available(subject: string, own: string, offset: number): boolean {
    const partner = people.find(
      (person) => person.performer.subject === subject,
    );
    return partner !== undefined && subject !== own &&
      (partner.intended.length <= partner.segments.length ||
        offset <= (partner.segments.at(-1)?.end ?? 0));
  }
  // A strike declares its own clock, which the compiler reads.
  if (instant === "impact") return undefined;
  const row = (Object.keys(HUMAN_STAGE_TOUCH) as (keyof typeof HUMAN_STAGE_TOUCH)[])
    .find((key) => AutoMovieMotionHumanStageFight[key] === template);
  if (row === undefined && template !== AutoMovieMotionHumanTouch.touch)
    return undefined;
  return (context) => {
    const p = context.params as IAutoMovieMotionHumanTouch.IParams;
    if (p.target?.kind !== "person" || p.prop !== undefined || p.other !== undefined ||
      p.site !== undefined || p.manner?.variation || context.carrier !== undefined)
      return undefined;
    // The clock measures the partner at entry. It must not force a
    // waiting action or publish a diagnostic from a speculative read.
    const subject: string = p.target.subject;
    if (!available(subject, context.subject, context.offset)) return undefined;
    const params: IAutoMovieMotionHumanTouch.IParams = row === undefined
      ? p
      : {
          ...p,
          ...HUMAN_STAGE_TOUCH[row],
          hand: AutoMovieMotionHumanDominance.hand(context, p.hand),
        };
    let reported: boolean = false;
    const clock = act(
      {
        ...context,
        params,
        notice: () => {
          reported = true;
        },
      },
      undefined,
      "clock",
    );
    return !reported && "duration" in clock ? clock : undefined;
  };
}
