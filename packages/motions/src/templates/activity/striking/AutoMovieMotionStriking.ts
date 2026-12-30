import type {
  IAutoMovieInstantReference,
  IAutoMovieStagingGroup,
} from "@automovie/interface";

import type { IDelivered } from "../../../internal/statement/IDelivered";
import type { StatementDraft } from "../../../internal/statement/StatementDraft";
import { after } from "../../../internal/statement/after";
import { brought } from "../../../internal/statement/brought";
import { comes } from "../../../internal/statement/comes";
import { delivered } from "../../../internal/statement/delivered";
import { during } from "../../../internal/statement/during";
import { labelled } from "../../../internal/statement/labelled";
import { returned } from "../../../internal/statement/returned";
import { sharedMoment } from "../../../internal/statement/sharedMoment";
import { stood } from "../../../internal/statement/stood";
import type { AutoMovieMotionWhen } from "../../../primitives/act/AutoMovieMotionWhen";
import type { IAutoMovieMotionStance } from "../../../primitives/act/IAutoMovieMotionStance";
import type { IAutoMovieMotionStart } from "../../../primitives/act/IAutoMovieMotionStart";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import type { AutoMovieMotionSocial } from "../../interaction/social/AutoMovieMotionSocial";
import type { AutoMovieMotionThrowing } from "../sport/AutoMovieMotionThrowing";

const own = labelled("Striking");
const { act, at, borne, leading, meets } = own;

/** An exchange hands its own moments to blows and answers, so it is labelled apart from them. */
const exchanges = labelled("StrikingExchange");

/**
 * Bodies that fight, with bare ends or with something they hold.
 *
 * Blades that stay together after they met are `AutoMovieMotionContact.rest`, whose `lead` says
 * which one the other follows. A slap, a poke or a shove without a blow is
 * `AutoMovieMotionTouch.touch`. What follows from the first touch, or from none, is
 * `AutoMovieMotionStrike.outcomes`.
 */
export namespace AutoMovieMotionStriking {
  /** A blow of a whole body. */
  export interface IBlow extends IDelivered {}

  /**
   * Wind up, meet a target with speed, run on and come back.
   *
   * A jab, a cross, a hook, an uppercut, a backfist, an elbow, a headbutt, a knee, a stomp, a sweep
   * and every kick are other ends, targets, turning points and directions. So are a kick of a horse and a
   * butt of a ram. A cut, a thrust, a riposte, a stab and a swing of a club have grips. A spinning blow
   * has a turn in `goes`, a lunge has its steps there, and a jumping kick has its flight.
   *
   * A feint stops at a place on the way to the target, with joints that come to rest there. A
   * staged miss has a target beside the partner. A blow that is meant to be parried is an ordinary
   * one, and what the defender holds in its way belongs to `between`.
   *
   * @returns The act with the moments `begin`, `turn`, `contact`, `finish` and `end`.
   */
  export function blow({ until, ...props }: IBlow): IAutoMovieStagingGroup {
    const cut = until === undefined ? {} : { until: sharedMoment("@Striking/cut", until) };
    return act({ ...props, ...cut }, (given) => delivered(props.location, given, own));
  }

  /** A body that is on guard. */
  export interface IGuard extends IAutoMovieMotionStart {
    /**
     * How the body goes from the begin on, as for a blow: feet that are set one after the other, or
     * steps that keep the stance. `null`, the bearings alone bear it.
     */
    readonly goes: AutoMovieMotionThrowing.IGoes | null;

    /**
     * What is held up, such as two fists, the hilt and the point of a blade, a shield or the horns.
     * Each follows its target until the act ends. A body that guards
     * something has its root here, and its target is of the type `between`: the opponent and what is
     * guarded, with weights that say how near to each.
     *
     * @minItems 1
     */
    readonly raises: readonly [IGuard.IRaise, ...IGuard.IRaise[]];

    /** When the guard is taken, counted from the begin. */
    readonly arrives: AutoMovieMotionWhen;

    /** How long it is kept. A zero dwell keeps the arrival goal alone. `null` keeps the guard open. */
    readonly lasts: AutoMovieMotionWhen | null;

    /** Movements that lie over the kept guard, such as hips that bounce. */
    readonly sways: readonly Omit<AutoMovieMotionPosture.ILayOver, keyof IAutoMovieMotionStart | "lasts">[];

    /** What watches the opponent from `arrival` on. */
    readonly looks: readonly AutoMovieMotionSocial.IAttends[];

    /** What bears the body where `goes` does not, and how it stands at `arrival`. */
    readonly stance: IAutoMovieMotionStance;
  }
  export namespace IGuard {
    /** An end raised with the guard or ahead of it. */
    export interface IRaise extends Omit<AutoMovieMotionReach.IThrough.IPlace, "arrives"> {
      /** Use `"guard"` to share the guard's arrival, including a guard with no dwell. An earlier raise counts from the begin. */
      readonly arrives: "guard" | AutoMovieMotionWhen;
    }
  }

  /**
   * Take a guard and keep it, standing or going.
   *
   * The guard of a boxer, a middle, high or hanging guard of a blade, and steps with raised
   * hands are other places and other beats. A held thing is in its grips by a statement of the
   * author.
   *
   * A defender on a court who stays between an attacker and the basket, a goalkeeper who shifts
   * between the ball and the goal, and a dog that keeps a sheep from a gate are this act too, with a
   * hand toward the ball as a further place. They follow without delay. One who reacts late has a law
   * of the type `lag` laid over the joints with `AutoMovieMotionPosture.layOver`.
   *
   * @returns The act with the moments `begin`, `arrival` and `end`. A guard to the end of the
   *   staging has no `end`. A beat `set` of `goes` comes at `goes/set`.
   */
  export function guard(props: IGuard): IAutoMovieStagingGroup {
    const { location } = props;
    return act(props, (
      { goes, raises, arrives, lasts: stays, sways, looks, stance },
    ) => {
      const { moments, end } = meets("arrival", arrives, stays);
      const arrival = at("arrival");
      // Reach declares atCoincidence for a named end. Only a literal zero is already a point.
      const guardStay = stays === 0 ? 0 : end;
      return {
        moments,
        lasting: [
          ...(goes === null ? [] : [AutoMovieMotionPassage.course({ ...goes, id: "goes", location, from: at("begin") })]),
          ...borne(stance, end),
        ],
        way: [
          ...raises.map((
            { arrives: when, ...place }: IGuard.IRaise,
            index: number,
          ): StatementDraft => brought(`raises${index}`, location, at("begin"), {
            ...place, arrives: when === "guard" ? arrival : when,
          }, when === "guard" ? guardStay : end)),
          ...stood(leading("arrival", arrives, end), arrival, stance),
          ...looks.map((
            look: AutoMovieMotionSocial.IAttends,
            index: number,
          ): StatementDraft =>
            AutoMovieMotionReach.look({ ...look, id: `looks${index}`, location, from: at("begin"), arrives: arrival, lasts: guardStay })),
          ...sways.map((
            sway: IGuard["sways"][number],
            index: number,
          ): StatementDraft =>
            AutoMovieMotionPosture.layOver({ ...sway, id: `sways${index}`, location, from: arrival, lasts: end })),
        ],
      };
    });
  }

  /** A body that answers an attack. */
  export interface IDefend extends IAutoMovieMotionStart {
    /**
     * When the answer sets out, counted from the begin, which is the moment at which the attack can
     * be seen. The longer, the later the defence.
     */
    readonly reads: AutoMovieMotionWhen;

    /** How the body goes from `read` on, as for a blow. `null`, the bearings alone bear it. */
    readonly goes: AutoMovieMotionThrowing.IGoes | null;

    /**
     * Where ends are then: a hand, a shin or a blade in the way of the attack, or a head off its
     * line. A target on what strikes moves with it.
     *
     * @minItems 1
     */
    readonly answers: readonly [IDefend.IAnswer, ...IDefend.IAnswer[]];

    /** When they are there, counted from `read`, more than 0. */
    readonly arrives: AutoMovieMotionWhen;

    /** The moment at which the attack comes, such as `contact` of the blow. */
    readonly contact: IAutoMovieInstantReference;

    /** How long they stay, counted from there. It ends after their arrival, also where they come too late. */
    readonly lasts: AutoMovieMotionWhen;

    /** Where ends go then, counted from `leaves`. Empty, further statements or nobody say it. */
    readonly returns: readonly AutoMovieMotionReach.IThrough.IPlace[];

    /** How the body stands when the ends are there. */
    readonly stance: IAutoMovieMotionStance;
  }
  export namespace IDefend {
    /** One end and where it answers the attack. */
    export type IAnswer = Omit<AutoMovieMotionReach.IThrough.IPlace, "arrives">;
  }

  /**
   * See an attack, bring ends into its way or out of it, and come back.
   *
   * A cover, a parry with a hand or a blade, a block with a forearm, an elbow or a shield, and a
   * shin that checks a kick are places in the way. A slip, a roll and a sway are places of the head
   * beside, under and behind the line. Whether the attack is stopped follows from what it meets:
   * the act changes neither the blow nor its moment.
   *
   * @returns The act with the moments `begin`, `read`, `arrival`, `contact`, `leaves` and `end`. A
   *   defence that comes too late has its `arrival` after `contact`.
   */
  export function defend(props: IDefend): IAutoMovieStagingGroup {
    const { location } = props;
    return act(props, (
      { reads, goes, answers, arrives, contact, lasts, returns, stance },
    ) => {
      const back = returned(location, at("leaves"), returns, own);
      return {
        moments: [
          comes("read", at("begin"), reads), comes("arrival", at("read"), arrives), after("contact", contact, 0),
          comes("leaves", at("contact"), lasts), back.end,
        ],
        lasting: [
          ...(goes === null ? [] : [AutoMovieMotionPassage.course({ ...goes, id: "goes", location, from: at("read") })]),
          ...borne(stance, at("end")),
        ],
        way: [
          ...answers.map((
            answer: IDefend.IAnswer,
            index: number,
          ): StatementDraft =>
            brought(`answers${index}`, location, at("read"), { ...answer, arrives: at("arrival") }, at("leaves"))),
          ...stood(during(at("read"), at("arrival")), at("arrival"), stance),
          ...back.way,
        ],
      };
    });
  }

  /** Blows that follow each other. */
  export interface IExchange extends IAutoMovieMotionStart {
    /**
     * The blows in order. Whoever strikes and whoever answers may change from one to the next.
     *
     * @minItems 1
     */
    readonly blows: readonly [IExchange.ITurn, ...IExchange.ITurn[]];
  }
  export namespace IExchange {
    /** One blow and what is done against it. */
    export interface ITurn {
      /**
       * When it begins, counted from the contact of the blow before, the first one from the begin. A
       * counter begins at once, and a combination while the end before still runs on.
       */
      readonly when: AutoMovieMotionWhen;

      readonly blow: Omit<IBlow, keyof IAutoMovieMotionStart>;

      /** Answers of one or more bodies, each counted from the begin of this blow. Empty, nobody answers it. */
      readonly answers: readonly Omit<IDefend, keyof IAutoMovieMotionStart | "contact">[];
    }
  }

  /**
   * Trade blows: a combination, a counter, a round of parry and riposte.
   *
   * Blow 1 is the act `blow1` in it, and its second answer `answer1x1`, both counted from 0. What
   * they meet decides whether an answer stops a blow.
   *
   * @returns The act with the moments `begin`, `set0`, `contact0` and so on for each blow, and `end`,
   *   which comes with the end of the last blow.
   */
  export function exchange({ until, ...props }: IExchange): IAutoMovieStagingGroup {
    const { location } = props;
    const { act, at } = exchanges;
    // Each child owns its interruptible motion and its continuing supports.
    const cut = until === undefined ? {} : { until: sharedMoment("@StrikingExchange/cut", until) };
    return act(props, ({ blows }) => {
      const moments: StatementDraft[] = [];
      const lasting: StatementDraft[] = [];
      for (const [index, { when, blow: given, answers }] of blows.entries()) {
        const from = at(`set${index}`);
        const contact = at(`contact${index}`);
        moments.push(
          comes(`set${index}`, at(index === 0 ? "begin" : `contact${index - 1}`), when),
          after(`contact${index}`, at(`blow${index}/contact`), 0),
        );
        lasting.push(
          blow({ ...given, ...cut, id: `blow${index}`, location, from }),
          ...answers.map((answer, which) =>
            defend({ ...answer, ...cut, id: `answer${index}x${which}`, location, from, contact })),
        );
      }
      moments.push(after("end", at(`blow${blows.length - 1}/end`), 0));
      return { moments, lasting, way: [] };
    });
  }
}
