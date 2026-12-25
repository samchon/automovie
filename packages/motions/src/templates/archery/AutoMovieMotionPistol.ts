import type { AutoMovieBodySide, IAutoMovieDirections, IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMovieStagingGroup, IAutoMovieStagingNumber, IAutoMovieVector3 } from "@automovie/interface";

import { triggerDrawn } from "../../internal/shooting/triggerDrawn";
import { AHEAD } from "../../internal/statement/AHEAD";
import type { StatementDraft } from "../../internal/statement/StatementDraft";
import { UNSTATED } from "../../internal/statement/UNSTATED";
import { UP } from "../../internal/statement/UP";
import { act } from "../../internal/statement/act";
import { after } from "../../internal/statement/after";
import { at } from "../../internal/statement/at";
import { bounded } from "../../internal/statement/bounded";
import { held } from "../../internal/statement/held";
import { onPart } from "../../internal/statement/onPart";
import { shifted } from "../../internal/statement/shifted";
import { turnedBy } from "../../internal/statement/turnedBy";
import { FINGERS } from "../../internal/whole-body/FINGERS";
import type { IFingers } from "../../internal/whole-body/IFingers";
import { limbsOf } from "../../internal/whole-body/limbsOf";
import { otherOf } from "../../internal/whole-body/otherOf";
import { outOf } from "../../internal/whole-body/outOf";
import type { sized } from "../../internal/whole-body/sized";
import type { AutoMovieMotionWhen } from "../../primitives/act/AutoMovieMotionWhen";
import type { IAutoMovieMotionJoin } from "../../primitives/act/IAutoMovieMotionJoin";
import type { IAutoMovieMotionStart } from "../../primitives/act/IAutoMovieMotionStart";
import { AutoMovieMotionClosing } from "../../primitives/closing/AutoMovieMotionClosing";
import { AutoMovieMotionContact } from "../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionPosture } from "../../primitives/pose/AutoMovieMotionPosture";
import { AutoMovieMotionReach } from "../../primitives/target/AutoMovieMotionReach";
import type { IAutoMovieMotionBody } from "../IAutoMovieMotionBody";
import { AutoMovieMotionGrip } from "../interaction/handling/AutoMovieMotionGrip";
import { AutoMovieMotionAttention } from "../interaction/social/AutoMovieMotionAttention";
import { AutoMovieMotionShooting } from "./AutoMovieMotionShooting";

/**
 * A pistol in both hands of a person who stands: aimed, carried ready and fired.
 *
 * The hand that shoots, which also says the eye that looks over the sights, the grip geometry,
 * trigger travel, lock time, kick, mark and seconds are parameters. The other hand does the mirror
 * image. To draw it and to put it back are acts of `AutoMovieMotionHandling`, and any other weapon
 * is `AutoMovieMotionShooting`.
 *
 * The pistol is a body with the sites `grip`, whose `+X` runs up the grip and whose `+Y` looks back,
 * `sight`, whose `+Z` runs along the barrel, and `trigger#contact`, and with the joint `trigger`.
 */
export namespace AutoMovieMotionPistol {
  /** Geometry of one hand on the grip of a pistol. */
  export interface IHandGrip {
    /** Metres from the middle line of the grip to the surface that this hand closes on. */
    readonly radius: number;

    /** Degrees about the length of the grip by which the hand approaches it. */
    readonly round: number;

    /** Metres along the grip from its site to the hand. 0 when absent. */
    readonly x?: number;
  }

  /** Whose hand is on which pistol. */
  export interface IGrip extends IHandGrip {
    readonly body: IAutoMovieMotionBody;

    /** Id of the pistol. */
    readonly gun: string;

    /** The hand that shoots. The right one when absent. */
    readonly side?: AutoMovieBodySide;

    /** The hand that is meant. That which shoots when absent. */
    readonly hand?: AutoMovieBodySide;
  }

  /** The hand that shoots round the grip from behind and its own side, and the other one over its fingers. `a` belongs to the pistol. */
  export function grip({ body, gun, radius, round, x, side = "right", hand = side }: IGrip): IAutoMovieMotionJoin {
    // Both hands have the thumb at the top. What is one side of the grip for the right hand is the other one for the left.
    return AutoMovieMotionGrip.bar({
      body, side: hand, on: shifted(onPart(gun, "grip"), undefined, turnedBy("x", hand === "right" ? round : -round)),
      turn: hand === "left" ? 180 : 0, radius, ...(x === undefined ? {} : { x }), ...(hand === side ? { hold: "firm" } : {}),
    });
  }

  /** What every act with a pistol takes. */
  export interface IHeld extends IAutoMovieMotionStart {
    readonly body: IAutoMovieMotionBody;

    /** Id of the pistol. */
    readonly gun: string;

    /** Geometry of the shooting hand's grip and the support hand's grip on this pistol. */
    readonly grips: {
      readonly primary: IHandGrip;
      readonly support: IHandGrip;
    };

    /** The hand that shoots. The right one when absent. */
    readonly side?: AutoMovieBodySide;

    /** What the eyes are on, and the pistol where it is aimed. Straight ahead of the shooting eye when absent. */
    readonly toward?: IAutoMovieFrameReference;

    /** Distance from the shooting eye to the rear sight along the line of aim. Three quarters of an arm when absent. */
    readonly reach?: sized.ILength;

    /** When it is there, counted from the begin. 0.6 seconds when absent. */
    readonly arrives?: AutoMovieMotionWhen;

    /** When it stood where its places are counted from, looking the way it shoots. The begin when absent. */
    readonly stood?: IAutoMovieInstantReference;
  }

  /** A pistol that is brought up and kept there. */
  export interface ICarry extends IHeld {
    /** Where it is: with the sights on the line from the eye to the mark, before the chest with the muzzle up, or below it with the muzzle down. `aim` when absent. */
    readonly how?: Carriage;
  }

  /** The usual places of a pistol. */
  export type Carriage = "aim" | keyof typeof READY_CARRIAGES;

  /**
   * Bring a pistol up in both hands, the eyes on the mark and the finger off the trigger, and keep it
   * there until the act is called off.
   *
   * The pistol is in the hand that shoots from the begin on.
   *
   * @returns The act with the moments `begin`, `shown` and `end`, which come together.
   */
  export function carry(props: ICarry): IAutoMovieStagingGroup {
    const { location } = props;
    return act(props, ({ how = "aim", ...given }) => ({
      moments: [after("shown", at("way/sights/arrival"), 0), after("end", at("shown"), 0)],
      way: [
        ...raised({ ...given, location }, how, null), shapes({ ...given, location }, "index", ALONG, null),
        AutoMovieMotionPosture.show({ id: "trigger", location, from: at("begin"), bends: [{ coordinate: { body: given.gun, of: "trigger" }, value: 0 }], arrives: 0, lasts: null }),
      ],
    }));
  }

  /** How a pistol kicks after a shot. */
  export interface IKick {
    /** Metres by which the rear sight moves in its aimed axes. */
    readonly move: IAutoMovieVector3;

    /** Degrees by which the pistol turns in its aimed axes. */
    readonly turn: IAutoMovieVector3;

    /** Until the kick peaks, and until it comes back. */
    readonly rises: AutoMovieMotionWhen;
    readonly returns: AutoMovieMotionWhen;
  }

  /** A shot. */
  export interface IFire extends IHeld {
    /** Metres by which the trigger moves until the shot breaks, as the declaration of the pistol states them. */
    readonly travel: IAutoMovieStagingNumber;

    /** Seconds from the break of the trigger to the shot, as the pistol's lock time states it. */
    readonly lock: AutoMovieMotionWhen;

    /** How the pistol moves and pitches under the shot. */
    readonly kick: IKick;

    /** What leaves the barrel at `launch`. None when absent, as where the shot is only heard. */
    readonly shots?: AutoMovieMotionShooting.IShoot["shots"];
  }

  /**
   * Bring a pistol up, fire it, take the kick and come back on the mark, where it stays until the act
   * is called off.
   *
   * What the pistol does by itself, such as its slide and the case that flies out, begins at `launch`
   * and is a statement of the author, since pistols differ in it.
   *
   * @returns The act with the moments `begin`, `shown`, `break`, `launch` and `end`, at which the
   *   sights are back.
   */
  export function fire(props: IFire): IAutoMovieStagingGroup {
    const { location } = props;
    return act(props, ({ travel, lock, kick, shots = [], ...given }) => {
      const { body, gun, side = "right" } = given;
      const [begin, pulls]: readonly IAutoMovieInstantReference[] = [at("begin"), at("fires/way/pulls/contact")];
      const aimed: IAutoMovieFrameReference = placeOf(given, "aim");
      const back = { end: onPart(gun, "sight"), target: aimed, hold: within(2), stance: UNSTATED };
      const still = [{ of: "trigger", value: 0 }] as const;
      return {
        moments: [
          after("shown", at("way/sights/arrival"), 0), ...(["break", "launch", "end"] as const).map((name): StatementDraft => after(name, at(`way/fires/${name}`), 0)),
        ],
        way: [
          ...raised({ ...given, location }, "aim", at("fires/launch")), shapes({ ...given, location }, "index", ALONG, at("fires/begin")),
          AutoMovieMotionPosture.play({ id: "trigger", location, from: begin!, body: gun, pace: { type: "keyed" }, keys: [{ when: 0, values: still }, { when: pulls!, values: still }] }),
          AutoMovieMotionShooting.shoot({
            id: "fires", location, from: at("sights/arrival"), keeps: [], trigger: triggerDrawn({ thing: gun, travel, body, side }), breaks: 0.3, lock, drives: [], shots,
            kicks: [{ on: [{ type: "frame", frame: onPart(gun, "sight"), in: aimed, move: kick.move, turn: kick.turn }], rises: kick.rises, holds: null, returns: kick.returns }],
            springs: [], recovers: [{ ...back, arrives: 0.32 }], stance: UNSTATED,
          }),
          AutoMovieMotionReach.bring({ ...back, id: "stays", location, from: at("fires/end"), arrives: 0.1, stays: null }),
        ],
      };
    });
  }
}

/** What a pistol is held and brought up by, as it reads from inside the act. */
type IRaised = Omit<AutoMovieMotionPistol.IHeld, "id" | "from" | "until">;

/** The pistol in the hand, the other hand at it, the sights at their place until a moment, and head and eyes on the mark when stated. */
function raised(given: IRaised, how: AutoMovieMotionPistol.Carriage, until: IAutoMovieInstantReference | null): readonly StatementDraft[] {
  const { body, gun, grips, side = "right", arrives = 0.6, toward, location } = given;
  const hands = { location, from: at("begin"), lasts: null, stance: UNSTATED };
  const other: AutoMovieBodySide = otherOf(side);
  return [
    AutoMovieMotionContact.hold({ ...AutoMovieMotionPistol.grip({ body, gun, side, ...grips.primary }), ...hands, id: "held", lead: 0 }),
    AutoMovieMotionClosing.close({ ...AutoMovieMotionGrip.closes({ body, side, on: gun, digits: GRIP_DIGITS }), id: "hand", location, from: at("begin"), arrives: 0.1, closes: 0.2, lasts: null }),
    AutoMovieMotionContact.hold({ ...AutoMovieMotionPistol.grip({ body, gun, side, hand: other, ...grips.support }), ...hands, id: "helped", arrives, lead: 1 }),
    AutoMovieMotionClosing.close({ ...AutoMovieMotionGrip.closes({ body, side: other, on: gun }), id: "supportHand", location, from: at("begin"), arrives, closes: 0.2, lasts: null }),
    AutoMovieMotionReach.bring({ id: "sights", location, from: at("begin"), end: onPart(gun, "sight"), target: placeOf(given, how), hold: within(2), arrives, stays: until, stance: UNSTATED }),
    ...(toward === undefined ? [] : AutoMovieMotionAttention.parts(body, toward).map((look, index) => AutoMovieMotionReach.look({ ...look, id: `looks${index}`, location, from: at("begin"), arrives: 0.5, lasts: null }))),
  ];
}

/** Digits of the hand that shoots take a shape and keep it. */
function shapes({ body, side = "right", location }: IRaised, id: string, fingers: IFingers, lasts: AutoMovieMotionWhen | null): IAutoMovieStagingGroup {
  const [first, ...others] = AutoMovieMotionGrip.bends({ body, side }, fingers);
  return AutoMovieMotionPosture.show({ id, location, from: at("begin"), bends: [first!, ...others], arrives: 0.2, lasts });
}

/** Where the rear sight is, with `+Y` up from the pistol and `+Z` along the barrel. */
function placeOf(given: IRaised, how: AutoMovieMotionPistol.Carriage): IAutoMovieFrameReference {
  const { body, side = "right", stood = at("begin"), reach = limbsOf(body).arm(0.75) } = given;
  if (how === "aim") {
    const eye: IAutoMovieFrameReference = { type: "aligned", place: held(onPart(body, `${side}Eye`), stood), attitude: held(onPart(body), stood) };
    const line: IAutoMovieFrameReference = given.toward === undefined
      ? eye
      : { type: "aimed", from: eye, axis: AHEAD, toward: given.toward, upright: { axis: UP, toward: UP } };
    return shifted(line, { z: reach });
  }
  const { out, up, ahead, rise } = READY_CARRIAGES[how];
  return shifted(held(onPart(body), stood), limbsOf(body).legs({ x: out * outOf(side), y: up, z: ahead }), turnedBy("x", 0 - rise));
}

/** Every turn within some degrees. */
function within(degrees: number): IAutoMovieDirections {
  const turn = bounded(degrees);
  return { turnX: turn, turnY: turn, turnZ: turn };
}

/** The ready carriages of the rear sight from the hips, as shares of the leg to the side of the shooting hand, up and ahead, and degrees by which the muzzle is raised. */
const READY_CARRIAGES = {
  highReady: { out: 0.064, up: 0.396, ahead: 0.342, rise: 45 },
  lowReady: { out: 0.053, up: 0.096, ahead: 0.342, rise: -45 },
} as const;

/** Digits of the shooting hand that close on the grip, leaving the index for the trigger. */
const GRIP_DIGITS = ["Thumb", "Middle", "Ring", "Little"] as const;

/** The index along the frame, off the trigger. */
const ALONG: IFingers = { Index: FINGERS.one.Index };
