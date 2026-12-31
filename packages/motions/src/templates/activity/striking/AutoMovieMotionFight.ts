import type {
  AutoMovieBodySide,
  IAutoMovieFrameReference,
  IAutoMovieInstantReference,
  IAutoMovieNumberSum,
  IAutoMovieStagingGroup,
  IAutoMovieStagingNumber,
} from "@automovie/interface";

import * as blows from "../../../internal/fight/BLOWS";
import type * as iBlow from "../../../internal/fight/IBlow";
import { fightCourse } from "../../../internal/fight/fightCourse";
import { fistRaised } from "../../../internal/fight/fistRaised";
import { strikingEnd } from "../../../internal/fight/strikingEnd";
import { grip } from "../../../internal/handling/grip";
import { OPEN_PLACE } from "../../../internal/statement/OPEN_PLACE";
import type { StatementDraft } from "../../../internal/statement/StatementDraft";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { ZERO } from "../../../internal/statement/ZERO";
import { after } from "../../../internal/statement/after";
import { bodyOf } from "../../../internal/statement/bodyOf";
import { comes } from "../../../internal/statement/comes";
import { comesLast } from "../../../internal/statement/comesLast";
import { labelled } from "../../../internal/statement/labelled";
import { leaning } from "../../../internal/statement/leaning";
import { sharedFrame } from "../../../internal/statement/sharedFrame";
import { sharedMoment } from "../../../internal/statement/sharedMoment";
import { sharedNumber } from "../../../internal/statement/sharedNumber";
import { sum } from "../../../internal/statement/sum";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { levelAt } from "../../../internal/whole-body/levelAt";
import { limbsOf } from "../../../internal/whole-body/limbsOf";
import { otherOf } from "../../../internal/whole-body/otherOf";
import { outOf } from "../../../internal/whole-body/outOf";
import type { sized } from "../../../internal/whole-body/sized";
import type { AutoMovieMotionWhen } from "../../../primitives/act/AutoMovieMotionWhen";
import type { IAutoMovieMotionImpact } from "../../../primitives/act/IAutoMovieMotionImpact";
import type { IAutoMovieMotionStart } from "../../../primitives/act/IAutoMovieMotionStart";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import { AutoMovieMotionFrame } from "../../AutoMovieMotionFrame";
import type { IAutoMovieMotionBody } from "../../IAutoMovieMotionBody";
import { AutoMovieMotionStriking } from "./AutoMovieMotionStriking";

const { act, at } = labelled("Fight");
const striking = labelled("Fight", "FightWay");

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
  export const BLOWS = blows.BLOWS;

  /** The named blows. */
  export type Kind = keyof typeof blows.BLOWS;

  /** Authored geometry and timings of one blow, in plain numbers or in those that an act may draw or read from a table. */
  export type IBlow<Quantity extends IAutoMovieStagingNumber = number> = iBlow.IBlow<Quantity>;

  /** Authored stance timings, offsets, and fist placement. */
  export interface IStance<Quantity extends IAutoMovieStagingNumber = number> extends fightCourse.IStance<Quantity> {
    /** Seconds in which each hand closes into its shape. */
    readonly handArrives: AutoMovieMotionWhen;

    /** Duration of the return to guard and arm-share offsets from the jaw. The first raise follows the stance. */
    readonly fist: {
      readonly arrives: AutoMovieMotionWhen;
      readonly out: Quantity;
      readonly ahead: Quantity;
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

    /** Authored stance timings, offsets, and fist placement. One act has one value of each offset. */
    readonly stance: IStance<IAutoMovieStagingNumber>;
  }

  /**
   * Step into a fighting stance with both fists before the jaw, and keep it until the act is called
   * off.
   *
   * @returns The act with the moments `begin`, `arrival` and `end`. The last two coincide at the guard beat.
   */
  export function guard(props: IGuard): IAutoMovieStagingGroup {
    const { location } = props;
    return act(
      props,
      ({ body, lead, stood = at("begin"), ground, stance: authored }) => {
        const stance = taken(authored);
        return {
          moments: [
            after("arrival", at("way/goes/guard"), 0),
            after("end", at("arrival"), 0),
          ],
          way: [
            AutoMovieMotionPassage.course({
              ...fightCourse({
                body, lead, stance,
                stood: sharedMoment("@Fight/stood", stood),
                ground: sharedFrame("@Fight/ground", ground),
              }),
              id: "goes",
              location,
              from: at("begin"),
            }),
            ...SIDES.flatMap((side) => fist({ location, body, side, shape: "fist", lasts: null, stance })),
          ],
        };
      },
    );
  }

  /** Authored strike timing and spread parameters. */
  export interface ITiming<Quantity extends IAutoMovieStagingNumber = number> {
    readonly winds: AutoMovieMotionWhen;
    readonly finish: AutoMovieMotionWhen;
    readonly settles: AutoMovieMotionWhen;
    readonly elbowSpread: Quantity;

    /** Legs by which the hips are down through a change of the feet and where a blow lands that is no kick. */
    readonly lowers: Quantity;
    readonly hopTimes: { readonly hops: AutoMovieMotionWhen; readonly swapped: AutoMovieMotionWhen };
    readonly kickTimes: { readonly bears: AutoMovieMotionWhen; readonly draws: AutoMovieMotionWhen; readonly lands: AutoMovieMotionWhen; readonly stands: AutoMovieMotionWhen; readonly drawLift: Quantity };
  }

  /** A blow. */
  export interface IStrike extends IGuard {
    /** Authored blow definition. One act has one value of each quantity. */
    readonly blow: IBlow<IAutoMovieStagingNumber>;

    /** Authored strike timing and spread parameters. */
    readonly timing: ITiming<IAutoMovieStagingNumber>;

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
    const cut = props.until === undefined ? {} : {
      until: sharedMoment("@Fight/cut", props.until),
    };
    return striking.act({ ...props, ...cut }, (
      { body, blow, timing, lead, against, speed, stood: origin, ground: surface, stance: authored },
    ) => {
      const stance = taken(authored);
      const stood: IAutoMovieInstantReference = origin === undefined
        ? at("begin")
        : sharedMoment("@Fight/stood", origin);
      const ground: IAutoMovieFrameReference = sharedFrame("@Fight/ground", surface);
      const { own, end: name, ends, back, along, drives, chest, elbow, shape, kicks, switches, faces, push, sinks }: IBlow<IAutoMovieStagingNumber> = blow;
      const { legs } = limbsOf(body);
      const side: AutoMovieBodySide = own === "lead" ? lead : otherOf(lead);
      // The table is that of a left foot ahead. A right one ahead turns every length and every degree to the left into one to the right.
      const sided = (value: IAutoMovieStagingNumber): IAutoMovieNumberSum<IAutoMovieStagingNumber> => sum({ value, factor: outOf(lead) });
      const mirrored = (
        { x, y, z }: iBlow.IBlow.IPlace<IAutoMovieStagingNumber>,
      ): sized.IPlace<sized.INumber> => ({ x: sided(x), y, z });
      /** A heading of the hips. It ends the turn of one beat and starts that of the next, so all of them read one value. */
      const heading = (id: string, degrees: IAutoMovieStagingNumber): sized.INumber => sided(sharedNumber(`@Fight/${id}`, degrees));
      const end: IAutoMovieFrameReference = strikingEnd(body, side, name);
      // The turning point is counted from the place that a blow at nobody meets, so both read one place.
      const target: IAutoMovieFrameReference = against === null
        ? AutoMovieMotionFrame.beside(AutoMovieMotionFrame.held(AutoMovieMotionFrame.on(body), stood), legs(mirrored({
            x: sharedNumber("@Fight/ends.x", ends.x),
            y: sharedNumber("@Fight/ends.y", ends.y),
            z: sharedNumber("@Fight/ends.z", ends.z),
          })))
        : levelAt(typeof against.on === "object" ? against.on : AutoMovieMotionFrame.on(against.body, against.on), { body, stood });
      const from: IAutoMovieInstantReference = at(kicks === null ? "goes/guard" : "goes/bears");
      // The blow releases its own hand. Reach keeps the arrival goal even when both beats coincide.
      const handStays = at("blow/begin");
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
                kicks: kicks === null ? null : { foot: side, bears: heading("kicks.bears", kicks.bears), draws: heading("kicks.draws", kicks.draws) }, switches, winds: timing.winds, drives, settles: timing.settles,
                hopTimes: timing.hopTimes, kickTimes: timing.kickTimes,
                faces: [heading("faces.winds", faces[0]), heading("faces.drives", faces[1])], push,
                sinks: sharedNumber("@Fight/sinks", sinks), lowers: sharedNumber("@Fight/lowers", timing.lowers),
              },
            }),
            ...cut, id: "goes", location, from: at("begin"),
          }),
          against === null
            ? AutoMovieMotionReach.through({
              ...cut, id: "blow", location, from, targets: [
                { end, target: AutoMovieMotionFrame.beside(target, legs(mirrored(back))), arrives: at("goes/winds"), stance: UNSTATED }, { end, target, arrives: at("goes/drives"), stance: UNSTATED },
                ...fists.map((place) => ({ ...place, arrives: at("fistBack") })),
              ],
            })
            : AutoMovieMotionStriking.blow({
              ...cut, id: "blow", location, from, end, target, speed: speed === null ? null : { ...speed, along, ...(lead === "left" ? {} : { reflect: "x" }) }, windup: { type: "place", turn: legs(mirrored(back)) },
              between: { a: { bodies: [bodyOf.id(body)] }, b: { bodies: [bodyOf.id(against.body)] } }, law: { type: "solid" }, preparation: at("goes/winds"), delivery: at("goes/drives"), finish: timing.finish,
              grips: [], holds: null, goes: null, raises: [], returns: fists, bearings: [], balanced: [], root: null, named: [], free: [],
            }),
        ],
        way: [
          ...SIDES.flatMap((hand) => fist({ location, body, side: hand, shape, lasts: chest !== undefined && hand === side ? handStays : null, stance })),
          ...(chest === undefined ? [] : chest.map((
            turned,
            index,
          ): StatementDraft => AutoMovieMotionReach.bring({
            id: index === 0 ? "chestWinds" : "chestComes", location, from: index === 0 ? from : at("turn"), arrives: at(index === 0 ? "turn" : "contact"), stance: UNSTATED,
            end: AutoMovieMotionFrame.on(body, "chest"), hold: { ...OPEN_PLACE, turnY: ZERO },
            target: AutoMovieMotionFrame.beside(AutoMovieMotionFrame.held(AutoMovieMotionFrame.on(body), stood), undefined, leaning({ yaw: sided(turned) })),
          }))),
          ...(elbow === undefined ? [] : [AutoMovieMotionPosture.show({
            id: "elbowBends", location, from: at("turn"), arrives: at("contact"), lasts: 0,
            bends: [{ coordinate: bodyOf.joint(body, `${side}LowerArm`, "flexion"), value: elbow, spread: timing.elbowSpread }],
          })]),
        ],
      };
    });
  }
}

/** The stance with one name for each offset that several beats or both hands read. */
function taken(
  { fist, ...stance }: AutoMovieMotionFight.IStance<IAutoMovieStagingNumber>,
): AutoMovieMotionFight.IStance<IAutoMovieStagingNumber> {
  return {
    ...stance,
    length: sharedNumber("@Fight/length", stance.length),
    hipsDrop: sharedNumber("@Fight/hipsDrop", stance.hipsDrop),
    fist: {
      ...fist,
      out: sharedNumber("@Fight/fist.out", fist.out),
      ahead: sharedNumber("@Fight/fist.ahead", fist.ahead),
    },
  };
}

/** A hand before the jaw from the moment of the stance on, in its shape. */
function fist({ location, body, side, shape, lasts, stance }: Pick<IAutoMovieMotionStart, "location"> & Pick<iBlow.IBlow, "shape"> & {
  readonly body: IAutoMovieMotionBody;
  readonly side: AutoMovieBodySide;
  readonly lasts: AutoMovieMotionWhen | null;
  readonly stance: AutoMovieMotionFight.IStance<IAutoMovieStagingNumber>;
}): readonly IAutoMovieStagingGroup[] {
  const arrives: IAutoMovieInstantReference = at("goes/guard");
  return [
    AutoMovieMotionStriking.guard({
      id: `${side}Fist`,
      location,
      from: at("begin"),
      goes: null,
      raises: [{ ...fistRaised(body, side, stance.fist), arrives: "guard" }],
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
