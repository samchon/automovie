import type { IAutoMovieMotionHumanPolo } from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import {
  HUMAN_POLO_FORM_MOST,
  HUMAN_POLO_FORM_PHASES,
} from "./HumanPoloForm";
import type { IHumanPoloTimetableTimetable } from "./IHumanPoloTimetableTimetable";

/**
 * A polo stroke's timetable around its authored contact
 * (`HumanPoloForm.PHASES`): the take-away a down-swing and a take-away before
 * the contact, the top a down-swing before it, the finish a follow-through
 * after it and the settle after that; the lean out is at most `MOST` degrees,
 * `MOST` by default, the ball's speed positive (20 m/s by default), and the
 * contact leaves room for the lean, the take-away and the down-swing.
 * Parameter params: The lean, the speed and the contact second.
 * Returns: The stroke's bounds, instants and cues.
 * When the lean lies outside 0 to `MOST`, the speed is
 * not positive, or the contact comes too soon.
 */
export function humanPoloTimetable(
  params: Pick<IAutoMovieMotionHumanPolo.IPolo, "lean" | "speed" | "contact">,
): IHumanPoloTimetableTimetable {
  const lean: number = params.lean ?? HUMAN_POLO_FORM_MOST;
  AutoMovieMotionHumanRefusal.Bound.above("lean", lean, 0, "deg");
  AutoMovieMotionHumanRefusal.Bound.within("lean", lean, 0, HUMAN_POLO_FORM_MOST);
  const speed: number = params.speed ?? 20;
  AutoMovieMotionHumanRefusal.Bound.above("speed", speed, 0, "m/s");
  const contact: number = params.contact;
  AutoMovieMotionHumanRefusal.Bound.least(
    "contact",
    contact,
    HUMAN_POLO_FORM_PHASES.lean +
      HUMAN_POLO_FORM_PHASES.takeAway +
      HUMAN_POLO_FORM_PHASES.down,
    "s",
  );
  const takeAway: number =
    contact - HUMAN_POLO_FORM_PHASES.down - HUMAN_POLO_FORM_PHASES.takeAway;
  const top: number = contact - HUMAN_POLO_FORM_PHASES.down;
  const finish: number = contact + HUMAN_POLO_FORM_PHASES.follow;
  const end: number = finish + HUMAN_POLO_FORM_PHASES.settle;
  return {
    lean,
    speed,
    contact,
    takeAway,
    top,
    finish,
    end,
    events: [
      { name: "takeAway", time: takeAway },
      { name: "top", time: top },
      { name: "contact", time: contact },
      { name: "finish", time: finish },
    ],
  };
}

export type { IHumanPoloTimetableTimetable } from "./IHumanPoloTimetableTimetable";
