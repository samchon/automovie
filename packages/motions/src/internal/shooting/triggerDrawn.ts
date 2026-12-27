import type {
  AutoMovieBodySide,
  IAutoMovieStagingNumber,
} from "@automovie/interface";

import type { IAutoMovieMotionBody } from "../../templates/IAutoMovieMotionBody";
import type { AutoMovieMotionShooting } from "../../templates/archery/AutoMovieMotionShooting";
import { facing } from "../statement/facing";
import { onPart } from "../statement/onPart";
import { tilted } from "../whole-body/tilted";

/**
 * The pad of an index finger comes to the trigger of a held weapon, draws it until the shot breaks and lets it go forward.
 *
 * The finger goes to the link that the joint `trigger` moves. Its frame is that of the trigger's face, whether or not the
 * weapon states a surface there.
 */
export function triggerDrawn(
  { thing, travel, body, side, meets = 0.1, releases = 0.15 }: triggerDrawn.ITrigger,
): AutoMovieMotionShooting.IShoot.ITrigger {
  return {
    by: {
      a: onPart(thing, "trigger"),
      b: facing(onPart(body, `${side}IndexPad`)),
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

    /** Seconds until the finger is there. A tenth of a second when absent. */
    readonly meets?: number;

    /** Seconds in which the trigger returns. 0.15 when absent. */
    readonly releases?: number;
  }
}
