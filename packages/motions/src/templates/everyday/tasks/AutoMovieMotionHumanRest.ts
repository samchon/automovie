import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPartReachArm,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanReachTiming,
  IAutoMovieMotionHumanRest,
} from "@automovie/interface";

import { CARRIAGE_FACES } from "../../../internal/carriage/CARRIAGE_FACES";
import { GESTURE_FACES } from "../../../internal/gesture/GESTURE_FACES";
import type { IHandPlace } from "../../../internal/gesture/IHandPlace";
import { hipCrest } from "../../../internal/gesture/hipCrest";
import { reachLength } from "../../../internal/play/reachLength";
import { sided } from "../../../internal/social-act/sided";
import type { IStance } from "../../../internal/stance/IStance";
import { stancePlay } from "../../../internal/stance/stancePlay";
import { AutoMovieMotionHumanHand } from "../../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanBend } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanBend";
import { AutoMovieMotionHumanReach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanSide } from "../../../primitives/human/body/AutoMovieMotionHumanSide";

const { other } = AutoMovieMotionHumanSide;

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

/**
 * Rests of the hands and standing attitudes.
 *
 * `rest` keeps the entered support. The attitudes keep it too, or set one foot out when
 * they are asked to. Named manners are exported values spread into the parameters.
 *
 * @example
 *   ```ts
 *   AutoMovieMotionHumanRest.crossedArms({
 *     ...AutoMovieMotionHumanRest.CROSSED_ARMS.defensive, topArm: "right",
 *   });
 *   ```
 */
export namespace AutoMovieMotionHumanRest {
  export type Place = IAutoMovieMotionHumanRest.Place;
  /**
   * A resting place of the author's own: a region of any body, a site of a prop, an animal
   * or a vehicle, or a frame measured from one of them. The hand follows it.
   */
  export interface IRestPlace {
    /** What the hand lies on. */
    readonly target: IAutoMovieMotionFrameTarget;

    /** The part of the hand that lies on it; the palm when absent. */
    readonly surface?: IAutoMovieMotionHumanHand.Surface;

    /**
     * `contact` lays that part on the place and lets the fingers point where the arm is
     * easiest. `frame` takes the ways of the place too. `contact` when absent.
     */
    readonly align?: "contact" | "frame";

    /** Where the elbow goes; where the arm is easiest when absent. */
    readonly elbow?: Arm["elbow"];
  }

  /** Crossed hands state how long they wrap the arms. No other place closes a hand. */
  export type IClosing =
    | { left?: Exclude<Place, "crossed">; right?: Exclude<Place, "crossed">; close?: undefined }
    | {
        /**
         * Seconds to wrap crossed hands inside `hold`.
         *
         * @minimum 0
         */
        close: number;
      };

  /** Each hand at a place of the author's own, or at a named one that it holds alone. */
  export interface IOwnRest {
    /** The left hand's place; it hangs when absent. */
    readonly left?: IAutoMovieMotionHumanRest.SinglePlace | IRestPlace;

    /** The right hand's place; it hangs when absent. */
    readonly right?: IAutoMovieMotionHumanRest.SinglePlace | IRestPlace;
    readonly close?: undefined;
  }

  /** The hands, the seconds they stay and the ways there. */
  export type IRest = ((IAutoMovieMotionHumanRest.IParams & IClosing) | IOwnRest) & {
    /** Seconds the hands stay once they have arrived. */
    hold: number;
    /**
     * Seconds or steady pace to lower the arms before they go behind the back in `claspedBehind`. Omit for the
     * performer's `style.transport`.
     */
    lower?: IAutoMovieMotionHumanReachTiming;
    /**
     * Seconds or steady pace to reach the resting place of the hands. Omit for the performer's `style.transport`. Two
     * hands arrive with the later one.
     */
    approach?: IAutoMovieMotionHumanReachTiming;
  };

  /**
   * Bring one or both hands to a place and rest them there over whatever support the body
   * has: standing, seated or on a mount.
   *
   * The hands arrive together. Crossed arms finish closing within the hold.
   *
   * @param p The place of each hand, named or the author's own, and the times.
   * @returns The play. The hands are there from `placed` to the end.
   */
  export function rest(p: IRest): IAutoMovieMotionHumanPlay {
    const work: IAutoMovieMotionHumanOperand[] = [];
    const approach: IAutoMovieMotionHumanPhases.Length[] = [];
    const lower: IAutoMovieMotionHumanPhases.Length[] = [];
    function arm(
      side: AutoMovieHumanSide,
      place: Place | IRestPlace | undefined,
    ): Arm | undefined {
      if (place === undefined || place === "side") return undefined;
      const { goal, hangs, elbow, hand } = resting(
        side,
        place,
        p.left === p.right,
      );
      const { target, effector } = goal;
      const stages: Arm["stages"][number][] = [];
      const limb = side === "left" ? "leftArm" : "rightArm";
      if (hangs) {
        const hang = hanging(side);
        stages.push({
          type: "goal",
          goal: hang,
          start: "lowered",
          end: "lowered",
        });
        lower.push(
          reachLength(p.lower, {
            type: "transport",
            reach: AutoMovieMotionHumanReach.travel({
              side,
              limb,
              target: hang.target,
              effector: hang.effector,
            }),
          }),
        );
        approach.push(
          reachLength(p.approach, {
            type: "transport",
            reach: { type: "frames", from: hang.target, to: target },
          }),
        );
      } else {
        approach.push(
          reachLength(p.approach, {
            type: "transport",
            reach: AutoMovieMotionHumanReach.travel({
              side,
              limb,
              target,
              effector,
            }),
          }),
        );
      }
      stages.push({ type: "goal", goal, start: "placed", end: "end" });
      if (hand !== undefined) work.push(hand);
      return {
        side,
        stages,
        ...(elbow === undefined ? {} : { elbow }),
        recourse: [],
      };
    }
    const left = arm("left", p.left);
    const right = arm("right", p.right);
    if (left && right)
      work.unshift(AutoMovieMotionHumanReach.both({ left, right }));
    else if (left || right)
      work.unshift(AutoMovieMotionHumanReach.arm((left ?? right)!));

    const phases: IAutoMovieMotionHumanPhases.IPhase[] = [];
    if (lower.length)
      phases.push({ name: "lower", length: { type: "longest", of: lower }, event: false });
    if (approach.length)
      phases.push({
        name: lower.length ? "lowered" : "approach", event: lower.length !== 0,
        length: { type: "longest", of: approach },
      });
    if (p.close !== undefined) {
      const split = {
        type: "split",
        of: p.hold,
        lead: p.close,
        exact: true,
      } as const;
      phases.push(
        { name: "placed", length: { ...split, take: "lead" }, fixed: true },
        { name: "wrapped", length: { ...split, take: "rest" }, fixed: true },
      );
    } else phases.push({ name: "placed", length: p.hold, fixed: true });
    return {
      name: "rest",
      law: {
        type: "human",
        timing: { type: "input" },
        base: AutoMovieMotionHumanBase.entered(),
        parts: [{ type: "inputs", name: "arms", over: ["base"] }],
        policy: { decisive: "placed", overlay: true },
      },
      binding: { timing: { phases }, groups: { arms: work } },
    };
  }

  /**
   * Stand or sit with the arms folded, one forearm over the other.
   *
   * The under arm tucks in first and the top one closes over it. They part in the
   * opposite order.
   *
   * @param props The fold, the arm on top, the times, the feet and the bearing. Without
   *   `retract` the arms stay folded to the action's end.
   * @returns The play. The under arm is in at `tucked` and the arms are folded from
   *   `stroke` to `strokeLeave`. The top arm is away at `uncrossed`.
   */
  export function crossedArms(props: ICrossedArms): IAutoMovieMotionHumanPlay {
    const { fold, topArm, tuck, uncross, apart = PLACES.uncrossed } = props;
    const under: AutoMovieHumanSide = other(topArm);
    const places = FOLDS[fold];
    return stancePlay({
      name: "crossedArms",
      stance: props,
      before: [
        {
          name: "tucked",
          approach: tuck,
          hands: [
            {
              side: under,
              fingers: "eased",
              touch: true,
              at: { type: "site", site: sided(places.under, topArm) },
            },
          ],
        },
      ],
      hands: [
        {
          side: topArm,
          fingers: "eased",
          touch: true,
          at: { type: "site", site: sided(places.top, under) },
        },
      ],
      after: [
        {
          name: "uncrossed",
          approach: uncross,
          hands: [{ side: topArm, at: apart }],
        },
      ],
      arms: {
        [under]: { elbow: AutoMovieMotionHumanBend.arm(under, "hips", 0, 1) },
        [topArm]: {
          elbow: AutoMovieMotionHumanBend.arm(topArm, "hips", 0, 1),
          rests: [{ part: "lowerArm", on: `${under}LowerArm` }],
        },
      },
    });
  }

  /** The parameters of {@link crossedArms}. */
  export interface ICrossedArms extends IStance {
    /**
     * Where the hands lie: `tucked` against the ribs and on the upper arm, `loose` at the
     * elbow and on the upper arm, `armpits` both against the ribs under the arms.
     */
    readonly fold: keyof typeof FOLDS;

    /** The arm whose forearm lies on the other. */
    readonly topArm: AutoMovieHumanSide;

    /**
     * Seconds the under arm takes to tuck in, before the top one closes in `approach`.
     *
     * @exclusiveMinimum 0
     */
    readonly tuck: number;

    /**
     * Seconds the top arm takes to come away before both go back in `retract`.
     *
     * @exclusiveMinimum 0
     */
    readonly uncross: number;

    /** Where the hand of the top arm is then; `PLACES.uncrossed` when absent. */
    readonly apart?: IHandPlace;
  }

  type Arm = IAutoMovieMotionHumanPartReachArm["props"];

  /** How one hand gets to a place and what it does there. */
  interface IResting {
    readonly goal: IAutoMovieMotionHumanEffectorGoal;

    /** The arm hangs down before it goes there. */
    readonly hangs?: true;
    readonly elbow?: Arm["elbow"];

    /** What the fingers do. */
    readonly hand?: IAutoMovieMotionHumanOperand;
  }

  /** The hand hanging at its own side. */
  function hanging(
    side: AutoMovieHumanSide,
  ): IAutoMovieMotionHumanEffectorGoal {
    return {
      effector: { type: "hand", side, surface: "grip" },
      target: {
        type: "place",
        name: "restSite",
        site: sided("grip", side),
        carrier: `${side}Shoulder`,
      },
      align: "frame",
    };
  }

  /** Each named place as a resting hand, and the author's own place as one. */
  function resting(
    side: AutoMovieHumanSide,
    place: Exclude<Place, "side"> | IRestPlace,
    paired: boolean,
  ): IResting {
    const left: boolean = side === "left";
    function on(
      target: IAutoMovieMotionFrameTarget,
      surface: IAutoMovieMotionHumanHand.Surface = "palm",
    ): IAutoMovieMotionHumanEffectorGoal {
      return {
        effector: { type: "hand", side, surface },
        target,
        align: "contact",
      };
    }
    if (typeof place !== "string") {
      const { target, surface, align = "contact", elbow } = place;
      return {
        goal: { ...on(target, surface), align, track: "live" },
        ...(elbow === undefined ? {} : { elbow }),
      };
    }
    switch (place) {
      case "pocket":
        return { goal: on({ type: "site", site: sided("pocketFront", side) }) };
      case "hip":
        return {
          goal: on({ type: "site", site: sided("hip", side) }),
          elbow: AutoMovieMotionHumanBend.arm(side, "hips", 1, 0),
        };
      case "behindHead":
        return {
          goal: on({
            type: "place",
            name: "palmSection",
            side,
            bone: "head",
            region: "headBack",
            lateral: 0.5,
            face: "back",
          }),
        };
      case "claspedFront":
        return {
          goal: on({
            type: "place",
            name: "stack",
            side,
            site: "sternum",
            level: 0.5,
            facing: left ? "down" : "up",
            breadths: 0,
            thicknesses: left ? -0.5 : 0.5,
          }),
        };
      case "claspedBehind":
        return {
          goal: on(
            { type: "site", site: left ? "lowerBack" : "palmLeft" },
            "handBack",
          ),
          hangs: true,
        };
      case "crossed": {
        const arm = {
          type: "site",
          site: sided("upperArm", other(side)),
        } as const;
        return {
          goal: on(arm),
          hand: AutoMovieMotionHumanHand.close({
            side,
            target: arm,
            start: "wrapped",
            open: { start: "placed" },
          }),
        };
      }
      case "elbowSupport":
        return {
          goal: on({ type: "site", site: sided("elbow", other(side)) }),
        };
      case "chinRest":
        return {
          goal: on(
            paired
              ? {
                  type: "place",
                  name: "stack",
                  side,
                  site: "chin",
                  facing: "down",
                  breadths: left ? -1 : 0,
                  thicknesses: 0,
                }
              : { type: "site", site: "chin" },
            "fist",
          ),
          elbow: AutoMovieMotionHumanBend.arm(side, "hips", 0, 1),
          hand: AutoMovieMotionHumanHand.shape({
            side,
            shape: "fist",
            start: "start",
          }),
        };
    }
  }

  const FOLDS = {
    tucked: { under: "ribs", top: "upperArm" },
    loose: { under: "elbow", top: "upperArm" },
    armpits: { under: "ribs", top: "ribs" },
  } as const;

  /** Where the hands pass on their way into these stances. The numbers are authored choices. */
  export const PLACES = {
    /** The top arm of folded arms as it comes away. */
    uncrossed: { out: 0.6, up: -0.35, ahead: 0.95, fingers: { x: -0.6, y: 0.2, z: 0.8 }, palm: { x: -0.4, y: -0.3, z: -0.6 } },

    /** A hand beside and behind its own hip. */
    behindHip: {
      from: { side: "hip" }, out: 0.5, up: -0.2, ahead: -0.45, fingers: { x: 0, y: -1, z: -0.2 }, palm: { x: -1, y: 0, z: 0 },
    },
  } as const satisfies Record<string, IHandPlace>;

  /** Folded arms. The numbers are authored choices. */
  export const CROSSED_ARMS = {
    /** Closed off: high and tight, the shoulders up, the hips drawn back. */
    defensive: {
      fold: "tucked", tuck: 0.35, approach: 0.35, hold: 2.5, uncross: 0.3, retract: 0.55,
      body: {
        shift: { hipHalfWidths: 0.35, azimuth: 180 }, face: CARRIAGE_FACES.scowling,
        angles: { chest: [6, 0, 0], leftShoulder: [6, 10, 0], rightShoulder: [6, 10, 0], head: [5, 0, 0] },
      },
    },

    /** At ease with oneself: the chest out, the chin level. */
    confident: {
      fold: "loose", tuck: 0.45, approach: 0.45, hold: 2.5, uncross: 0.4, retract: 0.65,
      body: {
        face: CARRIAGE_FACES.smirk,
        angles: { chest: [-6, 0, 0], leftShoulder: [-4, 0, 0], rightShoulder: [-4, 0, 0], head: [-3, 0, 0] },
      },
    },

    /** Cold: the hands deep under the arms, the whole back round and shivering. */
    cold: {
      fold: "armpits", tuck: 0.35, approach: 0.35, hold: 2.5, uncross: 0.35, retract: 0.6,
      body: {
        face: CARRIAGE_FACES.freezing,
        angles: { chest: [14, 0, 0], leftShoulder: [10, 14, 0], rightShoulder: [10, 14, 0], head: [10, 0, 0] },
      },
      swings: [{ angles: { chest: [1.2, 0, 0.6], head: [0.8, 0, 0] }, repeat: { perMinute: 430, opposite: true } }],
    },
  } as const satisfies Record<string, Omit<ICrossedArms, "topArm">>;

  /**
   * Plant the hands on the hips.
   *
   * @param props The way the thumbs point, the elbows, the times, the feet and the
   *   bearing. Without `retract` the hands stay to the action's end.
   * @returns The play. The hands are on the hips from `stroke` to `strokeLeave`.
   */
  export function handsOnHips(props: IHandsOnHips): IAutoMovieMotionHumanPlay {
    return akimbo("handsOnHips", props);
  }

  /** The parameters of {@link handsOnHips}. */
  export interface IHandsOnHips extends IStance {
    /** Where the thumbs point: `back` with the fingers ahead, or `ahead` with the fingers over the back of the hips. */
    readonly thumbs: "back" | "ahead";

    /** Where the elbows point from the shoulders, in upper arm lengths out to the side and ahead. */
    readonly elbows: { readonly out: number; readonly ahead: number };
  }

  /** Hands on the hips. The numbers are authored choices. */
  export const HANDS_ON_HIPS = {
    /** Ready to deal with it. */
    assertive: {
      thumbs: "back", elbows: { out: 1, ahead: 0 }, approach: 0.5, hold: 2.2, retract: 0.6,
      body: {
        face: GESTURE_FACES.determined,
        angles: { chest: [-6, 0, 0], leftShoulder: [-6, 0, 0], rightShoulder: [-6, 0, 0], head: [-4, 0, 0] },
      },
    },

    /** Out of patience: one long sigh. The author names the hip that juts. */
    exasperated: {
      thumbs: "back", elbows: { out: 1, ahead: 0.2 }, approach: 0.45, hold: 2.4, retract: 0.6,
      body: { face: GESTURE_FACES.exasperated, angles: { head: [-6, 6, 0] } },
      swings: [{
        angles: { chest: [-5, 0, 0], leftShoulder: [0, 7, 0], rightShoulder: [0, 7, 0] }, repeat: { count: 1 },
      }],
    },

    /** Spent: bent over the hips and breathing hard. */
    catchingBreath: {
      thumbs: "ahead", elbows: { out: 1, ahead: -0.4 }, approach: 0.5, hold: 4, retract: 0.8,
      body: { lean: 28, face: CARRIAGE_FACES.panting, angles: { chest: [8, 0, 0], head: [-8, 0, 0] } },
      swings: [{
        angles: { chest: [-6, 0, 0], leftShoulder: [0, 6, 0], rightShoulder: [0, 6, 0] }, repeat: { perMinute: 45 },
      }],
    },
  } as const satisfies Record<string, IHandsOnHips>;

  /**
   * Boast with the hands on the hips, the feet set wide and the chest out.
   *
   * @param props The step, the way the thumbs point, the elbows, the times and the
   *   bearing. Without `retract` the stance stays to the action's end.
   * @returns The play. The foot leaves at `loaded` and lands with the hands at
   *   `stroke`; it goes back from `released`.
   */
  export function boastAkimbo(props: IBoastAkimbo): IAutoMovieMotionHumanPlay {
    return akimbo("boastAkimbo", props);
  }

  /** The parameters of {@link boastAkimbo}. */
  export interface IBoastAkimbo extends IHandsOnHips {
    /** The foot that is set out, for a wide stand. */
    readonly feet: IStance.IFeet & { readonly step: IStance.IStep };
  }

  /** A boast. The numbers are authored choices. */
  export const BOAST_AKIMBO = {
    thumbs: "back",
    elbows: { out: 1, ahead: 0 },
    feet: { step: { side: "left", out: 0.9, lift: 0.04, load: 0.35 } },
    approach: 0.5,
    hold: 2.5,
    retract: 0.6,
    body: {
      face: GESTURE_FACES.grin,
      angles: {
        chest: [-12, 0, 0],
        leftShoulder: [-10, 0, 0],
        rightShoulder: [-10, 0, 0],
        head: [-10, 0, 0],
      },
    },
    swings: [{ angles: { chest: [-3, 0, 0] }, repeat: { perMinute: 48 } }],
  } as const satisfies IBoastAkimbo;

  /**
   * Stand with the hands behind the back.
   *
   * The hands go down beside the hips and behind them before they meet, and come back
   * the same way.
   *
   * @param props The clasp, the hand that is on the outside, the times, the feet and
   *   the bearing. Without `retract` the hands stay to the action's end.
   * @returns The play. The hands are behind the hips at `passed`, joined from `stroke`
   *   to `strokeLeave` and apart again at `parted`.
   */
  export function handsBehindBack(
    props: IHandsBehindBack,
  ): IAutoMovieMotionHumanPlay {
    const { clasp, outer, pass, passing = PLACES.behindHip, retract } = props;
    const inner: AutoMovieHumanSide = other(outer);
    const wrist = { type: "site", site: sided("wrist", inner) } as const;
    return stancePlay({
      name: "handsBehindBack",
      stance: props,
      before: [
        {
          name: "passed",
          approach: pass,
          hands: SIDES.map((side) => ({ side, at: passing })),
        },
      ],
      hands: [
        {
          side: inner,
          surface: "handBack",
          touch: true,
          at: { type: "site", site: "lowerBack" },
        },
        clasp === "wrist"
          ? { side: outer, touch: true, at: wrist }
          : {
              side: outer,
              surface: "handBack",
              touch: true,
              at: { type: "site", site: sided("palm", inner) },
            },
      ],
      after: [
        {
          name: "parted",
          approach: pass,
          hands: SIDES.map((side) => ({ side, at: passing })),
        },
      ],
      more: clasp === "wrist"
        ? [
            AutoMovieMotionHumanHand.close<string>({
              side: outer,
              target: wrist,
              start: "stroke",
              ...(retract === undefined ? {} : { end: "strokeLeave" }),
            }),
          ]
        : [],
    });
  }

  /** The parameters of {@link handsBehindBack}. */
  export interface IHandsBehindBack extends IStance {
    /** The outer hand holds the other's `wrist`, or lies with its back in the other's `palm`. */
    readonly clasp: "wrist" | "palm";

    /** The hand farther from the back. */
    readonly outer: AutoMovieHumanSide;

    /**
     * Seconds of the way round the hips, before the hands meet and again after they part.
     *
     * @exclusiveMinimum 0
     */
    readonly pass: number;

    /** Where each hand is on that way; `PLACES.behindHip` when absent. */
    readonly passing?: IHandPlace;
  }

  /** Hands behind the back. The numbers are authored choices. */
  export const HANDS_BEHIND_BACK = {
    /** On a stroll: the chest open, the eyes wandering from side to side. */
    promenade: {
      clasp: "wrist", pass: 0.45, approach: 0.45, hold: 4, retract: 0.5,
      body: {
        face: CARRIAGE_FACES.content,
        angles: { chest: [-4, 0, 0], leftShoulder: [-5, 0, 0], rightShoulder: [-5, 0, 0] },
      },
      swings: [{ angles: { neck: [0, 0, 8], head: [0, 0, 14] }, repeat: { perMinute: 15, opposite: true } }],
    },

    /** At ease on parade: the feet apart, still. */
    paradeRest: {
      clasp: "palm", pass: 0.35, approach: 0.35, hold: 3, retract: 0.4,
      feet: { step: { side: "left", out: 0.8, lift: 0.05, load: 0.3 } },
      body: { angles: { chest: [-6, 0, 0], leftShoulder: [-8, 0, 0], rightShoulder: [-8, 0, 0], head: [-2, 0, 0] } },
    },
  } as const satisfies Record<string, Omit<IHandsBehindBack, "outer">>;

  /**
   * Fold the hands before the body, one on the back of the other.
   *
   * @param props The height, the hand on top, the rub, the times, the feet and the
   *   bearing. Without `retract` the hands stay to the action's end.
   * @returns The play. The hands are folded from `stroke` to `strokeLeave`.
   */
  export function claspedHandsFront(
    props: IClaspedHandsFront,
  ): IAutoMovieMotionHumanPlay {
    const { height, over, rub } = props;
    const under: AutoMovieHumanSide = other(over);
    const { swings = [] } = props;
    return stancePlay({
      name: "claspedHandsFront",
      stance: rub === undefined ? props : {
        ...props,
        // The upper thumb rubs across the lower hand.
        swings: [...swings, { angles: { [`${over}ThumbProximal`]: [rub.degrees, 0, 0] }, repeat: { perMinute: rub.perMinute } }],
      },
      hands: [
        { side: under, fingers: "clasped", at: typeof height === "string" ? FOLDED[height] : height },
        { side: over, fingers: "clasped", touch: true, at: { type: "site", site: sided("handBack", under) } },
      ],
    });
  }

  /** The parameters of {@link claspedHandsFront}. */
  export interface IClaspedHandsFront extends IStance {
    /** Where the hands lie: `low` below the belly, at the `waist`, or at a place of the caller's. */
    readonly height: keyof typeof FOLDED | IHandPlace;

    /** The hand on top. */
    readonly over: AutoMovieHumanSide;

    /** The degrees of a rub of the upper thumb and the rubs a minute; it lies still when absent. */
    readonly rub?: { readonly degrees: number; readonly perMinute: number };
  }

  /** The two usual places of folded hands. The numbers are authored choices. */
  export const FOLDED = {
    low: {
      from: { region: "abdomen" },
      out: 0,
      up: -0.4,
      ahead: 0.35,
      fingers: { x: -0.6, y: -0.8, z: 0.1 },
      palm: { x: 0, y: 0, z: -1 },
    },
    waist: {
      from: { region: "abdomen" },
      out: 0,
      up: 0.1,
      ahead: 0.5,
      fingers: { x: -1, y: 0.1, z: 0.2 },
      palm: { x: 0, y: -0.3, z: -1 },
    },
  } as const satisfies Record<string, IHandPlace>;

  /** Hands folded in front. The numbers are authored choices. */
  export const CLASPED_HANDS_FRONT = {
    /** On duty or at a ceremony. */
    formal: {
      height: "low", approach: 0.6, hold: 3, retract: 0.6,
      body: { angles: { chest: [-3, 0, 0], leftShoulder: [-3, 0, 0], rightShoulder: [-3, 0, 0] } },
    },

    /** Waiting for bad news. */
    nervous: {
      height: "waist", rub: { degrees: 14, perMinute: 100 }, approach: 0.45, hold: 3, retract: 0.5,
      body: {
        face: CARRIAGE_FACES.worried,
        angles: { chest: [6, 0, 0], leftShoulder: [5, 6, 0], rightShoulder: [5, 6, 0], head: [8, 0, 0] },
      },
    },
  } as const satisfies Record<string, Omit<IClaspedHandsFront, "over">>;

  /** Both palms on the hips, the elbows out. */
  function akimbo(
    name: string,
    props: IHandsOnHips,
  ): IAutoMovieMotionHumanPlay {
    const { thumbs, elbows } = props;
    return stancePlay({
      name,
      stance: props,
      hands: SIDES.map((side) => ({
        side,
        fingers: "eased",
        touch: true,
        at: hipCrest(side, thumbs),
      })),
      arms: {
        left: {
          elbow: AutoMovieMotionHumanBend.arm(
            "left",
            "hips",
            elbows.out,
            elbows.ahead,
          ),
        },
        right: {
          elbow: AutoMovieMotionHumanBend.arm(
            "right",
            "hips",
            elbows.out,
            elbows.ahead,
          ),
        },
      },
    });
  }
}
