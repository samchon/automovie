import type {
  AutoMovieBodySide,
  IAutoMovieFrameMass,
  IAutoMovieFrameReference,
  IAutoMovieInstantReference,
  IAutoMovieStagingGroup,
  IAutoMovieStagingNumber,
} from "@automovie/interface";

import { expressionKeys } from "../../../internal/expression/expressionKeys";
import { standingAt } from "../../../internal/locomotion/standingAt";
import { GIVINGS } from "../../../internal/reaction/GIVINGS";
import type * as iGiving from "../../../internal/reaction/IGiving";
import { after } from "../../../internal/statement/after";
import { bodyOf } from "../../../internal/statement/bodyOf";
import { held } from "../../../internal/statement/held";
import { labelled } from "../../../internal/statement/labelled";
import { sharedFrame } from "../../../internal/statement/sharedFrame";
import { sharedMoment } from "../../../internal/statement/sharedMoment";
import { sharedNumber } from "../../../internal/statement/sharedNumber";
import { shifted } from "../../../internal/statement/shifted";
import { sum } from "../../../internal/statement/sum";
import { FOOT_PARTS } from "../../../internal/whole-body/FOOT_PARTS";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { beat } from "../../../internal/whole-body/beat";
import { beatsOf } from "../../../internal/whole-body/beatsOf";
import { floorWays } from "../../../internal/whole-body/floorWays";
import { limbsBent } from "../../../internal/whole-body/limbsBent";
import { limbsOf } from "../../../internal/whole-body/limbsOf";
import { sized } from "../../../internal/whole-body/sized";
import { spreadsOf } from "../../../internal/whole-body/spreadsOf";
import { standsOn } from "../../../internal/whole-body/standsOn";
import type { AutoMovieMotionWhen } from "../../../primitives/act/AutoMovieMotionWhen";
import type { IAutoMovieMotionPlacing } from "../../../primitives/act/IAutoMovieMotionPlacing";
import type { IAutoMovieMotionStart } from "../../../primitives/act/IAutoMovieMotionStart";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import type { IAutoMovieMotionBody } from "../../IAutoMovieMotionBody";
import { AutoMovieMotionSign } from "../expressive/AutoMovieMotionSign";

type IContact = AutoMovieMotionPassage.ICourse.IContact;

const { act, at } = labelled("Reaction");

/**
 * A person who stands answers a fright, a push, a pull or a blow: gives way over both feet,
 * catches the weight with steps, or falls.
 *
 * How far the body goes is declared, and no force is asked for. A head that is struck aside is the
 * sign `struckAside`, a hop away is `AutoMovieMotionJump`, and `AutoMovieMotionFloor.up` gets up.
 */
export namespace AutoMovieMotionReaction {
  /** A way over the ground, one long, to the left and ahead of the body as it stands. */
  export interface IWay<Quantity extends IAutoMovieStagingNumber = number> {
    readonly x: Quantity;
    readonly z: Quantity;
  }

  /** A way to give, as data in plain numbers or in those that an act may draw or read from a table. */
  export type IGiving<Quantity extends IAutoMovieStagingNumber = number> = iGiving.IGiving<Quantity>;

  /** One that has a name. */
  export type Name = keyof typeof GIVINGS;

  /** Who gives way, and to where. */
  export interface IGive extends IStands {
    /**
     * `flinch` from a fright, `pulled` by a hand, `duck` below something, `brace` for a hit, or
     * `rocked` by one that the feet bear, or a way of the author's own. One act has one value of
     * each of its quantities.
     */
    readonly how: Name | IGiving<IAutoMovieStagingNumber>;

    /** Where the trunk leans: away from what frightens, after what pulls, and toward what is braced for. */
    readonly way: IWay<IAutoMovieStagingNumber>;

    /** How strongly, as a share of the degrees, lengths and weights. */
    readonly share: IAutoMovieStagingNumber;

    /** Angular spread of the chest lean goal, in degrees. */
    readonly chestAngle: IAutoMovieStagingNumber;

    /** Side for any paired hand sign triggered by `how`. */
    readonly side: AutoMovieBodySide;

    /** Until it has given way, how long it stays, and until it stands again, each counted from the one before. Each replaces that of `how`, whose times are data of the way to give. */
    readonly rises?: AutoMovieMotionWhen;
    readonly holds?: AutoMovieMotionWhen;
    readonly recovers?: AutoMovieMotionWhen;
  }

  /**
   * Give way over feet that stay, and stand again.
   *
   * @returns The act with the moments `begin`, `given`, `leaves` and `end`.
   */
  export function give(props: IGive): IAutoMovieStagingGroup {
    const { location } = props;
    return act(props, (
      { body, how, way, share: strength, chestAngle, side, stood: origin = at("begin"), notices, rises, holds, recovers },
    ) => {
      const stood = sharedMoment("@Reaction/stood", origin);
      const share = sharedNumber("@Reaction/strength", strength);
      const { lean, goes, sinks = 0, bends = {}, hands, face = {}, times }: IGiving<IAutoMovieStagingNumber> = typeof how === "string" ? GIVINGS[how] : how;
      const who = { body, stood };
      const { trunkAt } = standsOn(who);
      // The hips, the lean and the tip follow one way, and `given` and `leaves` hold one pose.
      const aside = sharedNumber("@Reaction/way.x", way.x);
      const ahead = sharedNumber("@Reaction/way.z", way.z);
      const far = sharedNumber("@Reaction/goes", goes);
      const leans = sharedNumber("@Reaction/lean", lean);
      const there = sized.place(limbsOf(body).legSpan, {
        x: sum({ value: far, factor: [share, aside] }),
        y: sum({ value: sharedNumber("@Reaction/sinks", sinks), factor: [share, -1] }),
        z: sum({ value: far, factor: [share, ahead] }),
      });
      // A positive tip leans to the right (-X); `way.x` goes to the left (+X).
      const leant: IAutoMovieMotionPlacing = {
        ...trunkAt(sum({ value: leans, factor: [share, ahead] }), sum({ value: leans, factor: [share, aside, -1] })),
        spread: { ...spreadsOf(body).chest, angle: sharedNumber("@Reaction/chestAngle", chestAngle) },
      };
      const shown = Object.fromEntries(Object.entries<IAutoMovieStagingNumber>({ ...bends, ...face }).map((
        [key, value],
        index,
      ) => [key, sum({ value: sharedNumber(`@Reaction/shown${index}`, value), factor: share })]));
      const back: AutoMovieMotionWhen = recovers ?? times[2];
      return {
        moments: [...(["given", "leaves"] as const).map((name) => after(name, at(`way/goes/${name}`), 0)), after("end", at("way/goes/end"), 0)],
        way: [
          AutoMovieMotionPassage.course({
            id: "goes", location, from: at("begin"), contacts: stands(who, null), balanced: [{ bodies: [bodyOf.id(body)], from: "begin", to: null }],
            beats: [beat("still", notices), ...beatsOf(who, [
              { name: "given", arrives: rises ?? times[0], hips: there, chest: null, feet: [leant] },
              // Stop at the given pose and start the recovery only when the hold ends.
              { name: "leaves", sets: "given", arrives: holds ?? times[1], hips: there, chest: null, feet: [leant] },
              { name: "stands", sets: "leaves", arrives: back, hips: {}, chest: null, feet: [{ ...trunkAt(0), spread: leant.spread }] },
            ])],
          }),
          ...(Object.keys(shown).length === 0 ? [] : [AutoMovieMotionPosture.play({
            id: "leans", location, from: at("goes/still"), body: bodyOf.id(body), pace: { type: "keyed" },
            keys: expressionKeys(body, shown, at("goes/given"), at("goes/leaves"), at("goes/stands")),
          })]),
          ...(hands === undefined ? [] : [AutoMovieMotionSign.give({
            id: "hands", location, from: at("goes/still"), body, side, sign: hands, face: null, stood,
            times: { arrives: at("goes/given"), passes: 0, cycle: 0, keep: 1, overlap: 0, lasts: at("goes/leaves"), back: at("goes/stands") },
          })]),
        ],
      };
    });
  }

  /** One step after the weight. */
  export interface IStep {
    readonly side: AutoMovieBodySide;

    /** Legs along the way from where that foot stood at first. */
    readonly goes: IAutoMovieStagingNumber;

    /**
     * Moment that releases the sole it lands on, such as `caught1`. Its own catch, where the foot
     * leaves again at once and bears nothing. With null it stays.
     */
    readonly until: string | null;
  }

  /** Who is pushed off balance, and which steps catch the weight. */
  export interface IStagger extends IStands {
    /** Where the push drives the body. */
    readonly way: IWay<IAutoMovieStagingNumber>;

    /**
     * The steps in order.
     *
     * @minItems 1
     */
    readonly steps: readonly [IStep, ...IStep[]];

    /** Moment when each foot leaves its opening support: `tipped` for the first step, then the catch before its own. With null it stays. */
    readonly opening: Readonly<Record<AutoMovieBodySide, string | null>>;

    /** When the first foot leaves, half a step, and until the body stands quietly, each counted from the beat before. */
    readonly tips: AutoMovieMotionWhen;
    readonly swings: AutoMovieMotionWhen;
    readonly settles: AutoMovieMotionWhen;

    /** Share of the first step by which the centre of mass tips before the foot leaves. */
    readonly tipShare: IAutoMovieStagingNumber;

    /** Legs by which a swinging foot is lifted above the ground. */
    readonly lift: IAutoMovieStagingNumber;
  }

  /**
   * Tip over the feet, step after the weight until it is caught, and stand there, with a stated end
   * for each support.
   *
   * @returns The act with the moments `begin`, `still`, `tipped`, `lifts0` and `caught0` and so on
   *   for each step, `stands` and `end`.
   */
  export function stagger(
    { body, way, steps, opening, tips, swings, settles, tipShare, lift, stood, notices, ...start }: IStagger,
  ): IAutoMovieStagingGroup {
    const who = { body, stood: standingAt(start.from, stood) };
    const { legSpan } = limbsOf(body);
    const { footing, footRaised, massOver, trunkAt } = standsOn(who);
    const aside = sharedNumber("@Passage/way.x", way.x);
    const ahead = sharedNumber("@Passage/way.z", way.z);
    const height = sharedNumber("@Passage/lift", lift);
    // Both axes of the first tip read one share, so the mass stays on the way of the push.
    const tipped = sharedNumber("@Passage/tipShare", tipShare);
    /** So many legs along the way, and up when stated. */
    const along = (far: IAutoMovieStagingNumber, y?: IAutoMovieStagingNumber): sized.IShift => sized.place(legSpan, {
      x: sized.times(aside, far),
      z: sized.times(ahead, far),
      ...(y === undefined ? {} : { y }),
    });
    const weight: IAutoMovieFrameMass = {
      type: "mass",
      bodies: [bodyOf.id(body)],
    };
    const supports: Record<AutoMovieBodySide, IContact[]> = { left: [], right: [] };
    for (const side of SIDES)
      for (const part of FOOT_PARTS)
        supports[side].push(footing(`${side}${part}`, {}, { from: "begin", to: opening[side], sets: null }));
    // A swing passes midway between the last place of that foot and the next one.
    let places: Readonly<Record<AutoMovieBodySide, IAutoMovieStagingNumber>> = { left: 0, right: 0 };
    const strides = steps.map(({ side, goes, until }, index) => {
      const landing = `caught${index}`;
      const step = sharedNumber(`@Passage/catch${index}`, goes);
      const before = places[side];
      places = { ...places, [side]: step };
      const again = until === landing;
      if (!again) supports[side].push(footing(`${side}Sole`, along(step), { from: landing, to: until, sets: null }));
      return { side, step, before, again, departure: index === 0 ? "tipped" : `caught${index - 1}`, landing };
    });
    const open = { x: null, y: null, z: null } as const;
    return AutoMovieMotionPassage.course({
      ...start,
      beats: [beat("still", notices), ...beatsOf(who, [
        { name: "tipped", arrives: tips, hips: open, chest: null, feet: [{ frame: weight, in: shifted(held(weight, who.stood), along(sum({ value: strides[0]!.step, factor: tipped }))), place: { x: 0, z: 0 }, spread: spreadsOf(body).hips }] },
        ...strides.flatMap(({ side, step: goes, before, again, departure, landing }, index) => [
          { name: `lifts${index}`, arrives: swings, sets: departure, hips: null, chest: null, feet: [footRaised(side, along(sum({ value: before, factor: 0.5 }, { value: goes, factor: 0.5 }), height))] },
          { name: landing, arrives: swings, hips: open, chest: null, feet: [
            massOver({ leftSole: 0.5, rightSole: 0.5 }),
            // A foot that leaves again at once only passes the ground, so it gets a place and no contact.
            ...(again ? [footRaised(side, along(goes, 0))] : []),
          ] },
        ]),
        { name: "stands", arrives: settles, hips: open, chest: null, feet: [massOver({ leftSole: 0.5, rightSole: 0.5 }), trunkAt(0)] },
      ])],
      contacts: [...supports.left, ...supports.right],
      balanced: [{ bodies: [bodyOf.id(body)], from: "begin", to: "still" }, { bodies: [bodyOf.id(body)], from: "stands", to: null }],
    });
  }

  /** Authored beat durations and leans of a fall onto the back. */
  export interface IBackFall {
    readonly onto: "back";
    readonly seated: AutoMovieMotionWhen;
    readonly rolls: AutoMovieMotionWhen;
    readonly supine: AutoMovieMotionWhen;
    readonly rollLean: IAutoMovieStagingNumber;

    /** Leg lengths from the standing feet to the hips on the ground, negative behind them. */
    readonly seat: IAutoMovieStagingNumber;
  }

  /** Authored beat durations, leans, bends, and knee/palm places of a fall onto the front. */
  export interface IFrontFall {
    readonly onto: "front";
    readonly kneels: AutoMovieMotionWhen;
    readonly braced: AutoMovieMotionWhen;
    readonly prone: AutoMovieMotionWhen;
    readonly kneelLean: IAutoMovieStagingNumber;
    readonly kneelHip: IAutoMovieStagingNumber;
    readonly braceLean: IAutoMovieStagingNumber;
    readonly braceElbow: IAutoMovieStagingNumber;
    readonly kneeAhead: IAutoMovieStagingNumber;
    readonly palmOut: IAutoMovieStagingNumber;
    readonly palmAhead: IAutoMovieStagingNumber;
  }

  /** Who falls. */
  export type IFall = IStands & (IBackFall | IFrontFall) & {
    /** The level ground below the body, with `+Y` up and `+Z` ahead of it. */
    readonly ground: IAutoMovieFrameReference;
  };

  /**
   * Fall and stay on the ground.
   *
   * @returns The act with the moments `begin`, `still`, `seated`, `rolls` and `supine`, or `kneels`,
   *   `braced` and `prone`, and `end`.
   */
  export function fall(props: IFall): IAutoMovieStagingGroup {
    const { body, ground, stood, notices, id, location, from, until } = props;
    const start: IAutoMovieMotionStart = {
      id,
      ...(location === undefined ? {} : { location }),
      from,
      ...(until === undefined ? {} : { until }),
    };
    const who = { body, stood: standingAt(start.from, stood) };
    const { legSpan } = limbsOf(body);
    const { footing } = standsOn(who);
    // A fall takes no steps, so no first foot and no other place of the form enters it.
    const ways = floorWays({
      ...who,
      ground: sharedFrame("@Passage/ground", ground),
      first: "right",
      form: props.onto === "back" ? { ...floorWays.FORM, seat: sharedNumber("@Passage/seat", props.seat) } : floorWays.FORM,
    });
    let falls: Pick<floorWays.IWay, "contacts"> & { readonly positions: readonly beatsOf.IPosition[] };
    if (props.onto === "back") {
      const supine = ways.lying();
      falls = {
        positions: [
          { ...ways.sitting(), name: "seated", arrives: props.seated },
          { name: "rolls", arrives: props.rolls, hips: supine.hips, leans: props.rollLean },
          { ...supine, name: "supine", arrives: props.supine },
        ],
        contacts: [
          ...stands(who, null), ways.lain("seat", { from: "seated", to: null, sets: "still" }), ways.lain("lowerBack", { from: "rolls", to: null, sets: "seated" }),
          ...["upperBack", "headBack"].map((part) => ways.lain(part, { from: "supine", to: null, sets: "rolls" })),
        ],
      };
    } else {
      const knee = sized.of(legSpan, sharedNumber("@Passage/kneeAhead", props.kneeAhead));
      const palm = sized.place(legSpan, {
        x: sharedNumber("@Passage/palmOut", props.palmOut),
        z: sharedNumber("@Passage/palmAhead", props.palmAhead),
      });
      falls = {
        positions: [
          { name: "kneels", arrives: props.kneels, hips: null, leans: props.kneelLean, bends: limbsBent({ hip: sharedNumber("@Passage/kneelHip", props.kneelHip) }) },
          { name: "braced", arrives: props.braced, hips: null, leans: props.braceLean, bends: limbsBent({ elbow: sharedNumber("@Passage/braceElbow", props.braceElbow) }) },
          { ...ways.flat(), name: "prone", arrives: props.prone },
        ],
        contacts: [
          ...SIDES.flatMap((side) => [
            footing(`${side}Heel`, {}, { from: "begin", to: "still", sets: null }), ways.tucked(side, 0, { from: "begin", to: null, sets: null }), ways.knee(side, knee, { from: "kneels", to: "braced", sets: "still" }),
            ways.palm(side, palm, { from: "braced", to: null, sets: "kneels" }),
          ]),
          ...["abdomen", "sternum"].map((part) => ways.lain(part, { from: "prone", to: null, sets: "braced" })),
        ],
      };
    }
    return AutoMovieMotionPassage.course({
      ...start,
      beats: [beat("still", notices), ...beatsOf(who, falls.positions)],
      contacts: falls.contacts,
      balanced: [{ bodies: [bodyOf.id(body)], from: "begin", to: "still" }],
    });
  }

  interface IStands extends IAutoMovieMotionStart {
    readonly body: IAutoMovieMotionBody;

    /** When it stood where its places are counted from. The begin when absent. */
    readonly stood?: IAutoMovieInstantReference;

    /** When the body answers, counted from the begin. */
    readonly notices: AutoMovieMotionWhen;
  }
}

/** Both feet where they stood, until a beat or to the end. */
function stands(
  who: standsOn.IStanding,
  to: string | null,
): readonly IContact[] {
  const { footing } = standsOn(who);
  return SIDES.flatMap((side) =>
    FOOT_PARTS.map((part) =>
      footing(`${side}${part}`, {}, { from: "begin", to, sets: null }),
    ),
  );
}
