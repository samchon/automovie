import type { AutoMovieBodySide, IAutoMovieStagingNumber } from "@automovie/interface";

import type { IAutoMovieMotionBody } from "../../primitives/act/IAutoMovieMotionBody";
import type { AutoMovieMotionShooting } from "../../templates/archery/AutoMovieMotionShooting";
import { facing } from "../statement/facing";
import { onPart } from "../statement/onPart";
import { FINGERS } from "../whole-body/FINGERS";
import type { IFingers } from "../whole-body/IFingers";
import { tilted } from "../whole-body/tilted";

/** The pad of an index finger comes to the trigger of a held weapon, draws it until the shot breaks and lets it go forward. */
export function triggerDrawn({ thing, travel, body, side, meets = 0.1 }: triggerDrawn.ITrigger): AutoMovieMotionShooting.IShoot.ITrigger {
  return {
    by: { a: onPart(thing, "trigger#contact"), b: facing(onPart(body, `${side}IndexPad`)), hold: tilted(45) },
    meets, coordinate: { body: thing, of: "trigger" }, pulled: travel, released: 0, releases: 0.15, pace: { type: "eased" },
  };
}
export namespace triggerDrawn {
  /** Which trigger, and whose finger. */
  export interface ITrigger {
    /** The weapon, whose joint `trigger` is drawn. */
    readonly thing: string;

    /** Metres by which the trigger moves, as the declaration of the weapon states them. */
    readonly travel: IAutoMovieStagingNumber;
    readonly body: IAutoMovieMotionBody;
    readonly side: AutoMovieBodySide;

    /** Seconds until the finger is there. A tenth of a second when absent. */
    readonly meets?: number;
  }

  /** The hand round the grip. Its index is left to the trigger. */
  export const HAND: IFingers = { Thumb: FINGERS.gripped.Thumb, Middle: FINGERS.gripped.Middle, Ring: FINGERS.gripped.Ring, Little: FINGERS.gripped.Little };
}
