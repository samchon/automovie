import type {
  IAutoMovieIntent,
  IAutoMovieMotionHumanPunch,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionHumanTouch,
} from "@automovie/interface";

import { AutoMovieMotionHumanDominance } from "../../../primitives/human/authoring/variation/AutoMovieMotionHumanDominance";
import { AutoMovieMotionHumanStageFight } from "../../../templates/activity/striking/AutoMovieMotionHumanStageFight";
import { AutoMovieMotionHumanStrike } from "../../../templates/activity/striking/AutoMovieMotionHumanStrike";
import { AutoMovieMotionHumanTouch } from "../../../templates/interaction/touch/AutoMovieMotionHumanTouch";
import type { HumanPlacementClock } from "../../action-placement/HumanPlacementClock";
import { readHumanPlaying } from "../../instrument-performance/readHumanPlaying";
import { STRIKE_ROWS } from "../../striking-actions/STRIKE_ROWS";
import { prepareHumanStrikePunch } from "../../striking-actions/prepareHumanStrikePunch";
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
  if (instant === "impact") {
    // Identify the actual native row. A wrapper may own another clock.
    type Row = keyof typeof STRIKE_ROWS & keyof typeof AutoMovieMotionHumanStrike;
    const row = (Object.keys(STRIKE_ROWS) as Row[])
      .find((key) => STRIKE_ROWS[key].family === "punch" &&
        AutoMovieMotionHumanStrike[key] === template);
    const preset = row === undefined ? undefined : STRIKE_ROWS[row];
    if (
      preset?.family !== "punch" &&
      template !== AutoMovieMotionHumanStrike.punch
    )
      return undefined;
    return (context) => {
      const p = context.params as IAutoMovieMotionHumanPunch.IParams;
      if (p.at?.kind !== "person" || p.accuracy !== "miss" ||
          p.manner?.variation || context.carrier !== undefined ||
          !available(p.at.subject, context.subject, context.offset)) return undefined;
      let reported = false;
      const clock = prepareHumanStrikePunch(
        {
          ...context,
          params: preset?.family === "punch" ? { ...p, ...preset.params } : p,
          notice: () => {
            reported = true;
          },
        },
        "clock",
      );
      return !reported && "duration" in clock ? clock : undefined;
    };
  }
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
