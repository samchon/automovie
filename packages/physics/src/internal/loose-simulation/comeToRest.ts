import { STATE } from "../free-flight/STATE";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseFrame } from "./ILooseFrame";
import type { ILooseKnown } from "./ILooseKnown";
import type { ILooseSettling } from "./ILooseSettling";
import type { ILooseSpan } from "./ILooseSpan";
import type { ILooseState } from "./ILooseState";
import { measureApart } from "./measureApart";
import { stepFrame } from "./stepFrame";

/**
 * Step on, without what the speeds would keep, until everything rests.
 *
 * @param one The request with everything that leads standing still.
 * @param span What holds from the begin on.
 * @param bound What counts as rest, and how long it is waited for.
 * @param budget Operations that are left. They are counted down.
 */
export function comeToRest(
  one: ILooseCase,
  span: ILooseSpan,
  from: ILooseState,
  start: number,
  { shuts, longest, way, lasts }: ILooseSettling,
  budget: { left: number },
): IRest {
  const frames: ILooseTold[] = [];
  const known: ILooseKnown = { span: null, watch: null };
  let state: ILooseState = from;
  let holds: ILooseSpan = span;
  /** Where everything was at the second from which nothing has gone farther than the way. */
  let mark: ILooseState = from;
  let since: number = start;
  for (let frame: number = 0; frame < 60 * longest; ++frame) {
    const stop: number = start + (frame + 1) / 60;
    const read: ILooseFrame | null = stepFrame(
      one,
      holds,
      state,
      start + frame / 60,
      stop,
      true,
      budget,
      known,
    );
    if (!read) break;
    const { start: begin, end, fault } = read;
    frames.push({ start: begin, end, fault });
    ({ span: holds, state } = read);
    if (measureApart(one, state, mark) > way) [mark, since] = [state, stop];
    else if (stop - since >= lasts && stop >= start + shuts) return { state, moves: null, since, frames };
  }
  let fastest: number = 0;
  for (
    const [all, stride, first] of
    [[state.speeds, 3, 0], [state.rigids, STATE, 7]] as const
  )
    for (let at: number = first; at < all.length; at += stride)
      fastest =
        Math.max(fastest, Math.sqrt(all[at] ** 2 + all[at + 1] ** 2 + all[at + 2] ** 2));
  return { state, moves: fastest, since, frames };
}

/** What was found: where everything rests, or how fast something still moves. */
interface IRest {
  /** The last state. */
  readonly state: ILooseState;

  /** `null` at rest, else the greatest speed that is left in metres per second. */
  readonly moves: number | null;

  /** Second from which nothing has gone farther than the way that counts as rest. */
  readonly since: number;

  /** What was wrong in each frame on the way there. */
  readonly frames: readonly ILooseTold[];
}

/** All that is kept of a frame that nobody sees. */
type ILooseTold = Pick<ILooseFrame, "start" | "end" | "fault">;
