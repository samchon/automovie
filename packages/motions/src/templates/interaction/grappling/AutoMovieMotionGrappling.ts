import type { IAutoMovieStagingGroup } from "@automovie/interface";

import type { StatementDraft } from "../../../internal/statement/StatementDraft";
import { act } from "../../../internal/statement/act";
import { at } from "../../../internal/statement/at";
import { borne } from "../../../internal/statement/borne";
import { brought } from "../../../internal/statement/brought";
import { comes } from "../../../internal/statement/comes";
import { comesLast } from "../../../internal/statement/comesLast";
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
 * Bodies that take hold of each other and move each other.
 *
 * A hold is a pair of frames of any two bodies, so either of them may be the one that holds,
 * and what it takes may be a limb, a trunk, a garment or hair. A contact of two bodies acts on
 * both: who gives way follows from their masses, from what bears them and from `lead`.
 */
export namespace AutoMovieMotionGrappling {
  /** What every act takes that takes hold of a body. */
  export interface ITakesHold extends IAutoMovieMotionStart {
    /**
     * The holds, such as a forearm at a neck and a palm at the back of a head.
     *
     * @minItems 1
     */
    readonly holds: readonly [AutoMovieMotionClosing.IGrip, ...AutoMovieMotionClosing.IGrip[]];

    /** When all of them are there, counted from the begin. */
    readonly arrives: AutoMovieMotionWhen;

    /** When the members have closed, counted from there. Seconds hold exactly. */
    readonly loads: AutoMovieMotionWhen;

    /** How the body that takes hold stands when it is there. */
    readonly stance: IAutoMovieMotionStance;

    /** Where ends go when the holds are over. Empty, further statements or nobody say it. */
    readonly returns: readonly AutoMovieMotionReach.IThrough.IPlace[];
  }

  /** A hold that lasts. */
  export interface IClinch extends ITakesHold {
    /** How long it lasts after the members have closed. */
    readonly lasts: AutoMovieMotionWhen;
  }

  /**
   * Take hold of a body, keep it for a time and let go.
   *
   * A grab, a clinch, a headlock, a restraint and a hand that is held or squeezed are this
   * act with other holds.
   *
   * @returns The act with the moments `begin`, `contact`, `closed`, `leaves` and `end`.
   */
  export function clinch(props: IClinch): IAutoMovieStagingGroup {
    return act(props, (given) => ({
      ...taking(props, given),
      moments: [
        ...closing(given),
        comes("leaves", at("closed"), given.lasts),
        returned(props.location, at("leaves"), given.returns).end,
      ],
    }));
  }

  /** The hold moves frames of the bodies. */
  export interface IMoves {
    /** The variant. */
    readonly type: "moves";

    /**
     * Where frames of either body are drawn, each counted from `closed`: a trunk that turns in
     * under the partner, hips that sink, a head that follows the hair.
     *
     * @minItems 1
     */
    readonly places: readonly [AutoMovieMotionReach.IThrough.IPlace, ...AutoMovieMotionReach.IThrough.IPlace[]];

    /** How long all of them stay there, more than 0. Seconds hold exactly. */
    readonly stays: AutoMovieMotionWhen;
  }

  /** The attempt is denied: the hold is there and nobody moves. */
  export interface IDenied {
    /** The variant. */
    readonly type: "denied";

    /** How long the attempt lasts. */
    readonly lasts: AutoMovieMotionWhen;
  }

  /** An attempt to move a body by a hold. */
  export interface IGrapple extends ITakesHold {
    /** What comes of it. The author decides. */
    readonly outcome: IMoves | IDenied;
  }

  /**
   * Take hold of a body and draw it somewhere, or fail to.
   *
   * A throw, a pull at the hair, a takedown, help to stand up or sit up and a haul over an
   * edge are this act with other holds and places. What bears each body keeps bearing it
   * unless a statement of the author ends that.
   *
   * @returns The act with the moments `begin`, `contact`, `closed`, `leaves` and `end`, and
   *   `moved` where the hold moves something.
   */
  export function grapple(props: IGrapple): IAutoMovieStagingGroup {
    const { location } = props;
    return act(props, (given) => {
      const { outcome, returns } = given;
      const taken = taking(props, given);
      return {
        ...taken,
        moments: [
          ...closing(given),
          ...(outcome.type === "denied" ? [comes("leaves", at("closed"), outcome.lasts)] : [
            comesLast("moved", outcome.places.map((
              _: AutoMovieMotionReach.IThrough.IPlace,
              index: number,
            ) => at(`way/moves${index}/arrival`))),
            follows("leaves", at("moved"), outcome.stays),
          ]),
          returned(location, at("leaves"), returns).end,
        ],
        way: [
          ...taken.way,
          ...(outcome.type === "denied" ? [] : outcome.places.map((
            place: AutoMovieMotionReach.IThrough.IPlace,
            index: number,
          ): StatementDraft =>
            brought(`moves${index}`, location, at("closed"), place, at("leaves")))),
        ],
      };
    });
  }

  function closing(
    { arrives, loads }: Omit<ITakesHold, "id" | "location">,
  ): readonly StatementDraft[] {
    return [
      comes("contact", at("begin"), arrives),
      follows("closed", at("contact"), loads),
    ];
  }

  /** The holds from `contact` to `leaves`, how the body stands, and the ways back. */
  function taking(
    { location }: IAutoMovieMotionStart,
    { holds, arrives, stance, returns }: Omit<ITakesHold, "id" | "location">,
  ): { readonly lasting: readonly StatementDraft[]; readonly way: readonly StatementDraft[] } {
    return {
      lasting: borne(stance, at("end")),
      way: [
        ...gripped(location, holds, { contact: at("contact"), closed: at("closed"), until: () => at("leaves") }),
        ...stood(leading("contact", arrives, at("leaves")), at("contact"), stance),
        ...returned(location, at("leaves"), returns).way,
      ],
    };
  }
}
