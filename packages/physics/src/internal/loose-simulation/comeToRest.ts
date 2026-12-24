import { STATE } from "../free-flight/STATE";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseFrame } from "./ILooseFrame";
import type { ILooseSpan } from "./ILooseSpan";
import type { ILooseState } from "./ILooseState";
import { checkBalance } from "./checkBalance";
import { stepFrame } from "./stepFrame";
import { watchRest } from "./watchRest";

/**
 * Step on, without what the speeds would keep, until everything rests.
 *
 * @param one The request with everything that leads standing still.
 * @param span What holds from the begin on.
 * @param longest Seconds after which nothing has settled.
 * @param budget Operations that are left. They are counted down.
 */
export function comeToRest(
  one: ILooseCase,
  span: ILooseSpan,
  from: ILooseState,
  start: number,
  longest: number,
  budget: { left: number },
): IRest {
  const frames: ILooseFrame[] = [];
  let state: ILooseState = from;
  let holds: ILooseSpan = span;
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
    );
    if (!read) break;
    frames.push(read);
    ({ span: holds } = read);
    const watched = watchRest(one, read.state, stop);
    ({ state } = watched);
    if (!watched.rests) continue;
    if (checkBalance(one, state, stop, budget))
      return { state, span: holds, moves: null, frames };
    state =
      { ...state, rest: state.places, rigidsRest: state.rigids, since: stop };
  }
  let fastest: number = 0;
  for (
    const [all, stride, first] of
    [[state.speeds, 3, 0], [state.rigids, STATE, 7]] as const
  )
    for (let at: number = first; at < all.length; at += stride)
      fastest =
        Math.max(fastest, Math.sqrt(all[at] ** 2 + all[at + 1] ** 2 + all[at + 2] ** 2));
  return { state, span: holds, moves: fastest, frames };
}

/** What was found: where everything rests, or how fast something still moves. */
interface IRest {
  /** The last state. */
  readonly state: ILooseState;

  /** What holds there. Something may have parted on the way. */
  readonly span: ILooseSpan;

  /** `null` at rest, else the greatest speed that is left in metres per second. */
  readonly moves: number | null;

  /** The frames on the way there. */
  readonly frames: readonly ILooseFrame[];
}
