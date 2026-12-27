import type {
  AutoMovieBodySide,
  IAutoMovieStagingNumber,
} from "@automovie/interface";

import type { AutoMovieMotionWhen } from "../../primitives/act/AutoMovieMotionWhen";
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
  { thing, travel, body, side, meets, releases }: triggerDrawn.ITrigger,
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

    /** Until the finger is there, and in which the trigger returns. */
    readonly meets: AutoMovieMotionWhen;
    readonly releases: AutoMovieMotionWhen;
  }
}
