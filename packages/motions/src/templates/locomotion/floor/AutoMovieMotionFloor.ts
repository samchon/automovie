import type { IAutoMovieFrameReference, IAutoMovieStagingGroup } from "@automovie/interface";

import { beat } from "../../../internal/whole-body/beat";
import { beatsOf } from "../../../internal/whole-body/beatsOf";
import { floorWays } from "../../../internal/whole-body/floorWays";
import { underFeet } from "../../../internal/whole-body/underFeet";
import type { IAutoMovieMotionBody } from "../../../primitives/act/IAutoMovieMotionBody";
import type { IAutoMovieMotionStart } from "../../../primitives/act/IAutoMovieMotionStart";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";

/**
 * A person who stands goes down to the ground: on the seat, the back, the front, both hands, or
 * hands and knees.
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
  }

  /**
   * Go down and stay there. The last moment before `end` is `seated`, `supine`, `prone`, `plank` or
   * `fours`.
   */
  export function down({ body, onto, ground, ...start }: IDown): IAutoMovieStagingGroup {
    const { id, from: stood } = start;
    const way: floorWays.IWay = floorWays({ body, stood, act: id, ground: ground ?? underFeet(body, stood) })[WAYS[onto]]();
    return AutoMovieMotionPassage.course({
      ...start, balanced: way.balanced, contacts: [...way.contacts, ...ENDS[onto].map((part) => way.on(part, null))],
      beats: [beat("still", 0.3), ...beatsOf({ body, stood }, way.positions)],
    });
  }
}

const WAYS = { seat: "seated", back: "supine", front: "prone", hands: "plank", fours: "fours" } as const;
const TOES = ["leftToePads", "rightToePads"] as const;
const FEET = ["leftHeel", "rightHeel", ...TOES] as const;
const ENDS = {
  seat: ["seat", ...FEET], back: ["seat", "lowerBack", "upperBack", "headBack", ...FEET], front: ["abdomen", "sternum", ...TOES],
  hands: ["leftPalm", "rightPalm", ...TOES], fours: ["leftPalm", "rightPalm", "leftKnee", "rightKnee", ...TOES],
} as const;
