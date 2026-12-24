import type {
  IAutoMovieInstantReference,
  IAutoMovieStagingGroup,
} from "@automovie/interface";

import type { StatementDraft } from "../../../internal/statement/StatementDraft";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { act } from "../../../internal/statement/act";
import { after } from "../../../internal/statement/after";
import { approached } from "../../../internal/statement/approached";
import { at } from "../../../internal/statement/at";
import { borne } from "../../../internal/statement/borne";
import { brought } from "../../../internal/statement/brought";
import { comes } from "../../../internal/statement/comes";
import { comesLast } from "../../../internal/statement/comesLast";
import { follows } from "../../../internal/statement/follows";
import { gripped } from "../../../internal/statement/gripped";
import { leading } from "../../../internal/statement/leading";
import { returned } from "../../../internal/statement/returned";
import { standing } from "../../../internal/statement/standing";
import { stood } from "../../../internal/statement/stood";
import type { AutoMovieMotionWhen } from "../../../primitives/act/AutoMovieMotionWhen";
import type { IAutoMovieMotionJoin } from "../../../primitives/act/IAutoMovieMotionJoin";
import type { IAutoMovieMotionPose } from "../../../primitives/act/IAutoMovieMotionPose";
import type { IAutoMovieMotionStart } from "../../../primitives/act/IAutoMovieMotionStart";
import { AutoMovieMotionClosing } from "../../../primitives/closing/AutoMovieMotionClosing";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import type { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import type { AutoMovieMotionGrappling } from "./AutoMovieMotionGrappling";

/** A thing that is fought over, and a body that is led against its will. */
export namespace AutoMovieMotionHostage {
  /** The thing changes its holder. */
  export interface ITaken {
    /** The variant. */
    readonly type: "taken";

    /** The new holder `a` and the place `b` on the thing. */
    readonly grip: IAutoMovieMotionJoin;

    /** The members that close on it. `null`, further statements or nobody say it. */
    readonly closes: AutoMovieMotionClosing.IGrasp | null;

    /** When it is there, counted from the end of the struggle. */
    readonly reaches: AutoMovieMotionWhen;

    /** How long both hold the thing. Seconds hold exactly. */
    readonly overlap: AutoMovieMotionWhen;

    /** How long it is held after that. `null`, to the end of the staging. */
    readonly keeps: AutoMovieMotionWhen | null;

    /** How the body stands when it takes the thing. */
    readonly stance: IAutoMovieMotionPose;
  }

  /** The thing stays with its holder. */
  export interface IDenied {
    /** The variant. */
    readonly type: "denied";
  }

  /** An attempt to take a thing from its holder. */
  export interface IDisarm extends Omit<
    AutoMovieMotionGrappling.ITakesHold,
    "holds"
  > {
    /**
     * The holds on the one who has the thing, such as on wrist and forearm.
     *
     * @minItems 1
     */
    readonly holds: readonly [IDisarm.IHold, ...IDisarm.IHold[]];

    /**
     * How the thing is held at first. `null`, a statement of the author holds it, at least until
     * `parts` where it is taken.
     */
    readonly grip: IAutoMovieMotionJoin | null;

    /** How long both struggle once the members have closed. Seconds hold exactly. */
    readonly struggles: AutoMovieMotionWhen;

    /** Whether it is taken. The author decides. */
    readonly outcome: ITaken | IDenied;
  }
  export namespace IDisarm {
    /** One hold. */
    export interface IHold extends AutoMovieMotionClosing.IGrip {
      /** Whether this end lets go after the struggle, so that it can take the thing. Else it holds until the thing has changed hands. */
      readonly frees: boolean;
    }
  }

  /**
   * Take hold of an arm, struggle, and take the thing or fail to.
   *
   * It is the whole scene of both, so the one who has the thing needs no act of its own.
   *
   * @returns The act with the moments `begin`, `contact`, `closed`, `struggled`, `parts`, at
   *   which the thing has changed hands or the attempt is over, and `end`.
   */
  export function disarm(props: IDisarm): IAutoMovieStagingGroup {
    const { location } = props;
    return act(props, (
      { holds, arrives, loads, grip, struggles, outcome, stance, returns },
    ) => {
      const back = returned(location, at("parts"), returns);
      return {
        moments: [
          comes("contact", at("begin"), arrives), follows("closed", at("contact"), loads), follows("struggled", at("closed"), struggles),
          outcome.type === "taken" ? after("parts", at("way/passes/parts"), 0) : after("parts", at("struggled"), 0), back.end,
        ],
        lasting: borne(stance, at("end")),
        way: [
          ...gripped(location, holds, { contact: at("contact"), closed: at("closed"), until: (
            index,
          ) => at(holds[index]?.frees === true ? "struggled" : "parts") }),
          ...stood(leading("contact", arrives, at("parts")), at("contact"), stance),
          ...(outcome.type === "taken"
            ? [
                comes("reached", at("struggled"), outcome.reaches),
                // The end that takes the thing may still be busy with the arm, so its way begins after the struggle.
                AutoMovieMotionContact.handOver({
                  id: "passes", location, from: at("begin"), giver: grip, receiver: { ...outcome.grip, begin: approached(outcome.grip.begin, at("struggled")) },
                  arrives: at("reached"), overlap: outcome.overlap, lasts: outcome.keeps, place: null, stance: standing(outcome.stance),
                }),
                ...(outcome.closes === null ? [] : [AutoMovieMotionClosing.close({
                  ...outcome.closes, id: "closes", location, from: at("struggled"), arrives: at("passes/contact"), closes: at("passes/parts"),
                  lasts: outcome.keeps === null ? null : at("passes/end"),
                })]),
              ]
            : grip === null ? [] : [AutoMovieMotionContact.hold({ ...grip, id: "keeps", location, from: at("begin"), lasts: null, stance: UNSTATED })]),
          ...back.way,
        ],
      };
    });
  }

  /** Both stay where they are. */
  export interface IStays {
    /** The variant. */
    readonly type: "stays";

    /** How long, counted from `closed`. */
    readonly lasts: AutoMovieMotionWhen;
  }

  /** Both go. */
  export interface IWalks {
    /** The variant. */
    readonly type: "walks";

    /**
     * The steps of each body, from `closed` on.
     *
     * @minItems 1
     */
    readonly steps: readonly [IWalks.ISteps, ...IWalks.ISteps[]];
  }
  export namespace IWalks {
    /** The steps of one body. */
    export interface ISteps extends Omit<
      AutoMovieMotionPassage.ISteps,
      keyof IAutoMovieMotionStart
    > {}
  }

  /** A body that is held and led. */
  export interface IHold extends AutoMovieMotionGrappling.ITakesHold {
    /** What both do meanwhile. */
    readonly moves: IStays | IWalks;

    /** A frame of a held thing that follows its mark on the other body from `closed` on. `null`, nobody states it. */
    readonly points: Omit<AutoMovieMotionReach.IThrough.IPlace, "arrives"> | null;
  }

  /**
   * Hold a body, stay or go with it, and let it go.
   *
   * It is the whole scene of both. Who leads follows from `lead` of each hold. An escort, a
   * supported walk and a walk hand in hand or arm in arm are this act with other holds.
   *
   * @returns The act with the moments `begin`, `contact`, `closed`, `leaves` and `end`.
   */
  export function hold(props: IHold): IAutoMovieStagingGroup {
    const { location } = props;
    return act(props, (
      { holds, arrives, loads, moves, points, stance, returns },
    ) => {
      const back = returned(location, at("leaves"), returns);
      const walked = (
        _: IWalks.ISteps,
        index: number,
      ): IAutoMovieInstantReference => at(`way/walks${index}/end`);
      return {
        moments: [
          comes("contact", at("begin"), arrives), follows("closed", at("contact"), loads),
          moves.type === "stays" ? comes("leaves", at("closed"), moves.lasts) : comesLast("leaves", moves.steps.map(walked)), back.end,
        ],
        // On the way the steps bear the body from there on.
        lasting: borne(stance, at(moves.type === "stays" ? "end" : "closed")),
        way: [
          ...gripped(location, holds, { contact: at("contact"), closed: at("closed"), until: () => at("leaves") }),
          ...stood(leading("contact", arrives, at("leaves")), at("contact"), stance),
          ...(moves.type === "stays" ? [] : moves.steps.map((
            steps: IWalks.ISteps,
            index: number,
          ): StatementDraft =>
            AutoMovieMotionPassage.steps({ ...steps, id: `walks${index}`, location, from: at("closed") }))),
          ...(points === null ? [] : [brought("points", location, at("begin"), { ...points, arrives: at("closed") }, at("leaves"))]),
          ...back.way,
        ],
      };
    });
  }
}
