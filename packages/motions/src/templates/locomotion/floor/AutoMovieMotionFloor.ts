import type {
  AutoMovieBodySide,
  IAutoMovieFrameReference,
  IAutoMovieInstantReference,
  IAutoMovieStagingGroup,
} from "@automovie/interface";

import { FEET } from "../../../internal/whole-body/FEET";
import { beat } from "../../../internal/whole-body/beat";
import { beatsOf } from "../../../internal/whole-body/beatsOf";
import { floorWays } from "../../../internal/whole-body/floorWays";
import { timed } from "../../../internal/whole-body/timed";
import { underFeet } from "../../../internal/whole-body/underFeet";
import type { AutoMovieMotionWhen } from "../../../primitives/act/AutoMovieMotionWhen";
import type { IAutoMovieMotionStart } from "../../../primitives/act/IAutoMovieMotionStart";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import type { IAutoMovieMotionBody } from "../../IAutoMovieMotionBody";

/**
 * A person who stands goes down to the ground, on the seat, the back, the front, both hands, or
 * hands and knees, and gets up from there.
 *
 * The body has the sites of a person, or says which of its own take their place: soles, heels and toe pads, palms, knees, `seat`,
 * `lowerBack`, `upperBack`, `headBack`, `abdomen` and `sternum`, and the link `chest`.
 */
export namespace AutoMovieMotionFloor {
  /** What the body comes down on. */
  export type Onto = keyof typeof ENDS;

  /** A way down. */
  export interface IDown extends IAutoMovieMotionStart {
    /** Who goes down. */
    readonly body: IAutoMovieMotionBody;

    readonly onto: Onto;

    /**
     * The level ground below the body, with `+Y` up and `+Z` ahead of it. Between both soles as
     * they stand when absent.
     */
    readonly ground?: IAutoMovieFrameReference;

    /** The foot that steps back first, onto the front, the hands or all fours. The right one when absent. */
    readonly side?: AutoMovieBodySide;

    /** Opening hold duration before the first beat sets out. */
    readonly still: AutoMovieMotionWhen;

    /** When single moments come, counted from the one before, by their names, such as `folds`, `steps` and `plank`, or `crouches`, `props` and `seated`. The seconds of the usual way when absent. */
    readonly seconds?: timed.ISeconds<AutoMovieMotionWhen>;
  }

  /**
   * Go down and stay there. The last moment before `end` is `seated`, `supine`, `prone`, `plank` or
   * `fours`.
   */
  export function down(
    { body, onto, ground, side: first, still, seconds, ...start }: IDown,
  ): IAutoMovieStagingGroup {
    const { from: stood } = start;
    const way: floorWays.IWay = floorWays({ body, stood, ground: ground ?? underFeet(body, stood), first })[WAYS[onto]]();
    return AutoMovieMotionPassage.course({
      ...start,
      balanced: way.balanced,
      contacts: [
        ...way.contacts,
        ...ENDS[onto].map((part) => way.on(part, null)),
      ],
      beats: [
        beat("still", still),
        ...beatsOf({ body, stood }, timed(way.positions, seconds)),
      ],
    });
  }

  /** The way up. */
  export interface IUp
    extends
      IAutoMovieMotionStart,
      Pick<IDown, "body" | "ground" | "side" | "still" | "seconds"> {
    /** What the body lies, sits or is propped on at the begin. */
    readonly off: Onto;

    /** The moment at which it stood where it stands again, such as the one before it went down. */
    readonly stood: IAutoMovieInstantReference;
  }

  /**
   * Get up and stand on the places that both feet had, through the declared ascending way.
   *
   * @returns The act with the moments `begin`, the opening floor beat, the ascending beats, `stands` and `end`.
   */
  export function up(
    { body, off, ground, stood, side: first, still, seconds, ...start }: IUp,
  ): IAutoMovieStagingGroup {
    const way: floorWays.IUpWay = floorWays({ body, stood, ground: ground ?? underFeet(body, stood), lay: start.from, first })[UP_WAYS[off]]();
    return AutoMovieMotionPassage.course({
      ...start,
      beats: [
        beat(way.start, still),
        ...beatsOf({ body, stood }, timed(way.positions, seconds), way.start),
      ],
      contacts: way.contacts,
      balanced: way.balanced,
    });
  }
}

const WAYS = {
  seat: "seated",
  back: "supine",
  front: "prone",
  hands: "plank",
  fours: "fours",
} as const;
const UP_WAYS = {
  seat: "seatedUp",
  back: "supineUp",
  front: "proneUp",
  hands: "plankUp",
  fours: "foursUp",
} as const;
const TOES = ["leftToePads", "rightToePads"] as const;
const ENDS = {
  seat: ["seat", ...FEET],
  back: ["seat", "lowerBack", "upperBack", "headBack", ...FEET],
  front: ["abdomen", "sternum", ...TOES],
  hands: ["leftPalm", "rightPalm", ...TOES],
  fours: ["leftPalm", "rightPalm", "leftKnee", "rightKnee", ...TOES],
} as const;
