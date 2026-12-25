import type { AutoMovieBodySide, IAutoMovieDirections, IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMovieStagingGroup, IAutoMovieStagingNumber } from "@automovie/interface";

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
import type { AutoMovieMotionWhen } from "../../primitives/act/AutoMovieMotionWhen";
import type { IAutoMovieMotionBody } from "../../primitives/act/IAutoMovieMotionBody";
import type { IAutoMovieMotionJoin } from "../../primitives/act/IAutoMovieMotionJoin";
import type { IAutoMovieMotionStart } from "../../primitives/act/IAutoMovieMotionStart";
import { AutoMovieMotionContact } from "../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionPosture } from "../../primitives/pose/AutoMovieMotionPosture";
import { AutoMovieMotionReach } from "../../primitives/target/AutoMovieMotionReach";
import { AutoMovieMotionGrip } from "../interaction/handling/AutoMovieMotionGrip";
import { AutoMovieMotionAttention } from "../interaction/social/AutoMovieMotionAttention";
import { AutoMovieMotionShooting } from "./AutoMovieMotionShooting";

/**
 * A pistol in both hands of a person who stands: aimed, carried ready and fired.
 *
 * The shooter and the pistol alone are enough. The hand that shoots, which also says the eye that
 * looks over the sights, the mark and the seconds are parameters. The other hand does the mirror
 * image. All places are shares of the leg of the shooter, so they fit every body, and all of them,
 * the degrees and the seconds are chosen. To draw it and to put it back are acts of
 * `AutoMovieMotionHandling`, and any other weapon is `AutoMovieMotionShooting`.
 *
 * The pistol is a body with the sites `grip`, whose `+X` runs up the grip and whose `+Y` looks back,
 * `sight`, whose `+Z` runs along the barrel, and `trigger#contact`, and with the joint `trigger`.
 */
export namespace AutoMovieMotionPistol {
  /** Whose hand is on which pistol. */
  export interface IGrip {
    readonly body: IAutoMovieMotionBody;

    /** Id of the pistol. */
    readonly gun: string;

    /** The hand that shoots. The right one when absent. */
    readonly side?: AutoMovieBodySide;

    /** The hand that is meant. That which shoots when absent. */
    readonly hand?: AutoMovieBodySide;
  }

  /** The hand that shoots round the grip from behind and its own side, and the other one over its fingers. `a` belongs to the pistol. */
  export function grip({ body, gun, side = "right", hand = side }: IGrip): IAutoMovieMotionJoin {
    // Both hands have the thumb at the top. What is one side of the grip for the right hand is the other one for the left.
    const [round, place] = hand === side ? [65, { radius: 0.019, hold: "firm" }] as const : [100, { radius: 0.036, x: -0.012 }] as const;
    return AutoMovieMotionGrip.bar({ body, side: hand, on: shifted(onPart(gun, "grip"), undefined, turnedBy("x", hand === "right" ? round : -round)), turn: hand === "left" ? 180 : 0, ...place });
  }

  /** What every act with a pistol takes. */
  export interface IHeld extends IAutoMovieMotionStart, Omit<IGrip, "hand"> {
    /** What the eyes are on, and the pistol where it is aimed. A place 25 metres ahead of the sights when absent. */
    readonly toward?: IAutoMovieFrameReference;

    /** When it is there, counted from the begin. 0.6 seconds when absent. */
    readonly arrives?: AutoMovieMotionWhen;

    /** When it stood where its places are counted from, looking the way it shoots. The begin when absent. */
    readonly stood?: IAutoMovieInstantReference;
  }

  /** A pistol that is brought up and kept there. */
  export interface ICarry extends IHeld {
    /** Where it is: with the sights before the eye, before the chest with the muzzle up, or below it with the muzzle down. `aim` when absent. */
    readonly how?: Carriage;
  }

  /** The usual places of a pistol. */
  export type Carriage = keyof typeof CARRIAGES;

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

  /** A shot. */
  export interface IFire extends IHeld {
    /** Metres by which the trigger moves until the shot breaks, as the declaration of the pistol states them. 0.012 when absent. */
    readonly travel?: IAutoMovieStagingNumber;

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
    return act(props, ({ travel = 0.012, shots = [], ...given }) => {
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
            id: "fires", location, from: at("sights/arrival"), keeps: [], trigger: triggerDrawn({ thing: gun, travel, body, side }), breaks: 0.3, lock: LOCK, drives: [], shots,
            // The pistol goes back, and its muzzle goes up.
            kicks: [{ on: [{ type: "frame", frame: onPart(gun, "sight"), in: aimed, move: { x: 0, y: 0.01, z: -0.02 }, turn: { x: -8, y: 0, z: 0 } }], rises: 0.05, holds: null, returns: 0.25 }],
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

/** The pistol in the hand, the other hand at it, the sights at their place until a moment, and head and eyes on the mark. */
function raised(given: IRaised, how: AutoMovieMotionPistol.Carriage, until: IAutoMovieInstantReference | null): readonly StatementDraft[] {
  const { body, gun, side = "right", arrives = 0.6, location } = given;
  const hands = { location, from: at("begin"), lasts: null, stance: UNSTATED };
  return [
    AutoMovieMotionContact.hold({ ...AutoMovieMotionPistol.grip({ body, gun, side }), ...hands, id: "held", lead: 0 }), shapes(given, "hand", triggerDrawn.HAND, null),
    AutoMovieMotionContact.hold({ ...AutoMovieMotionPistol.grip({ body, gun, side, hand: otherOf(side) }), ...hands, id: "helped", arrives, lead: 1 }),
    AutoMovieMotionReach.bring({ id: "sights", location, from: at("begin"), end: onPart(gun, "sight"), target: placeOf(given, how), hold: within(2), arrives, stays: until, stance: UNSTATED }),
    ...AutoMovieMotionAttention.parts(body, markOf(given)).map((look, index) => AutoMovieMotionReach.look({ ...look, id: `looks${index}`, location, from: at("begin"), arrives: 0.5, lasts: null })),
  ];
}

/** Digits of the hand that shoots take a shape and keep it. */
function shapes({ body, side = "right", location }: IRaised, id: string, fingers: IFingers, lasts: AutoMovieMotionWhen | null): IAutoMovieStagingGroup {
  const [first, ...others] = AutoMovieMotionGrip.bends({ body, side }, fingers);
  return AutoMovieMotionPosture.show({ id, location, from: at("begin"), bends: [first!, ...others], arrives: 0.2, lasts });
}

/** Where the rear sight is, with `+Y` up from the pistol and `+Z` along the barrel. */
function placeOf(given: IRaised, how: AutoMovieMotionPistol.Carriage): IAutoMovieFrameReference {
  const { out, up, ahead, rise } = CARRIAGES[how];
  const { body, side = "right", stood = at("begin") } = given;
  const place: IAutoMovieFrameReference = shifted(held(onPart(body), stood), limbsOf(body).legs({ x: out * outOf(side), y: up, z: ahead }), turnedBy("x", 0 - rise));
  return how === "aim" && given.toward !== undefined ? { type: "aimed", from: place, axis: AHEAD, toward: given.toward, upright: { axis: UP, toward: UP } } : place;
}

/** What the eyes are on. */
function markOf(given: IRaised): IAutoMovieFrameReference {
  return given.toward ?? shifted(placeOf({ ...given, toward: undefined }, "aim"), { z: 25 });
}

/** Every turn within some degrees. */
function within(degrees: number): IAutoMovieDirections {
  const turn = bounded(degrees);
  return { turnX: turn, turnY: turn, turnZ: turn };
}

/** The rear sight from the hips, as shares of the leg to the side of the shooting hand, up and ahead, and degrees by which the muzzle is raised. */
const CARRIAGES = {
  aim: { out: 0.032, up: 0.748, ahead: 0.535, rise: 0 },
  highReady: { out: 0.064, up: 0.396, ahead: 0.342, rise: 45 },
  lowReady: { out: 0.053, up: 0.096, ahead: 0.342, rise: -45 },
} as const;

/** The index along the frame, off the trigger. */
const ALONG: IFingers = { Index: FINGERS.one.Index };

/** Seconds from the break of the trigger to the shot. */
const LOCK: number = 0.01;
