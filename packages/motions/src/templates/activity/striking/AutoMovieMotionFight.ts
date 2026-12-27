import type {
  AutoMovieBodySide,
  IAutoMovieFrameReference,
  IAutoMovieInstantReference,
  IAutoMovieNumberSum,
  IAutoMovieStagingGroup,
  IAutoMovieVector3,
} from "@automovie/interface";

import { BLOWS as BLOW_TABLE } from "../../../internal/fight/BLOWS";
import type { IBlow as Blow } from "../../../internal/fight/IBlow";
import { fightCourse } from "../../../internal/fight/fightCourse";
import { fistRaised } from "../../../internal/fight/fistRaised";
import { strikingEnd } from "../../../internal/fight/strikingEnd";
import { grip } from "../../../internal/handling/grip";
import { OPEN_PLACE } from "../../../internal/statement/OPEN_PLACE";
import { OPEN_TURNS } from "../../../internal/statement/OPEN_TURNS";
import type { StatementDraft } from "../../../internal/statement/StatementDraft";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { ZERO } from "../../../internal/statement/ZERO";
import { act } from "../../../internal/statement/act";
import { after } from "../../../internal/statement/after";
import { at } from "../../../internal/statement/at";
import { bodyOf } from "../../../internal/statement/bodyOf";
import { comes } from "../../../internal/statement/comes";
import { comesLast } from "../../../internal/statement/comesLast";
import { held } from "../../../internal/statement/held";
import { leaning } from "../../../internal/statement/leaning";
import { onPart } from "../../../internal/statement/onPart";
import { shifted } from "../../../internal/statement/shifted";
import { sum } from "../../../internal/statement/sum";
import { valued } from "../../../internal/statement/valued";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { levelAt } from "../../../internal/whole-body/levelAt";
import { limbsOf } from "../../../internal/whole-body/limbsOf";
import { otherOf } from "../../../internal/whole-body/otherOf";
import { outOf } from "../../../internal/whole-body/outOf";
import { sized } from "../../../internal/whole-body/sized";
import type { AutoMovieMotionWhen } from "../../../primitives/act/AutoMovieMotionWhen";
import type { IAutoMovieMotionImpact } from "../../../primitives/act/IAutoMovieMotionImpact";
import type { IAutoMovieMotionStart } from "../../../primitives/act/IAutoMovieMotionStart";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import type { IAutoMovieMotionBody } from "../../IAutoMovieMotionBody";
import { AutoMovieMotionStriking } from "./AutoMovieMotionStriking";

/**
 * Blows by authored data, from a person who stands: punches, elbows, a headbutt, knees and kicks.
 *
 * The foot ahead, stance timings and offsets, blow geometry, partner target and speeds are
 * authored parameters. Whoever has the right foot ahead does the mirror image. Another blow, a
 * defence and an exchange of blows are `AutoMovieMotionStriking`.
 *
 * The body has the sites of a person, or says which of its own take their place.
 */
export namespace AutoMovieMotionFight {
  /** Named blow definitions as authored data. */
  export const BLOWS = BLOW_TABLE;

  /** The named blows. */
  export type Kind = keyof typeof BLOW_TABLE;

  /** Authored geometry and timings of one blow. */
  export type IBlow = Blow;

  /** Authored stance timings, offsets, and fist placement. */
  export interface IStance extends fightCourse.IStance {
    /** Seconds in which each hand closes into its shape. */
    readonly handArrives: AutoMovieMotionWhen;

    /** Authored fist raise duration and arm-share offsets from the jaw. */
    readonly fist: {
      readonly arrives: AutoMovieMotionWhen;
      readonly out: number;
      readonly ahead: number;
    };
  }

  /** Who fights. */
  export interface IGuard extends IAutoMovieMotionStart {
    readonly body: IAutoMovieMotionBody;

    /** The foot that is ahead. */
    readonly lead: AutoMovieBodySide;

    /** When it stood where its places are counted from, looking at the partner. The begin when absent. */
    readonly stood?: IAutoMovieInstantReference;

    /** The level ground below the body, with `+Y` up. */
    readonly ground: IAutoMovieFrameReference;

    /** Authored stance timings, offsets, and fist placement. */
    readonly stance: IStance;
  }

  /**
   * Step into a fighting stance with both fists before the jaw, and keep it until the act is called
   * off.
   *
   * @returns The act with the moments `begin`, `arrival` and `end`, which come together.
   */
  export function guard(props: IGuard): IAutoMovieStagingGroup {
    const { location } = props;
    return act(
      props,
      ({ body, lead, stood = at("begin"), ground, stance }) => ({
        moments: [
          after("arrival", at("way/goes/guard"), 0),
          after("end", at("arrival"), 0),
        ],
        way: [
          AutoMovieMotionPassage.course({
            ...fightCourse({ body, stood, ground, lead, stance }),
            id: "goes",
            location,
            from: at("begin"),
          }),
          ...SIDES.flatMap((side) => fist({ location, body, side, shape: "fist", lasts: null, stance })),
        ],
      }),
    );
  }

  /** Authored strike timing and spread parameters. */
  export interface ITiming {
    readonly winds: AutoMovieMotionWhen;
    readonly finish: AutoMovieMotionWhen;
    readonly settles: AutoMovieMotionWhen;
    readonly elbowSpread: number;
    readonly push: number;

    /** Legs by which the hips are down in a blow, unless the blow says how far they sink before it. */
    readonly sinks: number;
    readonly hopTimes: { readonly hops: AutoMovieMotionWhen; readonly swapped: AutoMovieMotionWhen };
    readonly kickTimes: { readonly bears: AutoMovieMotionWhen; readonly draws: AutoMovieMotionWhen; readonly lands: AutoMovieMotionWhen; readonly stands: AutoMovieMotionWhen; readonly drawLift: number };
  }

  /** A blow. */
  export interface IStrike extends IGuard {
    /** Authored blow definition. */
    readonly blow: IBlow;

    /** Authored strike timing and spread parameters. */
    readonly timing: ITiming;

    /** What is met. `null`, the blow goes to the place stated for it in front of the fighter. */
    readonly against: IAgainst | null;

    /**
     * Speed at the contact, metres per second with its tolerance. `null`, nobody states one.
     * A blow at nobody has none.
     */
    readonly speed: Omit<IAutoMovieMotionImpact.ISpeed, "along" | "reflect"> | null;
  }

  /** Who or what is met. */
  export interface IAgainst {
    readonly body: IAutoMovieMotionBody;

    /** The part that is met, or any frame: a mark on a bag or a `base` frame. */
    readonly on: string | IAutoMovieFrameReference;
  }

  /**
   * Step into the stance, strike out of it and come back into the guard, which stays.
   *
   * @returns The act with the moments `begin`, `guard`, where the stance is taken, `turn`, `contact`
   *   and `end`. The beats of the feet are `goes/bears`, `goes/lands` and so on.
   */
  export function strike(props: IStrike): IAutoMovieStagingGroup {
    const { location } = props;
    return act(props, (
      { body, blow, timing, lead, against, speed, stood = at("begin"), ground, stance },
    ) => {
      const { own, end: name, ends, back, along, drives, chest, elbow, shape = "fist", kicks = false, switches, faces, draws, push = timing.push, sinks = timing.sinks }: IBlow = blow;
      const { legs } = limbsOf(body);
      const side: AutoMovieBodySide = own === "lead" ? lead : otherOf(lead);
      // The table is that of a left foot ahead. A right one ahead turns every length and every degree to the left into one to the right.
      const sided = (value: number): IAutoMovieNumberSum => sum({ value, factor: outOf(lead) });
      const mirrored = (
        { x, y, z }: IAutoMovieVector3,
      ): sized.IPlace<sized.IShare> => ({ x: sided(x), y, z });
      const degrees = (
        [winds, lands]: readonly [number, number],
      ): readonly [sized.IShare, sized.IShare] => [sided(winds), sided(lands)];
      const end: IAutoMovieFrameReference = strikingEnd(body, side, name);
      const target: IAutoMovieFrameReference = against === null
        ? shifted(held(onPart(body), stood), legs(mirrored(ends)))
        : levelAt(typeof against.on === "object" ? against.on : onPart(against.body, against.on), { body, stood });
      const from: IAutoMovieInstantReference = at(kicks ? "goes/bears" : "goes/guard");
      // A head, a knee and a foot leave both fists where they are.
      const fists = chest === undefined ? [] : [fistRaised(body, side, stance.fist)];
      const [turn, contact] = against === null ? ["blow/arrival0", "blow/arrival1"] : ["blow/turn", "blow/contact"];
      const shadowReturn: readonly StatementDraft[] = against === null && fists.length > 0
        ? [comes("cleared", at("goes/drives"), timing.finish), comes("fistBack", at("cleared"), stance.fist.arrives)]
        : [];
      return {
        moments: [after("guard", at("goes/guard"), 0), after("turn", at(turn!), 0), after("contact", at(contact!), 0), ...shadowReturn, comesLast("end", [at("goes/end"), at("blow/end")])],
        lasting: [
          AutoMovieMotionPassage.course({
            ...fightCourse({
              body, stood, ground, lead, stance,
              blow: {
                kicks: kicks ? side : null, switches, winds: timing.winds, drives, settles: timing.settles,
                hopTimes: timing.hopTimes, kickTimes: timing.kickTimes,
                faces: degrees(faces), draws: draws === undefined ? sized.times(sided(faces[1]), 0.5) : sided(draws), push, sinks, lowers: timing.sinks,
              },
            }),
            id: "goes", location, from: at("begin"),
          }),
          against === null
            ? AutoMovieMotionReach.through({
              id: "blow", location, from, targets: [
                { end, target: shifted(target, legs(mirrored(back))), arrives: at("goes/winds"), stance: UNSTATED }, { end, target, arrives: at("goes/drives"), stance: UNSTATED },
                ...fists.map((place) => ({ ...place, arrives: at("fistBack") })),
              ],
            })
            : AutoMovieMotionStriking.blow({
              id: "blow", location, from, end, target, speed: speed === null ? null : { ...speed, along, ...(lead === "left" ? {} : { reflect: "x" }) }, windup: { type: "place", turn: legs(mirrored(back)) },
              between: { a: { bodies: [bodyOf.id(body)] }, b: { bodies: [bodyOf.id(against.body)] } }, law: { type: "solid" }, preparation: at("goes/winds"), delivery: at("goes/drives"), finish: timing.finish,
              grips: [], holds: null, goes: null, raises: [], returns: fists, bearings: [], balanced: [], root: null, named: [], free: [],
            }),
        ],
        way: [
          ...SIDES.flatMap((hand) => fist({ location, body, side: hand, shape, lasts: chest !== undefined && hand === side ? at("blow/begin") : null, stance })),
          ...(chest === undefined ? [] : degrees(chest).map((
            turned,
            index,
          ): StatementDraft => ({
            type: "goal", id: index === 0 ? "chestWinds" : "chestComes", when: { type: "moment", at: at(index === 0 ? "turn" : "contact") }, approach: { from: index === 0 ? from : at("turn") },
            aim: { type: "frame", in: shifted(held(onPart(body), stood), undefined, leaning({ yaw: turned })), frame: onPart(body, "chest"), hold: { ...OPEN_PLACE, ...OPEN_TURNS, turnY: ZERO } },
          }))),
          ...(elbow === undefined ? [] : [{ ...valued("elbowBends", at("contact"), { coordinate: bodyOf.joint(body, `${side}LowerArm`, "flexion"), value: elbow, spread: timing.elbowSpread }), approach: { from: at("turn") } }]),
        ],
      };
    });
  }
}

/** A hand before the jaw from the moment of the stance on, in its shape. */
function fist({ location, body, side, shape, lasts, stance }: Pick<IAutoMovieMotionStart, "location"> & Required<Pick<Blow, "shape">> & {
  readonly body: IAutoMovieMotionBody;
  readonly side: AutoMovieBodySide;
  readonly lasts: AutoMovieMotionWhen | null;
  readonly stance: AutoMovieMotionFight.IStance;
}): readonly IAutoMovieStagingGroup[] {
  const arrives: IAutoMovieInstantReference = at("goes/guard");
  return [
    AutoMovieMotionStriking.guard({
      id: `${side}Fist`,
      location,
      from: at("begin"),
      goes: null,
      raises: [{ ...fistRaised(body, side, stance.fist), arrives }],
      arrives,
      lasts,
      sways: [],
      looks: [],
      stance: UNSTATED,
    }),
    AutoMovieMotionPosture.show({
      id: `${side}Hand`,
      location,
      from: at("begin"),
      bends: grip.shape({ body, side }, shape),
      arrives: stance.handArrives,
      lasts: null,
    }),
  ];
}
