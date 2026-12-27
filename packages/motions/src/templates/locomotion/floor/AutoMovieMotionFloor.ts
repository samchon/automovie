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

    /** Seconds from the moment before to single ones, by their names, such as `folds`, `steps` and `plank`, or `crouches`, `props` and `seated`. Those of the usual way when absent. */
    readonly seconds?: timed.ISeconds;
  }

  /**
   * Go down and stay there. The last moment before `end` is `seated`, `supine`, `prone`, `plank` or
   * `fours`.
   */
  export function down(
    { body, onto, ground, side: first, seconds, ...start }: IDown,
  ): IAutoMovieStagingGroup {
    const { id, from: stood } = start;
    const way: floorWays.IWay = floorWays({ body, stood, act: id, ground: ground ?? underFeet(body, stood), first })[WAYS[onto]]();
    return AutoMovieMotionPassage.course({
      ...start,
      balanced: way.balanced,
      contacts: [
        ...way.contacts,
        ...ENDS[onto].map((part) => way.on(part, null)),
      ],
      beats: [
        beat("still", 0.3),
        ...beatsOf({ body, stood }, timed(way.positions, seconds)),
      ],
    });
  }

  /** The way up. */
  export interface IUp
    extends
      IAutoMovieMotionStart,
      Pick<IDown, "body" | "ground" | "side" | "seconds"> {
    /** What the body lies, sits or is propped on at the begin. */
    readonly off: Onto;

    /** The moment at which it stood where it stands again, such as the one before it went down. */
    readonly stood: IAutoMovieInstantReference;
  }

  /**
   * Get up and stand on the places that both feet had. It is the way down the other way round, so what
   * has gone down by `down` with the same side, or fallen onto the back, gets up.
   *
   * @returns The act with the moments `begin`, the names of the way down in reverse, `stands` and `end`.
   */
  export function up(
    { body, off, ground, stood, side: first, seconds, ...start }: IUp,
  ): IAutoMovieStagingGroup {
    const way: floorWays.IWay = floorWays({ body, stood, act: start.id, ground: ground ?? underFeet(body, stood), lay: start.from, first })[WAYS[off]]();
    const { positions } = way;
    const lies: string = positions.at(-1)!.name;
    const named = (beatOfDown: string): string => (beatOfDown === "still"
      ? "stands"
      : beatOfDown);
    /** The poses before each one of the way down. What led a part there does not count on the way back. */
    const poses: readonly Omit<beatsOf.IPosition, "arrives">[] = [
      { name: "stands", hips: {} },
      ...positions.slice(0, -1).map(({ sets: _, ...pose }) => pose),
    ];
    const order: readonly string[] = [
      lies,
      ...poses.map(({ name }) => name).reverse(),
    ];
    return AutoMovieMotionPassage.course({
      ...start,
      beats: [beat(lies, 0.3), ...beatsOf({ body, stood }, timed(poses.map((
        pose,
        index,
      ) => ({ ...pose, arrives: positions[index]!.arrives })).reverse(), seconds), lies)],
      contacts: [...way.contacts, ...ENDS[off].map((part) => way.on(part, null))].map((
        { from, to, sets: _, ...touch },
      ) => {
        const lands: string = to === null ? "begin" : named(to);
        const leaves: string | null = from === "begin" ? null : named(from);
        // A foot that steps is led there by the beat before. Anything else that comes down sets out from that beat.
        const steps: boolean = from === "begin" && to !== "still";
        return { ...touch, from: lands, to: leaves, sets: to === null || steps ? null : (order[order.indexOf(lands) - 1] ?? "begin") };
      }),
      balanced: way.balanced.map(({ to, ...weight }) => ({ ...weight, from: named(to ?? lies), to: null })),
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
const TOES = ["leftToePads", "rightToePads"] as const;
const ENDS = {
  seat: ["seat", ...FEET],
  back: ["seat", "lowerBack", "upperBack", "headBack", ...FEET],
  front: ["abdomen", "sternum", ...TOES],
  hands: ["leftPalm", "rightPalm", ...TOES],
  fours: ["leftPalm", "rightPalm", "leftKnee", "rightKnee", ...TOES],
} as const;
