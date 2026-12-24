import type { IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMovieStagingGroup } from "@automovie/interface";

import { facing } from "../../../internal/statement/facing";
import { held } from "../../../internal/statement/held";
import { onPart } from "../../../internal/statement/onPart";
import { beat } from "../../../internal/whole-body/beat";
import { floorWays } from "../../../internal/whole-body/floorWays";
import { standsOn } from "../../../internal/whole-body/standsOn";
import type { IAutoMovieMotionStart } from "../../../primitives/act/IAutoMovieMotionStart";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";

/**
 * A person who stands goes down to the ground: on the seat, the back, the front, both hands, or
 * hands and knees.
 *
 * The body declares the sites of a person: soles, heels and toe pads, palms, knees, `seat`,
 * `lowerBack`, `upperBack`, `headBack`, `abdomen` and `sternum`, and the link `chest`.
 */
export namespace AutoMovieMotionFloor {
  /** What the body comes down on. */
  export type Onto = keyof typeof ENDS;

  /** A way down. */
  export interface IDown extends IAutoMovieMotionStart {
    /** Who goes down. */
    readonly body: string;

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
    const way: floorWays.IWay = floorWays({ body, stood, act: id, ground: ground ?? under(body, stood) })[WAYS[onto]]();
    const { hipsAt, chestAt } = standsOn({ body, stood });
    return AutoMovieMotionPassage.course({
      ...start, balanced: way.balanced, contacts: [...way.contacts, ...ENDS[onto].map((part) => way.on(part, null))],
      beats: [
        beat("still", 0.3),
        ...way.positions.map(({ name, arrives, hips, chest = hips, feet = [], sets = null }, index) =>
          beat(name, arrives, { root: hips === null ? null : hipsAt(hips), named: [...(chest === null ? [] : [chestAt(chest)]), ...feet], sets: index === 0 ? "still" : sets })),
      ],
    });
  }
}

/** The level between both soles as they stood. */
function under(body: string, stood: IAutoMovieInstantReference): IAutoMovieFrameReference {
  return { type: "between", members: [{ frame: facing(held(onPart(body, "leftSole"), stood)), weight: 0.5 }, { frame: facing(held(onPart(body, "rightSole"), stood)), weight: 0.5 }] };
}

const WAYS = { seat: "seated", back: "supine", front: "prone", hands: "plank", fours: "fours" } as const;
const TOES = ["leftToePads", "rightToePads"] as const;
const FEET = ["leftHeel", "rightHeel", ...TOES] as const;
const ENDS = {
  seat: ["seat", ...FEET], back: ["seat", "lowerBack", "upperBack", "headBack", ...FEET], front: ["abdomen", "sternum", ...TOES],
  hands: ["leftPalm", "rightPalm", ...TOES], fours: ["leftPalm", "rightPalm", "leftKnee", "rightKnee", ...TOES],
} as const;
