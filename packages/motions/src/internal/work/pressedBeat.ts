import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { AutoMovieMotionHumanHand } from "../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import type { IWorkBeat } from "./IWorkBeat";
import { handWay } from "./handWay";

/**
 * Press keys one after another with one finger, the arm carrying the hand from key to key.
 *
 * Key `k` is down from `<name>k` to `<name>kUp`, counted from 1.
 *
 * @param props The keys, the finger and the paces.
 * @param from The instant the hand sets out.
 * @param after The instant the hand is back.
 */
export function pressedBeat(
  props: pressedBeat.IPressed,
  from: string,
  after: string,
): IWorkBeat {
  const { name, prop, hand, digit, keys, travel, reach, dwell, gap, withdraw } = props;
  const on = (key: string): IAutoMovieMotionFrameTargetSite => ({
    type: "site",
    entity: prop,
    site: key,
  });
  const phases: IAutoMovieMotionHumanPhases.IPhase<string>[] = [{
    ...handWay({ name: from, side: hand, to: on(keys[0]!), surface: digit, ...(reach === undefined ? {} : { seconds: reach }) }),
    event: true,
  }];
  const contacts = keys.map((key, i) => {
    const down: string = `${name}${i + 1}`;
    const up: string = `${down}Up`;
    phases.push(
      { name: down, length: dwell },
      { name: up, length: i === keys.length - 1 ? withdraw : gap },
    );
    return { digit, target: on(key), travel, drive: key, time: down, hold: up };
  });
  return {
    phases,
    operations: [
      AutoMovieMotionHumanHand.pressSites<string>({
        side: hand,
        start: from,
        end: after,
        contacts,
      }),
    ],
  };
}

/** Companion types of {@link pressedBeat}. */
export namespace pressedBeat {
  /** A row of keys. */
  export interface IPressed {
    /** The stem of the published instants. */
    readonly name: string;

    /** What the keys are on. */
    readonly prop: string;

    readonly hand: AutoMovieHumanSide;

    readonly digit: IAutoMovieMotionHumanHand.DigitSurface;

    /**
     * The keys in order. Each is a site on the joint of the same name.
     *
     * @minItems 1
     */
    readonly keys: readonly string[];

    /**
     * Metres a key goes down.
     *
     * @exclusiveMinimum 0
     */
    readonly travel: number;

    /**
     * Seconds to the first key; the performer's `style.transport` when absent.
     *
     * @exclusiveMinimum 0
     */
    readonly reach?: number;

    /**
     * Seconds a key stays down.
     *
     * @exclusiveMinimum 0
     */
    readonly dwell: number;

    /**
     * Seconds from one key to the next.
     *
     * @exclusiveMinimum 0
     */
    readonly gap: number;

    /**
     * Seconds until the hand is back.
     *
     * @exclusiveMinimum 0
     */
    readonly withdraw: number;
  }
}
