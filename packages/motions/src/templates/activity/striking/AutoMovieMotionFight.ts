import type { AutoMovieBodySide, IAutoMovieFrameOffset, IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMovieStagingGroup, IAutoMovieVector3 } from "@automovie/interface";

import { BLOWS } from "../../../internal/fight/BLOWS";
import type { IBlow } from "../../../internal/fight/IBlow";
import { fightCourse } from "../../../internal/fight/fightCourse";
import { fistRaised } from "../../../internal/fight/fistRaised";
import { strikingEnd } from "../../../internal/fight/strikingEnd";
import { OPEN_PLACE } from "../../../internal/statement/OPEN_PLACE";
import { OPEN_TURNS } from "../../../internal/statement/OPEN_TURNS";
import type { StatementDraft } from "../../../internal/statement/StatementDraft";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { ZERO } from "../../../internal/statement/ZERO";
import { act } from "../../../internal/statement/act";
import { after } from "../../../internal/statement/after";
import { at } from "../../../internal/statement/at";
import { bodyOf } from "../../../internal/statement/bodyOf";
import { comesLast } from "../../../internal/statement/comesLast";
import { held } from "../../../internal/statement/held";
import { onPart } from "../../../internal/statement/onPart";
import { shifted } from "../../../internal/statement/shifted";
import { turnedBy } from "../../../internal/statement/turnedBy";
import { valued } from "../../../internal/statement/valued";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { levelAt } from "../../../internal/whole-body/levelAt";
import { limbsOf } from "../../../internal/whole-body/limbsOf";
import { otherOf } from "../../../internal/whole-body/otherOf";
import { outOf } from "../../../internal/whole-body/outOf";
import { underFeet } from "../../../internal/whole-body/underFeet";
import type { AutoMovieMotionWhen } from "../../../primitives/act/AutoMovieMotionWhen";
import type { IAutoMovieMotionBody } from "../../../primitives/act/IAutoMovieMotionBody";
import type { IAutoMovieMotionStart } from "../../../primitives/act/IAutoMovieMotionStart";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import { AutoMovieMotionGrip } from "../../interaction/handling/AutoMovieMotionGrip";
import { AutoMovieMotionStriking } from "./AutoMovieMotionStriking";

/**
 * Blows by their names, from a person who stands: punches, elbows, a headbutt, knees and kicks.
 *
 * A name alone is enough. The foot ahead, the partner and the place that is met are parameters. All
 * lengths are shares of the leg of whoever strikes, so one name fits every body, and all of them,
 * the degrees, the speeds and the seconds are chosen. Whoever has the right foot ahead does the
 * mirror image. Another blow, a defence and an exchange of blows are `AutoMovieMotionStriking`.
 *
 * The body has the sites of a person, or says which of its own take their place.
 */
export namespace AutoMovieMotionFight {
  /** The blows. */
  export type Kind = keyof typeof BLOWS;

  /** Who fights. */
  export interface IGuard extends IAutoMovieMotionStart {
    readonly body: IAutoMovieMotionBody;

    /** The foot that is ahead. The left one when absent. */
    readonly lead?: AutoMovieBodySide;

    /** When it stood where its places are counted from, looking at the partner. The begin when absent. */
    readonly stood?: IAutoMovieInstantReference;

    /** The level ground below the body, with `+Y` up. Between both soles as they stand when absent. */
    readonly ground?: IAutoMovieFrameReference;
  }

  /**
   * Step into a fighting stance with both fists before the jaw, and keep it until the act is called
   * off.
   *
   * @returns The act with the moments `begin`, `arrival` and `end`, which come together.
   */
  export function guard(props: IGuard): IAutoMovieStagingGroup {
    const { location } = props;
    return act(props, ({ body, lead = "left", stood = at("begin"), ground = underFeet(body, stood) }) => ({
      moments: [after("arrival", at("way/goes/guard"), 0), after("end", at("arrival"), 0)],
      way: [
        AutoMovieMotionPassage.course({ ...fightCourse({ body, stood, ground, lead }), id: "goes", location, from: at("begin") }),
        ...SIDES.flatMap((side) => fist({ location, body, side, shape: "fist", lasts: null })),
      ],
    }));
  }

  /** A blow. */
  export interface IStrike extends IGuard {
    readonly kind: Kind;

    /** What is met. `null` or absent, the blow goes where a partner of the same size would be. */
    readonly against?: IAgainst | null;

    /**
     * Metres per second at the contact. That of the blow when absent. `null`, nobody states it, as
     * where something in the way shall stop the blow. A blow at nobody has none.
     *
     * @exclusiveMinimum 0
     */
    readonly speed?: number | null;
  }

  /** Who or what is met. */
  export interface IAgainst {
    readonly body: IAutoMovieMotionBody;

    /**
     * The part that is met, or any frame: a mark on a bag, a `base` frame where an evasion shall not
     * lead the blow. The part of a person that the blow usually meets, such as `chin`, when absent.
     */
    readonly on?: string | IAutoMovieFrameReference;
  }

  /**
   * Step into the stance, strike out of it and come back into the guard, which stays.
   *
   * A partner stands where `partner` says. A step to somebody farther away is an act before it.
   *
   * @returns The act with the moments `begin`, `guard`, where the stance is taken, `turn`, `contact`
   *   and `end`. The beats of the feet are `goes/bears`, `goes/lands` and so on.
   */
  export function strike(props: IStrike): IAutoMovieStagingGroup {
    const { location } = props;
    return act(props, ({ body, kind, lead = "left", against = null, speed, stood = at("begin"), ground = underFeet(body, stood) }) => {
      const { own, end: name, on: usual, distance, back, along, speed: usually, drives, chest, elbow, shape = "fist", kicks = false, switches, faces, push, sinks }: IBlow = BLOWS[kind];
      const { leg, legs } = limbsOf(body);
      const side: AutoMovieBodySide = own === "lead" ? lead : otherOf(lead);
      // The table is that of a left foot ahead. No number becomes a negative nothing.
      const mirrored = ({ x, y, z }: IAutoMovieVector3): IAutoMovieVector3 => ({ x: x * outOf(lead) + 0, y, z });
      const degrees = ([winds, lands]: readonly [number, number]): readonly [number, number] => [winds * outOf(lead) + 0, lands * outOf(lead) + 0];
      const on: string = lead === "left" ? usual : opposite(usual);
      const end: IAutoMovieFrameReference = strikingEnd(body, side, name);
      const target: IAutoMovieFrameReference = against === null
        // A partner who faces back has the right side where the own left one is.
        ? shifted(levelAt(held(onPart(body, opposite(on)), stood), { body, stood }), { z: leg(distance - DEPTH) })
        : levelAt(typeof against.on === "object" ? against.on : onPart(against.body, against.on ?? on), { body, stood });
      const from: IAutoMovieInstantReference = at(kicks ? "goes/bears" : "goes/guard");
      // A head, a knee and a foot leave both fists where they are.
      const fists = chest === undefined ? [] : [fistRaised(body, side)];
      const [turn, contact] = against === null ? ["blow/arrival0", "blow/arrival1"] : ["blow/turn", "blow/contact"];
      const pace: number | null = speed === undefined ? usually : speed;
      return {
        moments: [after("guard", at("goes/guard"), 0), after("turn", at(turn!), 0), after("contact", at(contact!), 0), comesLast("end", [at("goes/end"), at("blow/end")])],
        lasting: [
          AutoMovieMotionPassage.course({
            ...fightCourse({ body, stood, ground, lead, blow: { kicks: kicks ? side : null, switches, drives, faces: degrees(faces ?? (chest === undefined ? [0, 0] : [0.4 * chest[0], 0.4 * chest[1]])), push, sinks } }),
            id: "goes", location, from: at("begin"),
          }),
          against === null
            ? AutoMovieMotionReach.through({
              id: "blow", location, from, targets: [
                { end, target: shifted(target, legs(mirrored(back))), arrives: at("goes/winds"), stance: UNSTATED }, { end, target, arrives: at("goes/drives"), stance: UNSTATED },
                ...fists.map((place) => ({ ...place, arrives: FINISH + 0.35 })),
              ],
            })
            : AutoMovieMotionStriking.blow({
              id: "blow", location, from, end, target, speed: pace === null ? null : { along: unit(mirrored(along)), value: pace, tolerance: 0.1 * pace }, windup: { type: "place", turn: legs(mirrored(back)) },
              between: { a: { bodies: [bodyOf.id(body)] }, b: { bodies: [bodyOf.id(against.body)] } }, law: { type: "solid" }, preparation: at("goes/winds"), delivery: at("goes/drives"), finish: FINISH,
              grips: [], holds: null, goes: null, raises: [], returns: fists, bearings: [], balanced: [], root: null, named: [], free: [],
            }),
        ],
        way: [
          ...SIDES.flatMap((hand) => fist({ location, body, side: hand, shape, lasts: chest !== undefined && hand === side ? at("blow/begin") : null })),
          ...(chest === undefined ? [] : degrees(chest).map((turned, index): StatementDraft => ({
            type: "goal", id: index === 0 ? "chestWinds" : "chestComes", when: { type: "moment", at: at(index === 0 ? "turn" : "contact") }, approach: { from: index === 0 ? from : at("turn") },
            aim: { type: "frame", in: shifted(held(onPart(body), stood), undefined, turnedBy("y", turned)), frame: onPart(body, "chest"), hold: { ...OPEN_PLACE, ...OPEN_TURNS, turnY: ZERO } },
          }))),
          ...(elbow === undefined ? [] : [{ ...valued("elbowBends", at("contact"), { coordinate: bodyOf.joint(body, `${side}LowerArm`, "flexion"), value: elbow, spread: 3 }), approach: { from: at("turn") } }]),
        ],
      };
    });
  }

  /** Whose blow it is, and when that body stood where it strikes from. */
  export interface IPartner {
    readonly body: IAutoMovieMotionBody;
    readonly kind: Kind;
    readonly stood: IAutoMovieInstantReference;
  }

  /** Where the hips of a partner of the same size are for a blow: so far ahead that it lands, and facing back. */
  export function partner({ body, kind, stood }: IPartner): IAutoMovieFrameOffset {
    return shifted(held(onPart(body), stood), { z: limbsOf(body).leg(BLOWS[kind].distance) }, turnedBy("y", 180));
  }
}

/** A hand before the jaw from the moment of the stance on, in its shape. */
function fist({ location, body, side, shape, lasts }: Pick<IAutoMovieMotionStart, "location"> & Required<Pick<IBlow, "shape">> & {
  readonly body: IAutoMovieMotionBody;
  readonly side: AutoMovieBodySide;
  readonly lasts: AutoMovieMotionWhen | null;
}): readonly IAutoMovieStagingGroup[] {
  const arrives: IAutoMovieInstantReference = at("goes/guard");
  return [
    AutoMovieMotionStriking.guard({
      id: `${side}Fist`, location, from: at("begin"), goes: null, raises: [{ ...fistRaised(body, side), arrives }], arrives, lasts, sways: [], looks: [], stance: UNSTATED,
    }),
    AutoMovieMotionPosture.show({ id: `${side}Hand`, location, from: at("begin"), bends: AutoMovieMotionGrip.shape({ body, side }, shape), arrives: 0.4, lasts: null }),
  ];
}

/** The same part on the other side. One in the middle is its own. */
function opposite(part: string): string {
  return part.replace(/^(left|right)/, (side) => otherOf(side as AutoMovieBodySide));
}

function unit({ x, y, z }: IAutoMovieVector3): IAutoMovieVector3 {
  const length: number = Math.hypot(x, y, z);
  return { x: x / length, y: y / length, z: z / length };
}

/** Seconds from the contact until the blow has run out. */
const FINISH: number = 0.3;

/** How far the front of a body lies ahead of its hips on both persons together, as a share of the leg. */
const DEPTH: number = 0.2;
