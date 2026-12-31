import type {
  AutoMovieBodySide,
  IAutoMovieDirections,
  IAutoMovieFrameReference,
  IAutoMovieInstantReference,
  IAutoMovieStagingGroup,
  IAutoMovieStagingNumber,
  IAutoMovieStagingVector3,
} from "@automovie/interface";

import { grip } from "../../internal/handling/grip";
import { pistolGrip } from "../../internal/shooting/pistolGrip";
import { triggerDrawn } from "../../internal/shooting/triggerDrawn";
import { AHEAD } from "../../internal/statement/AHEAD";
import type { StatementDraft } from "../../internal/statement/StatementDraft";
import { UNSTATED } from "../../internal/statement/UNSTATED";
import { UP } from "../../internal/statement/UP";
import { after } from "../../internal/statement/after";
import { bounded } from "../../internal/statement/bounded";
import { comes } from "../../internal/statement/comes";
import { labelled } from "../../internal/statement/labelled";
import { sharedFrame } from "../../internal/statement/sharedFrame";
import { sharedMoment } from "../../internal/statement/sharedMoment";
import { sharedNumber } from "../../internal/statement/sharedNumber";
import { sum } from "../../internal/statement/sum";
import { FINGERS } from "../../internal/whole-body/FINGERS";
import type { IFingers } from "../../internal/whole-body/IFingers";
import { limbsOf } from "../../internal/whole-body/limbsOf";
import { otherOf } from "../../internal/whole-body/otherOf";
import { outOf } from "../../internal/whole-body/outOf";
import { sized } from "../../internal/whole-body/sized";
import type { AutoMovieMotionWhen } from "../../primitives/act/AutoMovieMotionWhen";
import type { IAutoMovieMotionStart } from "../../primitives/act/IAutoMovieMotionStart";
import { AutoMovieMotionClosing } from "../../primitives/closing/AutoMovieMotionClosing";
import { AutoMovieMotionContact } from "../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionPosture } from "../../primitives/pose/AutoMovieMotionPosture";
import { AutoMovieMotionReach } from "../../primitives/target/AutoMovieMotionReach";
import { AutoMovieMotionFrame } from "../AutoMovieMotionFrame";
import type { IAutoMovieMotionBody } from "../IAutoMovieMotionBody";
import { AutoMovieMotionGrip } from "../interaction/handling/AutoMovieMotionGrip";
import { AutoMovieMotionAttention } from "../interaction/social/AutoMovieMotionAttention";
import { AutoMovieMotionShooting } from "./AutoMovieMotionShooting";

const { on: onPart, held, beside: shifted } = AutoMovieMotionFrame;
const { act, at } = labelled("Pistol");

/**
 * A pistol in both hands of a person who stands: aimed, carried ready and fired.
 *
 * The hand that shoots, which also says the eye that looks over the sights, the grip geometry,
 * trigger travel, lock time, kick, mark and seconds are parameters. The other hand does the mirror
 * image. To draw it and to put it back are acts of `AutoMovieMotionHandling`, and any other weapon
 * is `AutoMovieMotionShooting`.
 *
 * The pistol is a body with the sites `grip`, whose `+X` runs up the grip and whose `+Y` looks back,
 * and `sight`, whose `+Z` runs along the barrel. The joint `trigger` moves the contact site `triggerFace`.
 */
export namespace AutoMovieMotionPistol {
  /** Geometry of one hand on the grip of a pistol. */
  export interface IHandGrip {
    /** Metres from the middle line of the grip to the surface that this hand closes on. */
    readonly radius: IAutoMovieStagingNumber;

    /** Degrees about the length of the grip by which the hand approaches it. */
    readonly round: IAutoMovieStagingNumber;

    /** Metres along the grip from its site to the hand. 0 when absent. */
    readonly x?: IAutoMovieStagingNumber;
  }

  /** When the hands close, the gaze arrives and the index takes its shape as a pistol is raised, and how near the digits come. */
  export interface IClosing {
    readonly handArrives: AutoMovieMotionWhen;
    readonly handCloses: AutoMovieMotionWhen;
    readonly supportCloses: AutoMovieMotionWhen;
    /** When the head and both eyes reach the mark together. */
    readonly looksArrives: AutoMovieMotionWhen;
    readonly indexArrives: AutoMovieMotionWhen;

    /** Metres by which the digits of both hands may press into the grip, and from which they count as closed on it. */
    readonly depth: IAutoMovieStagingNumber;
    readonly spread: IAutoMovieStagingNumber;
  }

  /** A ready carriage of the rear sight from the hips, in legs and muzzle pitch degrees. */
  export interface IReadyCarriage {
    readonly out: IAutoMovieStagingNumber;
    readonly up: IAutoMovieStagingNumber;
    readonly ahead: IAutoMovieStagingNumber;
    readonly rise: IAutoMovieStagingNumber;
  }

  /** Where the pistol is carried: aimed along the line of sight, or at an authored ready carriage. */
  export type Carriage = "aim" | IReadyCarriage;

  /** Standard authored ready-carriage offsets (legs from hips, muzzle rise in degrees). */
  export const READY_CARRIAGES = {
    highReady: { out: 0.064, up: 0.396, ahead: 0.342, rise: 45 },
    lowReady: { out: 0.053, up: 0.096, ahead: 0.342, rise: -45 },
  } as const satisfies Readonly<Record<string, IReadyCarriage>>;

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

    /** The hand that shoots. */
    readonly side: AutoMovieBodySide;

    /** What the eyes are on, and the pistol where it is aimed. Straight ahead of the shooting eye when absent. */
    readonly toward?: IAutoMovieFrameReference;

    /** Distance from the shooting eye to the rear sight along the line of aim. */
    readonly reach: sized.ILength;

    /** When the sights arrive and the supporting palm takes the grip, counted from the begin. */
    readonly arrives: AutoMovieMotionWhen;

    /** Angular tolerance on the rear sight hold, in degrees. */
    readonly tolerance: IAutoMovieStagingNumber;

    /** Authored hand-closing, look, and trigger-finger timings. */
    readonly closing: IClosing;

    /** When it stood where its places are counted from, looking the way it shoots. The begin when absent. */
    readonly stood?: IAutoMovieInstantReference;
  }

  /** A pistol that is brought up and kept there. */
  export interface ICarry extends IHeld {
    /** Where it is: `"aim"` or an authored ready carriage. */
    readonly how: Carriage;
  }

  /**
   * Bring a pistol up in both hands, the eyes on the mark and the finger off the trigger, and keep it
   * there until the act is called off.
   *
   * The pistol is in the hand that shoots from the begin on.
   *
   * @returns The act with the moments `begin`, `shown` and `end`. The last two coincide at sight arrival.
   */
  export function carry(props: ICarry): IAutoMovieStagingGroup {
    const { location } = props;
    return act(props, ({ how, ...given }) => ({
      moments: [
        after("shown", at("way/sights/arrival"), 0),
        after("end", at("shown"), 0),
      ],
      way: [
        ...raised({ ...given, location }, placeOf(given, how), null),
        shapes({ ...given, location }, "index", ALONG, null),
        AutoMovieMotionPosture.show({
          id: "trigger",
          location,
          from: at("begin"),
          bends: [{ coordinate: { body: given.gun, of: "trigger" }, value: 0 }],
          arrives: 0,
          lasts: null,
        }),
      ],
    }));
  }

  /** How a pistol kicks after a shot. */
  export interface IKick {
    /** Metres by which the rear sight moves in its aimed axes. */
    readonly move: IAutoMovieStagingVector3;

    /** Degrees by which the pistol turns in its aimed axes. */
    readonly turn: IAutoMovieStagingVector3;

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

    /** Seconds until the trigger breaks after the sights arrive. */
    readonly breaks: AutoMovieMotionWhen;

    /** Seconds in which the sights recover to the mark after recoil. */
    readonly recovers: AutoMovieMotionWhen;

    /** Seconds for the post-recovery hold arrival on the mark. */
    readonly stays: AutoMovieMotionWhen;

    /** Until the finger is at the trigger, and in which the trigger returns. */
    readonly trigger: {
      readonly meets: AutoMovieMotionWhen;
      readonly releases: AutoMovieMotionWhen;
    };

    /** How the pistol moves and pitches under the shot. */
    readonly kick: IKick;

    /** What leaves the barrel at `launch`. Empty where the shot is only heard. */
    readonly shots: AutoMovieMotionShooting.IShoot["shots"];
  }

  /**
   * Bring a pistol up, fire it, take the kick and come back on the mark, where it stays until the act
   * is called off.
   *
   * What the pistol does by itself, such as its slide and the case that flies out, begins at `launch`
   * and is a statement of the author, since pistols differ in it.
   *
   * @returns The act with the moments `begin`, `shown`, `meets`, `break`, `launch` and `end`, at which the
   *   sights are back.
   */
  export function fire(props: IFire): IAutoMovieStagingGroup {
    const { location } = props;
    return act(
      props,
      (
        { travel, lock, breaks, recovers, stays, trigger, kick, shots, ...given },
      ) => {
        const { body, gun, side } = given;
        const pulls = at("meets");
        const sights = placeOf({
          ...given,
          reach: sharedNumber("@Pistol/reach", given.reach),
        }, "aim");
        const { back } = sights;
        const still = [{ of: "trigger", value: 0 }] as const;
        return {
          moments: [
            after("shown", at("way/sights/arrival"), 0),
            comes("meets", at("shown"), trigger.meets),
            ...(["break", "launch", "end"] as const).map((
              name,
            ): StatementDraft => after(name, at(`way/fires/${name}`), 0)),
          ],
          way: [
            ...raised({ ...given, location }, sights, at("fires/launch")),
            shapes({ ...given, location }, "index", ALONG, at("fires/begin")),
            AutoMovieMotionPosture.play({
              id: "trigger",
              location,
              from: at("begin"),
              body: gun,
              pace: { type: "keyed" },
              keys: [
                { when: 0, values: still },
                { when: pulls, values: still },
              ],
            }),
            AutoMovieMotionShooting.shoot({
              id: "fires",
              location,
              from: at("sights/arrival"),
              keeps: [],
              trigger: triggerDrawn({
                thing: gun,
                travel,
                body,
                side,
                meets: pulls,
                releases: trigger.releases,
              }),
              breaks,
              lock,
              drives: [],
              shots,
              kicks: [
                {
                  on: [
                    {
                      type: "frame",
                      frame: back.end,
                      in: back.target,
                      move: kick.move,
                      turn: kick.turn,
                    },
                  ],
                  rises: kick.rises,
                  holds: null,
                  returns: kick.returns,
                },
              ],
              springs: [],
              recovers: [{ ...back, arrives: recovers }],
              stance: UNSTATED,
            }),
            AutoMovieMotionReach.bring({
              ...back,
              id: "stays",
              location,
              from: at("fires/end"),
              arrives: stays,
              stays: null,
            }),
          ],
        };
      },
    );
  }
}

/** What a pistol is held and brought up by. */
type IRaised = Omit<AutoMovieMotionPistol.IHeld, "id" | "from" | "until">;

/** The pistol in the hand, the other hand at it, the sights at their place until a moment, and head and eyes on the mark when stated. */
function raised(
  given: IRaised,
  { back, eye, toward }: ReturnType<typeof placeOf>,
  until: IAutoMovieInstantReference | null,
): readonly StatementDraft[] {
  const { body, gun, grips, side, arrives, closing, location } = given;
  const hands = { location, from: at("begin"), lasts: null, stance: UNSTATED };
  const shown = at("sights/arrival");
  const other: AutoMovieBodySide = otherOf(side);
  // Both hands close on one grip, so they share how near their digits come.
  const touch = {
    ...AutoMovieMotionGrip.CUPPED,
    depth: sharedNumber("@Pistol/depth", closing.depth),
    spread: sharedNumber("@Pistol/spread", closing.spread),
    parts: null,
  };
  return [
    AutoMovieMotionContact.hold({
      ...pistolGrip({ body, gun, side, hand: side, ...grips.primary }),
      ...hands,
      id: "held",
      lead: 0,
    }),
    AutoMovieMotionClosing.close({
      ...AutoMovieMotionGrip.closes({ ...touch, body, side, on: gun, digits: GRIP_DIGITS }),
      id: "hand",
      location,
      from: at("begin"),
      arrives: closing.handArrives,
      closes: closing.handCloses,
      lasts: null,
    }),
    AutoMovieMotionContact.hold({
      ...pistolGrip({ body, gun, side, hand: other, ...grips.support }),
      ...hands,
      id: "helped",
      arrives: shown,
      lead: 1,
    }),
    AutoMovieMotionClosing.close({
      ...AutoMovieMotionGrip.closes({ body, side: other, on: gun, ...touch }),
      id: "supportHand",
      location,
      from: at("begin"),
      arrives: shown,
      closes: closing.supportCloses,
      lasts: null,
    }),
    AutoMovieMotionReach.bring({
      id: "sights",
      location,
      from: at("begin"),
      ...back,
      arrives,
      stays: until,
    }),
    // Looking at a mark turns the head but need not put the eye on the
    // original line. Keep its place through recovery without locking its
    // direction. Only the sights leave the line during recoil.
    ...(eye === null ? [] : [AutoMovieMotionReach.bring({
      id: "eyeLine",
      location,
      from: at("begin"),
      end: eye.frame,
      target: eye,
      arrives: shown,
      stays: null,
      stance: UNSTATED,
    })]),
    ...(toward === undefined ? [] : [AutoMovieMotionAttention.attend({
      id: "looks",
      location,
      from: at("begin"),
      body,
      toward,
      arrives: closing.looksArrives,
      follows: 0,
      lasts: null,
    })]),
  ];
}

/** Digits of the hand that shoots take a shape and keep it. */
function shapes(
  { body, side, closing, location }: IRaised,
  id: string,
  fingers: IFingers,
  lasts: AutoMovieMotionWhen | null,
): IAutoMovieStagingGroup {
  const [first, ...others] = grip.bends({ body, side }, fingers);
  return AutoMovieMotionPosture.show({
    id,
    location,
    from: at("begin"),
    bends: [first!, ...others],
    arrives: closing.indexArrives,
    lasts,
  });
}

/** Where the rear sight is, with `+Y` up from the pistol and `+Z` along the barrel. */
function placeOf(
  given: IRaised,
  how: AutoMovieMotionPistol.Carriage,
) {
  const { body, gun, side, reach, tolerance } = given;
  const toward = given.toward === undefined ? undefined : sharedFrame("@Pistol/mark", given.toward);
  const stood = given.stood === undefined ? at("begin") : sharedMoment("@Pistol/stand", given.stood);
  const end = onPart(gun, "sight");
  const hold = within(sharedNumber("@Pistol/tolerance", tolerance));
  if (how === "aim") {
    const place = held(onPart(body, `${side}Eye`), stood);
    const eye: IAutoMovieFrameReference = {
      type: "aligned",
      place,
      attitude: held(onPart(body), stood),
    };
    const line: IAutoMovieFrameReference = toward === undefined
      ? eye
      : {
          type: "aimed",
          from: eye,
          axis: AHEAD,
          toward,
          upright: { axis: UP, toward: UP },
        };
    const target = shifted(line, { z: reach });
    return { toward, eye: place, back: { end, target, hold, stance: UNSTATED } };
  }
  const { out, up, ahead, rise } = how;
  const target = shifted(
    held(onPart(body), stood),
    sized.place(limbsOf(body).legSpan, {
      x: sum({ value: out, factor: outOf(side) }),
      y: up,
      z: ahead,
    }),
    AutoMovieMotionFrame.turned("x", sum({ value: rise, factor: -1 })),
  );
  return { toward, eye: null, back: { end, target, hold, stance: UNSTATED } };
}

/** Every turn within some degrees. */
function within(degrees: IAutoMovieStagingNumber): IAutoMovieDirections {
  const turn = bounded(degrees);
  return { turnX: turn, turnY: turn, turnZ: turn };
}

/** Digits of the shooting hand that close on the grip, leaving the index for the trigger. */
const GRIP_DIGITS = ["Thumb", "Middle", "Ring", "Little"] as const;

/** The index along the frame, off the trigger. */
const ALONG: IFingers = { Index: FINGERS.one.Index };
