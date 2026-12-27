import type {
  IAutoMovieInstantReference,
  IAutoMovieStagingGroup,
} from "@automovie/interface";

import { act } from "../../../internal/statement/act";
import { at } from "../../../internal/statement/at";
import { borne } from "../../../internal/statement/borne";
import { comes } from "../../../internal/statement/comes";
import { follows } from "../../../internal/statement/follows";
import { gripped } from "../../../internal/statement/gripped";
import { leading } from "../../../internal/statement/leading";
import { returned } from "../../../internal/statement/returned";
import { stood } from "../../../internal/statement/stood";
import type { AutoMovieMotionWhen } from "../../../primitives/act/AutoMovieMotionWhen";
import type { IAutoMovieMotionStance } from "../../../primitives/act/IAutoMovieMotionStance";
import type { IAutoMovieMotionStart } from "../../../primitives/act/IAutoMovieMotionStart";
import type { AutoMovieMotionClosing } from "../../../primitives/closing/AutoMovieMotionClosing";
import type { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";

/**
 * Ends that hold a body or a thing together.
 *
 * A hold is a pair of frames of any two bodies, so either of them may be the one that holds,
 * and what it takes may be a limb, a trunk, a garment, hair, a rope or a load. A contact of two
 * bodies acts on both: who gives way follows from their masses, from what bears them and from
 * `lead`.
 */
export namespace AutoMovieMotionGrappling {
  /** Ends that take hold together and let go together. */
  export interface IHold extends IAutoMovieMotionStart {
    /**
     * The holds of all bodies that take part, such as a forearm at a neck and a palm at the
     * back of a head. An end that lets go at another time is an act of its own.
     *
     * @minItems 1
     */
    readonly holds: readonly [AutoMovieMotionClosing.IGrip, ...AutoMovieMotionClosing.IGrip[]];

    /** When all of them are there, counted from the begin. */
    readonly arrives: AutoMovieMotionWhen;

    /** When the members have closed, counted from there. Seconds hold exactly. */
    readonly loads: AutoMovieMotionWhen;

    /**
     * How long they hold after that, or the moment at which what goes on meanwhile is over.
     * `null`, to the end of the staging.
     */
    readonly lasts: AutoMovieMotionWhen | null;

    /**
     * How the bodies stand when the holds are there. An end that stays in `bearings` stays to
     * the end of the act, so what bears a body that walks meanwhile is stated beside this act.
     */
    readonly stance: IAutoMovieMotionStance;

    /** Where ends go when the holds are over. A hold to the end has no return. */
    readonly returns: readonly AutoMovieMotionReach.IThrough.IPlace[];
  }

  /**
   * Take hold, keep it for a time, let go and come back.
   *
   * A grab, a clinch, a headlock, a restraint, a held or squeezed hand, a hug and arms round a
   * shoulder are this act with other holds. How close two bodies are in an embrace is a hold too:
   * the place of one chest in the axes of the other one.
   *
   * What goes on meanwhile are acts beside this one that begin at `closed`. Where one of them says
   * when the hold is over, `lasts` names its end:
   *
   * - A throw, a takedown, a pull at the hair, help to stand up and a haul over an edge bring frames
   *   of either body to places with `AutoMovieMotionReach.bring`. An attempt that is denied has no
   *   such act.
   * - An escort, a hostage who is led, a supported walk and a walk hand in hand have
   *   `AutoMovieMotionPassage.steps` of each body. A blade that points at the one who is led is
   *   brought to its mark.
   * - In a hug, ends pat with `AutoMovieMotionReach.repeat`, and both sway with
   *   `AutoMovieMotionPosture.layOver` over a frame of each, so that neither pulls the other.
   * - A hand that is kissed is lifted, and `AutoMovieMotionContact.rest` lays the mouth on it. An arm
   *   or a thumb wrestle goes to and fro with `AutoMovieMotionReach.through`, and the same contact
   *   pins the loser.
   * - A tug of war leads the rope through places in the same way, with the steps of both sides.
   * - To disarm somebody, two such acts hold the arm. The end of the first one is free after the
   *   struggle and takes the thing with `AutoMovieMotionHandling.takeFromCarrier`, and the second one
   *   lasts until then.
   * - Who shields a partner steps between first, and this act begins with the last step.
   * - Further holders of a load that `AutoMovieMotionHandling.pickUp` takes up arrive at its
   *   `contact`, have closed at its `lifts` and last until `leaves` of the act that puts it down.
   *
   * @returns The act with the moments `begin`, `contact`, `closed`, `leaves` and `end`. A hold to
   *   the end of the staging has neither `leaves` nor `end`.
   */
  export function hold(props: IHold): IAutoMovieStagingGroup {
    const { location } = props;
    return act(props, ({ holds, arrives, loads, lasts, stance, returns }) => {
      const leaves: IAutoMovieInstantReference | null = lasts === null
        ? null
        : at("leaves");
      const back = leaves === null ? null : returned(location, leaves, returns);
      return {
        moments: [
          comes("contact", at("begin"), arrives),
          follows("closed", at("contact"), loads),
          ...(lasts === null || back === null ? [] : [comes("leaves", at("closed"), lasts), back.end]),
        ],
        lasting: borne(stance, lasts === null ? null : at("end")),
        way: [
          ...gripped(location, holds, { contact: at("contact"), closed: at("closed"), until: () => leaves }),
          ...stood(leading("contact", arrives, leaves), at("contact"), stance),
          ...(back?.way ?? []),
        ],
      };
    });
  }
}
