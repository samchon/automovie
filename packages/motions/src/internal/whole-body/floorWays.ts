import type {
  AutoMovieBodySide,
  IAutoMovieDirections,
  IAutoMovieFrameReference,
  IAutoMovieInstantReference,
  IAutoMovieStagingNumber,
} from "@automovie/interface";

import type { AutoMovieMotionWhen } from "../../primitives/act/AutoMovieMotionWhen";
import type { IAutoMovieMotionPlacing } from "../../primitives/act/IAutoMovieMotionPlacing";
import type { AutoMovieMotionPassage } from "../../primitives/passage/AutoMovieMotionPassage";
import type { IShown } from "../expression/IShown";
import { PASSAGE } from "../statement/PASSAGE";
import { ZERO } from "../statement/ZERO";
import { at } from "../statement/at";
import { bodyOf } from "../statement/bodyOf";
import { bounded } from "../statement/bounded";
import { onPart } from "../statement/onPart";
import { shifted } from "../statement/shifted";
import { sum } from "../statement/sum";
import { FEET } from "./FEET";
import { HANGING } from "./HANGING";
import type { IArm } from "./IArm";
import { SIDES } from "./SIDES";
import { foothold } from "./foothold";
import { limbsBent } from "./limbsBent";
import { limbsOf } from "./limbsOf";
import { otherOf } from "./otherOf";
import { outOf } from "./outOf";
import { sideOfPart } from "./sideOfPart";
import { sized } from "./sized";
import { spreadsOf } from "./spreadsOf";
import { standsOn } from "./standsOn";
import { tilted } from "./tilted";

/**
 * Ways of a body from standing down to the ground, and postures on it.
 *
 * It faces ahead all the time. On the hands, the feet are behind them. On the seat and on the
 * back, the feet are ahead of the hips and the head is behind them. Where hands, feet and the seat
 * go are shares of a leg, all of them chosen. How high the hips and the chest then are follows from
 * what bears them and from joints that are straight or bent.
 */
export function floorWays(
  { body, stood, act, ground, lay, first, form }: floorWays.IWho,
) {
  const { reach, palms: palmWidth, back: toeStep, shank, seat: seatShift, elbow } = form;
  const second: AutoMovieBodySide = otherOf(first);
  const { leg, legs } = limbsOf(body);
  const { footing, footRaised } = standsOn({ body, stood });
  const spreads = spreadsOf(body);

  /** A part of the body at a place over the ground. An axis that is not stated is open. */
  const raised = (part: string, place: sized.IShift): IAutoMovieMotionPlacing => ({
    frame: onPart(body, part),
    in: ground,
    place,
    spread: spreads.chest,
  });

  /** The chest so far over the ground, wherever else it is. */
  const chestUp = (y: sized.ILength): IAutoMovieMotionPlacing => raised(
    "chest",
    { y },
  );

  /** A region of the skin that lies down on the ground where it then is, and stays there. */
  const lain = (part: string, span: ISpan): IContact => ({
    a: ground,
    b: onPart(body, part),
    hold: { ...tilted(50), ...kept(span) },
    ...span,
  });

  /** On the ground where it then is. */
  const kept = (
    { from }: ISpan,
  ): Pick<IAutoMovieDirections, "x" | "y" | "z"> => {
    const there = {
      type: "kept",
      at: lay ?? (typeof from !== "string" ? from : from === "begin" ? stood : act === undefined ? PASSAGE.at(from) : at(`${act}/${from}`)),
    } as const;
    return { x: there, y: ZERO, z: there };
  };

  /** A palm with its fingers ahead on the ground, or beside another level site. */
  const palm = (
    side: AutoMovieBodySide,
    { x = 0, z = 0 }: sized.IShift,
    span: ISpan,
    on: IAutoMovieFrameReference = ground,
  ): IContact =>
    ({
      a: shifted(on, { x: sized.times(x, outOf(side)), z }),
      b: onPart(body, `${side}Palm`),
      hold: PALM,
      ...span,
    });

  /** The ball of a foot on the ground with the heel up over it, so far ahead of where it stood at the begin. */
  const tucked = (
    side: AutoMovieBodySide,
    z: sized.ILength,
    span: ISpan,
  ): IContact => ({
    ...footing(`${side}ToePads`, { z }, span),
    hold: foothold.TUCKED,
  });

  /** A knee on the ground, or beside another level site, so far ahead of where the body stood. `null`, where the shank over its toes lets it come down. */
  const knee = (
    side: AutoMovieBodySide,
    z: sized.ILength | null,
    span: ISpan,
    on: IAutoMovieFrameReference = ground,
  ): IContact => z === null
    ? {
        a: ground,
        b: onPart(body, `${side}Knee`),
        hold: { ...tilted(40), ...kept(span) },
        ...span,
      }
    : {
        a: shifted(on, { x: leg(sum({ value: 0.1, factor: outOf(side) })), z }),
        b: onPart(body, `${side}Knee`),
        hold: tilted(40),
        ...span,
      };

  /** Both feet stand until the heels come up, and then one foot leaves after the other. */
  const lifts = (leaves: string, follows: string): readonly IContact[] => [
    ...SIDES.map((side) => footing(`${side}Heel`, {}, { from: "begin", to: "still", sets: null })),
    footing(`${first}ToePads`, {}, { from: "begin", to: leaves, sets: null }),
    footing(`${second}ToePads`, {}, { from: "begin", to: follows, sets: null }),
  ];

  /** The body of a front support: one line from the head to the heels over straight arms. */
  const front = (): floorWays.IPose => ({
    hips: null,
    arms: HANGING,
    hands: FREE,
    bends: limbsBent<IAutoMovieStagingNumber>({ hip: 0, knee: 0, elbow }),
  });

  /** The body on hands and knees, with the thighs square to the trunk over straight arms. */
  const allFours = (): floorWays.IPose => ({
    hips: null,
    arms: HANGING,
    hands: FREE,
    bends: limbsBent<IAutoMovieStagingNumber>({ hip: 90, elbow }),
  });

  /** Hips over the place where the seat comes down, as high as what bears them has them. */
  let seatedHips: sized.IOpenShift | undefined;
  const seat = (): sized.IOpenShift => {
    seatedHips ??= { ...legs({ z: seatShift }), y: null };
    return seatedHips;
  };

  /** The body on its seat, almost upright. */
  const sitting = (): floorWays.IPose => ({
    hips: seat(),
    leans: -13,
    arms: HANGING,
    hands: FREE,
  });

  /** The body on its back, with the arms beside it. */
  let supinePose: floorWays.IPose | undefined;
  const lying = (): floorWays.IPose => {
    supinePose ??= { hips: seat(), leans: -90, arms: HANGING };
    return supinePose;
  };

  /** The body on its front. */
  const flat = (): floorWays.IPose => ({
    hips: null,
    leans: 90,
    arms: HANGING,
    hands: FREE,
  });

  /** Both palms come to the ground ahead of the feet, over bent knees. */
  const FOLDS: floorWays.IPosition = {
    name: "folds",
    arrives: 0.8,
    hips: null,
    arms: HANGING,
    hands: FREE,
    bends: limbsBent({ knee: 100 }),
  };

  /** The first foot is back, and that leg is straight. */
  const PASSES: floorWays.IPose = {
    hips: null,
    arms: HANGING,
    bends: limbsBent({ knee: 0 }, [first]),
  };

  /**
   * Onto both palms, and then one foot after the other back, until the body is one line from the
   * head to the heels. The palms and the toe pads bear it.
   */
  const plank = (
    { folds, passes, pose = front(), back = leg(toeStep), lift = leg(
      0.085,
    ), palms, toes }: floorWays.IPlank = {},
  ): floorWays.IWay => {
    const stepping: floorWays.IPose = { ...PASSES, ...passes, hands: FREE };
    /** A foot half way back, unless its contact says how it comes. */
    const swung = (side: AutoMovieBodySide): Pick<floorWays.IPose, "feet"> => (lift === null
      ? {}
      : { feet: [footRaised(side, { y: lift, z: sized.times(back, 0.5) })] });
    return {
      positions: [
        { ...FOLDS, ...folds },
        {
          hips: null,
          arms: HANGING,
          hands: FREE,
          ...folds,
          ...swung(first),
          name: "steps",
          arrives: 0.3,
        },
        { ...stepping, name: "stepped", arrives: 0.3 },
        { ...stepping, ...swung(second), name: "follows", arrives: 0.3 },
        { ...pose, name: "plank", arrives: 0.3 },
      ],
      contacts: lifts("folds", "stepped"),
      on: (part, to) => {
        const side: AutoMovieBodySide = sideOfPart(part);
        if (part.endsWith("Palm")) {
          const span: ISpan = { from: "folds", to, sets: "still" };
          return palms?.(side, span) ?? palm(side, legs({ x: palmWidth, z: reach }), span);
        }
        const span: ISpan = {
          from: side === first ? "stepped" : "plank",
          to,
          sets: null,
        };
        return toes?.(side, span) ?? tucked(side, back, span);
      },
      balanced: [{ bodies: [bodyOf.id(body)], from: "begin", to: "folds" }],
    };
  };

  /** Down on both palms and then on both knees, with the hips over the knees. The palms, the knees and the toe pads bear the body. */
  const fours = (): floorWays.IWay => {
    const passes: floorWays.IPose = {
      hips: null,
      arms: HANGING,
      hands: FREE,
      bends: limbsBent({ elbow }),
    };
    const half = legs({ y: 0.055, z: sum({ value: shank, factor: 0.5 }) });
    return {
      positions: [
        FOLDS,
        { ...passes, name: "tips", arrives: 0.4 },
        {
          ...passes,
          name: "steps",
          arrives: 0.3,
          feet: [footRaised(first, half)],
        },
        { ...passes, name: "stepped", arrives: 0.3 },
        {
          ...passes,
          name: "follows",
          arrives: 0.3,
          feet: [footRaised(second, half)],
        },
        { ...allFours(), name: "fours", arrives: 0.3 },
      ],
      contacts: lifts("tips", "stepped"),
      on: (part, to) => {
        const side: AutoMovieBodySide = sideOfPart(part);
        const came: string = side === first ? "stepped" : "fours";
        if (part.endsWith("Palm"))
          return palm(side, legs({ x: 0.19, z: reach }), { from: "folds", to, sets: "still" });
        return part.endsWith("Knee")
          ? knee(side, null, { from: came, to, sets: null })
          : tucked(side, leg(shank), { from: came, to, sets: null });
      },
      balanced: [{ bodies: [bodyOf.id(body)], from: "begin", to: "folds" }],
    };
  };

  /** Into a crouch, back onto both palms behind the body, and down on the seat with bent knees. The seat, the heels and the toe pads bear it. */
  const seated = (): floorWays.IWay => ({
    positions: [
      { name: "crouches", arrives: 0.7, hips: { ...legs({ z: -0.215 }), y: null }, leans: 45, arms: [30, 5], bends: limbsBent({ knee: 120 }) },
      { name: "props", arrives: 0.4, hips: { ...legs({ z: -0.43 }), y: null }, leans: -40, arms: HANGING, hands: FREE, bends: limbsBent({ elbow }) },
      { ...sitting(), name: "seated", arrives: 0.4 },
    ],
    contacts: SIDES.flatMap((side) => [
      footing(`${side}Heel`, {}, { from: "begin", to: "still", sets: null }), palm(side, legs({ x: 0.24, z: sum(seatShift, -0.215) }), { from: "props", to: "seated", sets: "crouches" }),
    ]),
    on: (part, to) => part === "seat" ? lain(part, { from: "seated", to, sets: "props" })
      // The heels were up in the crouch.
      : part.endsWith("Heel") ? footing(part, {}, { from: "seated", to, sets: "crouches" }) : footing(part, {}, { from: "begin", to, sets: null }),
    balanced: [{ bodies: [bodyOf.id(body)], from: "begin", to: "still" }],
  });

  /** Down as `seated`, and then on the back, one region after the other. The seat, the three regions of the back, the heels and the toe pads bear the body. */
  const supine = (): floorWays.IWay => {
    const down: floorWays.IWay = seated();
    return {
      positions: [
        ...down.positions,
        { name: "rolls", arrives: 0.6, hips: seat(), leans: -45, arms: [30, 5] },
        { ...lying(), name: "supine", arrives: 0.6 },
      ],
      contacts: down.contacts,
      on: (part, to) =>
        part === "lowerBack"
          ? lain(part, { from: "rolls", to, sets: "seated" })
          : BACKS.includes(part)
            ? lain(part, { from: "supine", to, sets: "rolls" })
            : down.on(part, to),
      balanced: down.balanced,
    };
  };

  /** Down as `plank`, and then on the whole front. The abdomen, the sternum and the toe pads bear the body. */
  const prone = (): floorWays.IWay => {
    const down: floorWays.IWay = plank();
    return {
      positions: [...down.positions, { ...flat(), name: "prone", arrives: 0.9 }],
      contacts: [
        ...down.contacts,
        ...SIDES.map((side) => down.on(`${side}Palm`, "prone")),
      ],
      on: (part, to) =>
        FRONTS.includes(part)
          ? lain(part, { from: "prone", to, sets: "plank" })
          : down.on(part, to),
      balanced: down.balanced,
    };
  };

  /** Stand up from `seated` in declared beat order. */
  const seatedUp = (): floorWays.IUpWay => ({
    start: "seated",
    positions: [
      { name: "props", arrives: 0.4, hips: { ...legs({ z: -0.43 }), y: null }, leans: -40, arms: HANGING, hands: FREE, bends: limbsBent({ elbow }) },
      { name: "crouches", arrives: 0.4, hips: { ...legs({ z: -0.215 }), y: null }, leans: 45, arms: [30, 5], bends: limbsBent({ knee: 120 }) },
      { name: "stands", arrives: 0.7, hips: {}, arms: HANGING },
    ],
    contacts: [
      ...SIDES.flatMap((side) => [
        footing(`${side}Heel`, {}, { from: "stands", to: null, sets: "crouches" }),
        palm(side, legs({ x: 0.24, z: sum(seatShift, -0.215) }), { from: "seated", to: "props", sets: "begin" }),
      ]),
      lain("seat", { from: "begin", to: "seated", sets: null }),
      ...FEET.map((part) => part.endsWith("Heel")
        ? footing(part, {}, { from: "begin", to: "seated", sets: null })
        : footing(part, {}, { from: "begin", to: null, sets: null })),
    ],
    balanced: [{ bodies: [bodyOf.id(body)], from: "stands", to: null }],
  });

  /** Stand up from `supine` in declared beat order. */
  const supineUp = (): floorWays.IUpWay => {
    const upSeat: floorWays.IUpWay = seatedUp();
    return {
      start: "supine",
      positions: [
        { name: "rolls", arrives: 0.6, hips: seat(), leans: -45, arms: [30, 5] },
        { ...sitting(), name: "seated", arrives: 0.6 },
        ...upSeat.positions,
      ],
      contacts: [
        ...SIDES.flatMap((side) => [
          footing(`${side}Heel`, {}, { from: "stands", to: null, sets: "crouches" }),
          palm(side, legs({ x: 0.24, z: sum(seatShift, -0.215) }), { from: "seated", to: "props", sets: "rolls" }),
        ]),
        lain("seat", { from: "begin", to: "seated", sets: null }),
        lain("lowerBack", { from: "begin", to: "rolls", sets: null }),
        ...BACKS.map((part) => lain(part, { from: "begin", to: "supine", sets: null })),
        ...FEET.map((part) => part.endsWith("Heel")
          ? footing(part, {}, { from: "begin", to: "seated", sets: null })
          : footing(part, {}, { from: "begin", to: null, sets: null })),
      ],
      balanced: upSeat.balanced,
    };
  };

  /** Stand up from `plank` in declared beat order. */
  const plankUp = (): floorWays.IUpWay => {
    const back = leg(toeStep);
    const lift = leg(0.085);
    const stepping: floorWays.IPose = { ...PASSES, hands: FREE };
    const swung = (side: AutoMovieBodySide): Pick<floorWays.IPose, "feet"> => ({
      feet: [footRaised(side, { y: lift, z: sized.times(back, 0.5) })],
    });
    return {
      start: "plank",
      positions: [
        { ...stepping, ...swung(second), name: "follows", arrives: 0.3 },
        { ...stepping, name: "stepped", arrives: 0.3 },
        { hips: null, arms: HANGING, hands: FREE, ...swung(first), name: "steps", arrives: 0.3 },
        { ...FOLDS, arrives: 0.3 },
        { name: "stands", arrives: 0.8, hips: {}, arms: HANGING },
      ],
      contacts: [
        ...SIDES.map((side) => footing(`${side}Heel`, {}, { from: "stands", to: null, sets: "folds" })),
        footing(`${first}ToePads`, {}, { from: "folds", to: null, sets: null }),
        footing(`${second}ToePads`, {}, { from: "stepped", to: null, sets: null }),
        ...SIDES.map((side) => palm(side, legs({ x: palmWidth, z: reach }), { from: "begin", to: "folds", sets: null })),
        tucked(first, back, { from: "begin", to: "stepped", sets: null }),
        tucked(second, back, { from: "begin", to: "plank", sets: null }),
      ],
      balanced: [{ bodies: [bodyOf.id(body)], from: "folds", to: null }],
    };
  };

  /** Stand up from `prone` in declared beat order. */
  const proneUp = (): floorWays.IUpWay => {
    const back = leg(toeStep);
    const upPlank: floorWays.IUpWay = plankUp();
    return {
      start: "prone",
      positions: [{ ...front(), name: "plank", arrives: 0.9 }, ...upPlank.positions],
      contacts: [
        ...SIDES.map((side) => footing(`${side}Heel`, {}, { from: "stands", to: null, sets: "folds" })),
        footing(`${first}ToePads`, {}, { from: "folds", to: null, sets: null }),
        footing(`${second}ToePads`, {}, { from: "stepped", to: null, sets: null }),
        ...SIDES.map((side) => palm(side, legs({ x: palmWidth, z: reach }), { from: "prone", to: "folds", sets: "begin" })),
        ...FRONTS.map((part) => lain(part, { from: "begin", to: "prone", sets: null })),
        tucked(first, back, { from: "begin", to: "stepped", sets: null }),
        tucked(second, back, { from: "begin", to: "plank", sets: null }),
      ],
      balanced: upPlank.balanced,
    };
  };

  /** Stand up from `fours` in declared beat order. */
  const foursUp = (): floorWays.IUpWay => {
    const passes: floorWays.IPose = {
      hips: null,
      arms: HANGING,
      hands: FREE,
      bends: limbsBent({ elbow }),
    };
    const half = legs({ y: 0.055, z: sum({ value: shank, factor: 0.5 }) });
    return {
      start: "fours",
      positions: [
        { ...passes, name: "follows", arrives: 0.3, feet: [footRaised(second, half)] },
        { ...passes, name: "stepped", arrives: 0.3 },
        { ...passes, name: "steps", arrives: 0.3, feet: [footRaised(first, half)] },
        { ...passes, name: "tips", arrives: 0.3 },
        { ...FOLDS, arrives: 0.4 },
        { name: "stands", arrives: 0.8, hips: {}, arms: HANGING },
      ],
      contacts: [
        ...SIDES.map((side) => footing(`${side}Heel`, {}, { from: "stands", to: null, sets: "folds" })),
        footing(`${first}ToePads`, {}, { from: "tips", to: null, sets: null }),
        footing(`${second}ToePads`, {}, { from: "stepped", to: null, sets: null }),
        ...SIDES.map((side) => palm(side, legs({ x: 0.19, z: reach }), { from: "begin", to: "folds", sets: null })),
        knee(first, null, { from: "begin", to: "stepped", sets: null }),
        knee(second, null, { from: "begin", to: "fours", sets: null }),
        tucked(first, leg(shank), { from: "begin", to: "stepped", sets: null }),
        tucked(second, leg(shank), { from: "begin", to: "fours", sets: null }),
      ],
      balanced: [{ bodies: [bodyOf.id(body)], from: "folds", to: null }],
    };
  };

  return {
    plank,
    plankUp,
    front,
    fours,
    foursUp,
    allFours,
    seated,
    seatedUp,
    sitting,
    supine,
    supineUp,
    lying,
    prone,
    proneUp,
    flat,
    chestUp,
    raised,
    lain,
    palm,
    tucked,
    knee,
  };
}
export namespace floorWays {
  /** Placement relative to the standing feet. Signed distances use leg lengths, positive ahead. */
  export interface IForm {
    /** Forward reach of the palms on the front or on all fours. */
    readonly reach: IAutoMovieStagingNumber;

    /** Distance of each palm from the middle in front support. */
    readonly palms: IAutoMovieStagingNumber;

    /** Toe position in front support. */
    readonly back: IAutoMovieStagingNumber;

    /** Toe position on all fours. */
    readonly shank: IAutoMovieStagingNumber;

    /** Seated hip position. */
    readonly seat: IAutoMovieStagingNumber;

    /** Bend of a supporting elbow in degrees. */
    readonly elbow: IAutoMovieStagingNumber;
  }

  /** A form that suits a person who gets down without haste. Chosen, not measured. */
  export const FORM: Readonly<Record<keyof IForm, number>> = { reach: 0.54, palms: 0.24, back: -0.92, shank: -0.53, seat: -0.54, elbow: 5 };

  /** Who goes down, and where. */
  export interface IWho extends standsOn.IStanding {
    /** Where hands, feet and the seat go. {@link FORM} is one to spread. */
    readonly form: IForm;

    /** Path to the course whose beats have the names of the positions, where what is stated here also stands outside it. That course when absent. */
    readonly act?: string;

    /** The level ground under the body as it stands, with `+Y` up and `+Z` ahead of it. */
    readonly ground: IAutoMovieFrameReference;

    /** A moment at which the skin lay where it stays. It stays where it came down when absent. */
    readonly lay?: IAutoMovieInstantReference;

    /** The foot that steps first where one steps after the other. */
    readonly first: AutoMovieBodySide;
  }

  /** How the body is at a moment. Places are counted from where the same part was when it stood. */
  export interface IPosition<Duration extends AutoMovieMotionWhen = number> {
    readonly name: string;

    /** Seconds since the position before. */
    readonly arrives: Duration;

    /** What is added to the places of the hips and the chest, such as the way of a foot that they are over. Nothing when absent. */
    readonly over?: sized.IShift;

    /** What bears the body, by shares. The hips are over it and face ahead, and the trunk is upright unless `leans` or `chest` says another thing. */
    readonly bears?: standsOn.IBears;

    /** Where the hips are. An axis that is `null` is open, such as a height that follows from what bears the body. `null`, what bears it, the joints and the weight say it. */
    readonly hips: sized.IOpenShift | null;

    /** How far the chest is to the left and ahead. Over the hips when absent, and open where `leans` says how the trunk is. `null`, joints say it. */
    readonly chest?: Omit<sized.IOpenShift, "y"> | null;

    /** Degrees by which the trunk leans ahead from the upright, negative back. `null`, another act says it. */
    readonly leans?: number | null;

    /** Degrees of joints that are meant, by `joint.axis`. */
    readonly bends?: IShown<IAutoMovieStagingNumber>;

    /** Position at which hips, chest and feet set out. They pass on from where they were led last when absent. */
    readonly sets?: string;

    /** Feet and other parts that are led. */
    readonly feet?: readonly IAutoMovieMotionPlacing[];

    /** Arms that nothing else leads. */
    readonly arms: IArm;

    /** Hands that go to what they touch, and of which nothing more is said. */
    readonly hands?: Readonly<Partial<Record<AutoMovieBodySide, object>>>;
  }
  export type IPose = Omit<IPosition, "name" | "arrives">;

  /** A way down. */
  export interface IWay {
    /** The positions on the way. The last one has the name of the way. */
    readonly positions: readonly IPosition[];

    /** What touches on the way alone. */
    readonly contacts: readonly IContact[];

    /** What bears the body at the end of the way, until the position that is named. */
    readonly on: (part: string, to: string | null) => IContact;

    /** Where the weight is kept on the way. */
    readonly balanced: AutoMovieMotionPassage.ICourse["balanced"];
  }

  /** A declared way up from a floor posture to standing. */
  export interface IUpWay {
    /** Name of the opening beat on the floor. */
    readonly start: string;

    /** Positions in declared ascending order up to `stands`. */
    readonly positions: readonly IPosition[];

    /** Contacts across the way up. */
    readonly contacts: readonly IContact[];

    /** Where the weight is kept on the way up. */
    readonly balanced: AutoMovieMotionPassage.ICourse["balanced"];
  }

  /** What may differ of a way into a front support. */
  export interface IPlank {
    /** The body as the palms come down, where they do not come to the ground. */
    readonly folds?: Pick<IPosition, "hips" | "chest" | "leans" | "bends">;

    /** The body between the two steps. */
    readonly passes?: Pick<IPosition, "hips" | "chest" | "leans" | "bends">;

    /** The body at the end. */
    readonly pose?: IPose;

    /** How far the feet go back, negative, and how far the soles are up in the middle of a step. `null`, the contacts of the toes say how they come. */
    readonly back?: sized.ILength;
    readonly lift?: sized.ILength | null;

    /** Where the palms and the balls of the feet go. */
    readonly palms?: (side: AutoMovieBodySide, span: ISpan) => IContact;
    readonly toes?: (side: AutoMovieBodySide, span: ISpan) => IContact;
  }
}
type IContact = AutoMovieMotionPassage.ICourse.IContact;

type ISpan = Pick<IContact, "from" | "to" | "sets">;

const BACKS: readonly string[] = ["upperBack", "headBack"];
const FRONTS: readonly string[] = ["abdomen", "sternum"];

const FREE: NonNullable<floorWays.IPosition["hands"]> = { left: {}, right: {} };

/** The whole palm lies flat, and the forearm stands over it as it likes. */
const PALM: IAutoMovieDirections = {
  x: ZERO,
  y: ZERO,
  z: ZERO,
  turnX: bounded(12),
  turnY: bounded(35),
  turnZ: bounded(12),
};
