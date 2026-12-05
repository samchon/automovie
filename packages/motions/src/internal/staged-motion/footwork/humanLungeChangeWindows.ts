import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanContactWindow,
} from "@automovie/interface";
import type { IHumanLungeChangeTimeline } from "./IHumanLungeChangeTimeline";
import type { IHumanLungeChangeWindows } from "./IHumanLungeChangeWindows";

/**
 * The line and whip grip windows and the whip's hold after the action.
 * Parameter timeline: The hands' timeline.
 * Parameter on: The horse prop.
 * Parameter whip: The whip prop, if any.
 * Returns: The windows, shares of the action, and the hold.
 */
export function humanLungeChangeWindows(
  timeline: IHumanLungeChangeTimeline,
  on: string,
  whip: string | undefined,
): IHumanLungeChangeWindows {
  const { line, other, change, transition, duration } = timeline;
  const take: number = transition / duration;
  const pass: number =
    change === undefined ? 1 - take : (change + 2 * transition) / duration;
  function grip(
    side: AutoMovieHumanSide,
    subject: string,
    start: number,
    end: number,
  ): IAutoMovieMotionHumanContactWindow {
    return {
      part: `${side}Hand`,
      kind: "grip",
      start,
      end,
      support: { kind: "prop", subject },
    };
  }
  const contacts: IAutoMovieMotionHumanContactWindow[] = [
    grip(line, on, take, pass),
  ];
  if (change !== undefined)
    contacts.push(
      grip(other, on, (change + transition) / duration, 1 - take),
    );
  if (whip !== undefined) {
    contacts.push(grip(other, whip, 0, change === undefined ? 1 : pass));
    // Both fists hold the whip through the second phase's second half, so it is never unheld: the first hand closes on it there and the other lets it go at the phase's end.
    if (change !== undefined)
      contacts.push(
        grip(line, whip, (change + 1.5 * transition) / duration, 1),
      );
  }
  return {
    contacts,
    holds:
      whip === undefined
        ? []
        : [
            {
              side: change === undefined ? other : line,
              prop: whip,
              start: 1,
            },
          ],
  };
}
