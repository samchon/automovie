import type {
  AutoMovieBodySide,
  IAutoMovieStagingNumber,
} from "@automovie/interface";

import type { AutoMovieMotionWhen } from "../../primitives/act/AutoMovieMotionWhen";
import { AutoMovieMotionFrame } from "../../templates/AutoMovieMotionFrame";
import type { IAutoMovieMotionBody } from "../../templates/IAutoMovieMotionBody";
import type { AutoMovieMotionShooting } from "../../templates/archery/AutoMovieMotionShooting";
import { tilted } from "../whole-body/tilted";

/**
 * The pad of an index finger comes to the trigger of a held weapon, draws it until the shot breaks and lets it go forward.
 *
 * The outward normal of `triggerFace` points towards the finger. The joint `trigger` moves the face inward.
 */
export function triggerDrawn(
  { thing, travel, body, side, meets, releases }: triggerDrawn.ITrigger,
): AutoMovieMotionShooting.IShoot.ITrigger {
  return {
    by: {
      a: AutoMovieMotionFrame.on(thing, "triggerFace"),
      b: AutoMovieMotionFrame.facing(AutoMovieMotionFrame.on(body, `${side}IndexPad`)),
      hold: tilted(45),
    },
    meets,
    coordinate: { body: thing, of: "trigger" },
    pulled: travel,
    released: 0,
    releases,
    pace: { type: "eased" },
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

    /** Until the finger is there, and in which the trigger returns. */
    readonly meets: AutoMovieMotionWhen;
    readonly releases: AutoMovieMotionWhen;
  }
}
