import type {
  AutoMovieBodySide,
  IAutoMovieCoordinateReference,
  IAutoMovieDirections,
  IAutoMovieFrameOffset,
  IAutoMovieFrameReference,
  IAutoMovieInstantReference,
  IAutoMovieVector3,
} from "@automovie/interface";

import { ZERO } from "../../../internal/statement/ZERO";
import { bodyOf } from "../../../internal/statement/bodyOf";
import { bounded } from "../../../internal/statement/bounded";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { facing } from "../../../internal/statement/facing";
import { held } from "../../../internal/statement/held";
import { onPart } from "../../../internal/statement/onPart";
import { shifted } from "../../../internal/statement/shifted";
import { turnedBy } from "../../../internal/statement/turnedBy";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import type { IFingers as Fingers } from "../../../internal/whole-body/IFingers";
import { limbsOf } from "../../../internal/whole-body/limbsOf";
import { sized } from "../../../internal/whole-body/sized";
import { squareTo } from "../../../internal/whole-body/squareTo";
import type { IAutoMovieMotionBend } from "../../../primitives/act/IAutoMovieMotionBend";
import type { IAutoMovieMotionBody } from "../../../primitives/act/IAutoMovieMotionBody";
import type { IAutoMovieMotionJoin } from "../../../primitives/act/IAutoMovieMotionJoin";
import type { AutoMovieMotionClosing } from "../../../primitives/closing/AutoMovieMotionClosing";
import type { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import type { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import { outOf } from "../../../internal/whole-body/outOf";
import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { AHEAD } from "../../../internal/statement/AHEAD";
import { UP } from "../../../internal/statement/UP";

type IContact = AutoMovieMotionPassage.ICourse.IContact;

/**
 * How a hand holds a thing, for the acts that take a grip, a contact or a closing hand.
 *
 * The body has the sites of a person, or says which of its own take their place: `leftPalm` and `leftIndexPad` with their right partners,
 * and the joints of its digits, such as `leftIndexProximal`.
 */
export namespace AutoMovieMotionGrip {
  /** Whose hand. */
  export interface IHand {
    readonly body: IAutoMovieMotionBody;
    readonly side: AutoMovieBodySide;
  }

  /** A hand round a bar, a handle or a rail, whose length runs along the `+X` of its site. */
  export interface IBar extends IHand {
    /** The site of the bar, which lies in its middle line. */
    readonly on: IAutoMovieFrameReference;

    /** Metres from the middle line to the surface of the bar at that place, as the declaration of the thing states it. */
    readonly radius: number;

    /** Metres along the bar from the site to the hand. 0 when absent. */
    readonly x?: number;

    /**
     * Degrees about the normal of the site by which the hand is turned. At 0 the thumb of a left hand
     * and the little finger of a right one lie toward `-X`, and at 180 toward `+X`. 0 when absent.
     */
    readonly turn?: number;

    /**
     * How the hand may turn. `free`, it lies anywhere round the bar and nearly square to it, as on a
     * round bar that it hangs from. `firm`, it leads the thing in all directions and gives a little.
     * `free` when absent.
     */
    readonly hold?: "free" | "firm";
  }

  /** The hand round a bar as two frames that agree. `a` belongs to the thing and `b` to the hand. */
  export function bar(props: IBar): IAutoMovieMotionJoin {
    return { a: placeOf(props), b: facing(closedOn(props)), hold: HOLDS[props.hold ?? "free"] };
  }

  /** The hand round a bar as a contact of `AutoMovieMotionPassage.course`, which lets both sites face each other itself. */
  export function barTouch(props: IBar, span: Pick<IContact, "from" | "to" | "sets">): IContact {
    return { a: placeOf(props), b: closedOn(props), hold: HOLDS[props.hold ?? "free"], ...span };
  }

  /** The pads of the digits on something thin, or a palm on a face of it. */
  export interface IThin extends IHand {
    /** Frame of the thing in whose axes the rest is stated. */
    readonly on: IAutoMovieFrameReference;

    /** Where in that frame the thing is held. Its origin when absent. */
    readonly at?: IAutoMovieVector3;

    /** Direction out of the thing toward the palm. `+Y`, as at a site, when absent. */
    readonly out?: IAutoMovieVector3;

    /** Direction of the fingers, square to it. `+Z` when absent. */
    readonly fingers?: IAutoMovieVector3;

    /** From the palm to that place: `y` out of the palm, `z` toward the fingers. Between the pads when absent. */
    readonly before?: IAutoMovieFrameOffset.IShift;

    /** What the hand holds. All directions when absent. */
    readonly hold?: IAutoMovieDirections;
  }

  /** A hand on something thin as two frames that agree. `a` belongs to the hand and `b` to the thing. */
  export function thin({ body, side, on, out = UP, fingers = AHEAD, at = ORIGIN, before = pads({ body, side }), hold = {} }: IThin): IAutoMovieMotionJoin {
    return {
      a: shifted(onPart(body, `${side}Palm`), before), hold,
      // The palm looks against the normal of the place that it holds.
      b: { type: "offset", from: on, by: { position: at, rotation: squareTo(fingers, { x: -out.x, y: -out.y, z: -out.z }) } },
    };
  }

  /** From a palm to between the pads of digits that are bent as the shape `pinched` says. */
  export function pads({ body, side }: IHand): IAutoMovieFrameOffset.IShift {
    return sized.place({ body, from: `${side}Palm`, to: `${side}IndexPad` }, { y: 0.4, z: 0.72 });
  }

  /** Degrees of the three joints from the hand to the tip, and the spread of the first one. */
  export type IDigit = Fingers.IDigit;

  /** The digits by their names. */
  export type IFingers = Fingers;

  /** A shape that a hand often takes. */
  export type Shape = keyof typeof FINGERS;

  /** The digits of a hand bent so. One that is not named is left open. */
  export function bends({ body, side }: IHand, fingers: IFingers): readonly IAutoMovieMotionBend[] {
    return Object.entries(fingers).flatMap(([digit, [base, middle, end, spread]]) => {
      const [first, second] = digit === "Thumb" ? ["Metacarpal", "Proximal"] : ["Proximal", "Intermediate"];
      const bend = (joint: string, axis: string, value: number): IAutoMovieMotionBend => ({ coordinate: bodyOf.joint(body, `${side}${digit}${joint}`, axis), value, spread: 3 });
      return [
        bend(first!, "flexion", base), bend(second!, "flexion", middle), bend("Distal", "flexion", end),
        ...(spread === undefined ? [] : [bend(first!, "abduction", spread)]),
      ];
    });
  }

  /** The digits of a hand in one of the usual shapes, such as `fist`, `flat` or `pinched`. */
  export function shape(hand: IHand, name: Shape): readonly [IAutoMovieMotionBend, ...IAutoMovieMotionBend[]] {
    const [first, ...others] = bends(hand, FINGERS[name]);
    return [first!, ...others];
  }

  /** Which digits close on what. */
  export interface ICloses extends IHand {
    /** The body that is grasped. */
    readonly on: string;

    /**
     * The digits that close. All five when absent.
     *
     * @minItems 1
     */
    readonly digits?: readonly (typeof DIGITS)[number][];

    /** Shape of the hand before it closes and after it has let go. Wide enough for a bottle when absent. */
    readonly open?: Shape;

    /**
     * Seconds by which each digit has closed later than the first one, for a hand that closes digit
     * by digit. One that is not named closes with the first one.
     *
     * @minimum 0
     */
    readonly later?: Readonly<Partial<Record<(typeof DIGITS)[number], number>>>;

    /**
     * Metres by which skin and thing may press into each other, more where one of them is soft. Two
     * millimetres when absent, for a hard thing.
     *
     * @minimum 0
     */
    readonly depth?: number;

    /**
     * Metres from the surface at which a segment still counts as closed. A centimetre and a half
     * when absent.
     *
     * @exclusiveMinimum 0
     */
    readonly spread?: number;

    /**
     * Seconds before the end of the hold at which the digits begin to open. 0.15 when absent.
     *
     * @exclusiveMinimum 0
     */
    readonly begins?: number;

    /**
     * Seconds after the end of the hold for which digits and thing still stop each other. 0.05 when
     * absent.
     *
     * @minimum 0
     */
    readonly solid?: number;
  }

  /** Digits that close on a body until each segment touches it, and open again when the hold ends. */
  export function closes({ body, side, on, digits = DIGITS, open = "cupped", later = {}, depth = 0.002, spread = 0.015, begins = 0.15, solid = 0.05 }: ICloses): AutoMovieMotionClosing.IGrasp {
    const [first, ...others] = digits.flatMap((digit): readonly AutoMovieMotionClosing.IClose.IMember[] => {
      const bend = (joint: string): IAutoMovieCoordinateReference => bodyOf.joint(body, `${side}${digit}${joint}`, "flexion");
      const [base, middle] = digit === "Thumb" ? (["Metacarpal", "Proximal"] as const) : (["Proximal", "Intermediate"] as const);
      const member = (segment: string, by: AutoMovieMotionClosing.IClose.IMember["by"]): AutoMovieMotionClosing.IClose.IMember =>
        ({ solid: { body: bodyOf.id(body), part: bodyOf.part(body, `${side}${digit}${segment}`) }, by, later: later[digit] ?? 0, spread });
      return [member(middle, [bend(base), bend(middle)]), member("Distal", [bend("Distal")])];
    });
    const opens = shape({ body, side }, open);
    return { on: { bodies: [on] }, opens, members: [first!, ...others], depth, parts: { bends: opens, begins, solid } };
  }

  /** Where the surface of a hand is, where its fingers point and what its palm looks at. */
  export interface IPlace extends IHand {
    /** Link in whose axes the place is measured, or a frame with `+X` to the left, `+Y` up and `+Z` ahead. The chest when absent. */
    readonly from?: string | IAutoMovieFrameReference;

    /** Surface that is there. The palm when absent. */
    readonly surface?: "Palm" | "IndexTip" | "MiddleTip";

    /** To the own side of the hand, negative across the body. */
    readonly out: sized.ILength;
    readonly up: sized.ILength;
    readonly ahead: sized.ILength;

    /** Direction of the fingers, which is kept. `x` goes to the own side of the hand. */
    readonly fingers: IAutoMovieVector3;

    /** Direction that the palm looks in, as near as the fingers allow. */
    readonly palm: IAutoMovieVector3;
  }

  /** A target for a surface of a hand. It is stated for the hand that acts and mirrored for the other one. */
  export function placeFor({ body, side, from = "chest", surface = "Palm", out, up, ahead, fingers, palm }: IPlace): IAutoMovieFrameOffset {
    const sign: number = outOf(side);
    const sided = ({ x, y, z }: IAutoMovieVector3): IAutoMovieVector3 => ({ x: sign * x, y, z });
    const flat = squareTo(sided(fingers), sided(palm));
    // The tip of a digit points along its +Y, and its +Z looks away from the palm.
    const { x, y, z, w } = flat, half: number = Math.SQRT1_2;
    return shifted(
      typeof from === "string" ? onPart(body, from) : from, { x: sized.times(out, sign), y: up, z: ahead },
      surface === "Palm" ? flat : { x: half * (x + w), y: half * (y + z), z: half * (z - y), w: half * (w - x) },
    );
  }

  /** A number of lengths of the arm, for the places of a hand, so that they fit every body. */
  export function arm(body: IAutoMovieMotionBody, share: number): sized.ILength {
    return limbsOf(body).arm(share);
  }

  /** A hand that goes back to where it was. */
  export interface IHome extends IHand {
    /** The moment at which it was there. */
    readonly stood: IAutoMovieInstantReference;

    /** Seconds of the way. */
    readonly arrives: number;
  }

  /** The palm of a body that stands still goes back to where it hung at a moment. */
  export function home({ body, side, stood, arrives }: IHome): AutoMovieMotionReach.IThrough.IPlace {
    const palm = onPart(body, `${side}Palm`);
    return { end: palm, target: held(palm, stood), arrives, stance: UNSTATED };
  }
}

function placeOf({ on, x = 0, turn = 0 }: AutoMovieMotionGrip.IBar): IAutoMovieFrameReference {
  return shifted(on, { x }, turnedBy("y", turn));
}

/** The middle line of what the hand closes on, as seen from the palm. */
function closedOn({ body, side, radius }: AutoMovieMotionGrip.IBar): IAutoMovieFrameReference {
  return shifted(onPart(body, `${side}Palm`), { y: radius });
}

const DIGITS = ["Thumb", "Index", "Middle", "Ring", "Little"] as const;

const FREE: IAutoMovieDirections = { x: ZERO, y: ZERO, z: ZERO, turnX: { type: "open" }, turnY: bounded(20), turnZ: bounded(15) };
const HOLDS = { free: FREE, firm: { ...FREE, turnX: bounded(15), turnY: bounded(15) } } as const satisfies Record<string, IAutoMovieDirections>;
