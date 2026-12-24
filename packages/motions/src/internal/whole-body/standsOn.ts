import type { AutoMovieHumanSide, IAutoMovieDirectionHeld, IAutoMovieDirections, IAutoMovieInstantReference } from "@automovie/interface";

import type { IAutoMovieMotionPlacing } from "../../primitives/act/IAutoMovieMotionPlacing";
import type { AutoMovieMotionPassage } from "../../primitives/passage/AutoMovieMotionPassage";
import { facing } from "../statement/facing";
import { held } from "../statement/held";
import { onPart } from "../statement/onPart";
import { shifted } from "../statement/shifted";
import { sized } from "./sized";

/**
 * Places of the parts of a body, each counted from where the same part was when it stood: to the
 * left, up and ahead, by metres of the scene or by lengths of the body.
 */
export function standsOn({ body, stood }: standsOn.IStanding) {
  return {
    /** The hips at a place, facing ahead. */
    hipsAt: ({ x = 0, y = 0, z = 0 }: sized.IShift): IAutoMovieMotionPlacing => ({ frame: onPart(body), in: held(onPart(body), stood), place: { x, y, z }, facing: 0, spread: { distance: 0.04, angle: 8 } }),

    /** The chest over a place. Its height follows. */
    chestAt: ({ x = 0, z = 0 }: Omit<sized.IShift, "y">): IAutoMovieMotionPlacing =>
      ({ frame: onPart(body, "chest"), in: held(onPart(body, "chest"), stood), place: { x, z }, spread: { distance: 0.04, angle: 15 } }),

    /** The sole of a foot in the air. An axis that is not stated is open. */
    footRaised: (side: AutoMovieHumanSide, place: sized.IShift): IAutoMovieMotionPlacing => {
      const sole = onPart(body, `${side}Sole`);
      return { frame: sole, in: facing(held(sole, stood)), place, spread: { distance: 0.03, angle: 20 } };
    },

    /**
     * A part of a foot on the level where it stood. The foot may tilt over its heel, and both ends
     * may turn a little.
     *
     * @param part Such as `leftHeel` and `leftToePads`.
     */
    footing: (part: string, { x = 0, y = 0, z = 0 }: sized.IShift, span: Pick<AutoMovieMotionPassage.ICourse.IContact, "from" | "to" | "sets">): AutoMovieMotionPassage.ICourse.IContact =>
      // The outward normal of a sole looks down, so its +X goes to the right of the person.
      ({ a: facing(shifted(held(onPart(body, part), stood), { x: sized.times(x, -1), y: sized.times(y, -1), z })), b: onPart(body, part), hold: part.endsWith("Heel") ? HEEL : TOES, ...span }),
  };
}
export namespace standsOn {
  /** Who stands, and when. */
  export interface IStanding {
    readonly body: string;

    /** The moment at which it stands where all places are counted from. */
    readonly stood: IAutoMovieInstantReference;
  }
}

const ZERO: IAutoMovieDirectionHeld = { type: "held", value: 0 };
const bounded = (degrees: number) => ({ type: "bounded", least: -degrees, most: degrees }) as const;
const HEEL: IAutoMovieDirections = { x: ZERO, y: ZERO, z: ZERO, turnX: { type: "open" }, turnY: bounded(15), turnZ: bounded(10) };
const TOES: IAutoMovieDirections = { ...HEEL, turnX: bounded(10) };
