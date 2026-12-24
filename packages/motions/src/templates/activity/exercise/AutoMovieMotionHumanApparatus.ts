import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetOffset,
  IAutoMovieMotionFrameTargetRoot,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBaseClimbHands,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanFlightRebound,
  IAutoMovieMotionHumanLieDown,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanRopeTraverseRope,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanFlight } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight";

/** Gymnastics actions on staged apparatus. */
export namespace AutoMovieMotionHumanApparatus {
  /** Apparatus that can carry a bilateral hold. */
  export type Apparatus = keyof typeof APPARATUS;

  /** How two hands or two feet hold on to a thing: gripped, borne on the palms, or stood on. */
  export type IHeld =
    | {
        /** Both hands hold it. */
        readonly limb: "hand";

        /** The fingers close round it and the body hangs, or the palms bear the body on it. */
        readonly contact: "grip" | "bear";
      }
    | {
        /** Both feet stand on it. */
        readonly limb: "foot";
        readonly contact: "bear";
      };

  /** How each apparatus is held. A thing without a row, such as a branch, states its own. */
  export const APPARATUS = {
    bar: { limb: "hand", contact: "grip" },
    rings: { limb: "hand", contact: "grip" },
    pommel: { limb: "hand", contact: "bear" },
    beam: { limb: "foot", contact: "bear" },
  } as const satisfies Readonly<Record<string, IHeld>>;

  /** A contact site on a named piece of apparatus. */
  export interface ISite extends IAutoMovieMotionFrameTargetSite {
    /** The apparatus's scene subject. */
    entity: string;
  }

  /** A site or a material offset, such as a hand's place along a bar. */
  export type Target = ISite | IAutoMovieMotionFrameTargetOffset<ISite>;

  /** Stage a fixed apparatus hold near the performer's entry posture. */
  export interface IHold {
    /** The apparatus by its name, or how the hands or the feet hold a thing of the author's own. */
    apparatus: Apparatus | IHeld;

    /** The left hand or foot's contact in the fixture's frame. */
    left: Target;

    /** The right hand or foot's contact in the fixture's frame. */
    right: Target;

    /**
     * Seconds to settle onto both contacts.
     *
     * @exclusiveMinimum 0
     */
    approach: number;

    /**
     * Seconds to retain the contacts.
     *
     * @exclusiveMinimum 0
     */
    hold: number;

    /** The posture held where the contacts allow it. The entry's when absent. */
    prefer?: IAutoMovieMotionHumanLieDown.IPose;

    /**
     * Keep existing grips borne from entry instead of landing them at `supported`. Palms
     * and feet that do not grip land there in any case.
     */
    entry?: "hanging";
  }

  /** A body hanging on an entered grip or two co-axial grips. */
  export interface ISwing {
    /** The existing hand contacts on the fixed horizontal hinge. */
    grips: readonly [IGrip, ...IGrip[]];

    /**
     * The entry's angle from bottom, in degrees, between 0 and 180 exclusive.
     *
     * @exclusiveMinimum 0
     * @exclusiveMaximum 180
     */
    amplitude: number;

    /**
     * Seconds displayed from the opening turning point, positive and finite.
     *
     * @exclusiveMinimum 0
     */
    seconds: number;
  }

  /** A trampoline bed and the bouncing on it. */
  export interface ITrampolineBounce extends Omit<
    IAutoMovieMotionHumanFlightRebound,
    "type"
  > {
    /** Seconds to blend into the next supported action. */
    blend: number;

    /** The bed's surface at rest: origin on it under the feet, +Y up. */
    bed: IAutoMovieMotionFrameTargetRoot & {
      /** The bed's scene subject. */
      entity: string;
    };

    /** The bed's spring. */
    stiffness: Omit<IAutoMovieMotionHumanFlight.IBedSpring, "type">;

    /**
     * Whole flights.
     *
     * @minimum 1
     * @multipleOf 1
     */
    count: number;

    /** Seconds through the last landing and settlement. */
    seconds: number;
  }

  /** An entered rope, the landing and the second the hands let go. */
  export interface IRopeSwing {
    /** Seconds to blend into the next supported action. */
    blend: number;

    /** The rope's anchor, its pivot. */
    anchor: IAutoMovieMotionFrameTarget;

    /** Where the body lands: origin on the landing surface, +Y up. */
    landing: IAutoMovieMotionFrameTarget;

    /** The rope's line both hands hold. */
    rope: IAutoMovieMotionFrameTargetSite;

    /** Seconds from entry to letting go. */
    release: number;

    /** Seconds from entry through the landing settlement. */
    seconds: number;
  }

  /** A hanging traverse between fixed named holds. */
  export interface IRopeTraverse extends Pick<
    IAutoMovieMotionHumanBaseClimbHands,
    "body"
  > {
    /** Take these holds in order, starting with the one already gripped. */
    holds: readonly [ISite, ISite, ...ISite[]];

    /** Seconds through the last transfer. */
    seconds: number;

    /** Seconds to retain the last grip after the transfer. */
    hold?: number;
  }

  /** A fixed rope, its level bar affordance and signed travel in metres. */
  export interface IMonkeyTraverse extends Omit<
    IAutoMovieMotionHumanRopeTraverseRope,
    "kind" | "style"
  > {
    /** Begin from a completed hanging course on this bar. Omit to mount from standing. */
    entry?: IAutoMovieMotionHumanBase.IHookedTraverseContinuation["entry"];

    /** Signed metres from the standing root's projection or the entered leading grip. */
    along: number;
  }

  /** One hand's entered grip on the apparatus. */
  export interface IGrip {
    /** The hand that bears on the grip. */
    side: "left" | "right";

    /** The grip site, with +X along the hinge for a one-handed swing. */
    target: ISite;
  }

  /**
   * Settle onto two fixed gymnastics contacts and retain them.
   *
   * Stage the body close to the supported posture before entry. Choose two
   * overhead grips for `bar` or `rings`, two palm supports for `pommel`, or
   * two planted feet along the top of a `beam`. For still rings, stage each
   * ring's grip at its settled position. For pommel support, stage the legs
   * clear of the horse. A branch, a trapeze or a rung states how it is held:
   * `{ limb: "hand", contact: "grip" }`.
   *
   * Both contacts start at `supported`, the decisive instant, and remain at
   * `held`, the end. Cuts at the end keep the grips, or the stance foot of a
   * body that stands. A support on the palms must finish before the next act.
   * Skill and seed leave the two durations unchanged.
   *
   * @param props The occurrence, with the apparatus sites and hold clock.
   * @returns The hold, ending hanging from grips and standing on the feet.
   */
  export function hold(props: IHold): IAutoMovieMotionHumanPlay {
    const { apparatus, left, right, prefer, approach, hold, entry } = props;
    const { limb, contact }: IHeld = typeof apparatus === "string"
      ? APPARATUS[apparatus]
      : apparatus;
    const grips: boolean = contact === "grip";
    const stands: boolean = limb === "foot";
    const entered: boolean = entry === "hanging" && grips;
    return {
      name: "hold",
      law: {
        type: "human",
        timing: { type: "input" },
        base: { type: "input", name: "hold", operation: "support" },
        parts: [],
        policy: {
          decisive: "supported",
          interrupts: !grips && !stands ? {} : {
            any: [{
              window: { start: "held", end: 1 }, kind: "inertialize", entry: 0,
              keep: [stands ? "stanceFoot" : "grip"],
            }],
          },
        },
      },
      binding: {
        timing: { phases: [
          { name: "approach", length: approach, fixed: true, event: false },
          { name: "supported", length: hold, fixed: true },
          { name: "held", length: 0 },
        ] },
        operands: {
          hold: AutoMovieMotionHumanBase.support<"supported">({
            contacts: (["left", "right"] as const).map((side) => ({
              effector: { type: limb, side },
              target: side === "left" ? left : right,
              kind: contact,
              ...(entered ? {} : { start: "supported" }),
            })),
            ...(prefer === undefined ? {} : {
              keys: [{ time: "supported", posture: { ...prefer, yaw: 0, lift: 0 } }],
            }),
            balance: "free",
            ...(grips ? { ends: "hanging" } : stands ? { ends: "standing" } : {}),
          }),
        },
      },
    };
  }

  /**
   * Swing beneath stationary horizontal grips and keep holding them.
   *
   * Enter hanging from the high bar or fixed trapeze bar, with the body at the
   * initial turning point. The swing holds the entry's shape and emits
   * `bottom1`, `bottom2` and so on for each crossing. A cut at the end keeps the
   * grips.
   *
   * @param props The occurrence with its entered grips and displayed window.
   * @returns The swing, ending hanging.
   */
  export function swing(props: ISwing): IAutoMovieMotionHumanPlay {
    return {
      name: "swing",
      law: {
        type: "human",
        timing: { type: "input" },
        base: { type: "input", name: "swing", operation: "swing" },
        parts: [],
        policy: {
          interrupts: {
            any: [
              {
                window: { start: 1, end: 1 },
                kind: "inertialize",
                entry: 0,
                keep: ["grip"],
              },
            ],
          },
        },
      },
      binding: {
        timing: {
          phases: [
            { name: "swing", length: props.seconds, fixed: true, event: false },
          ],
        },
        operands: {
          swing: AutoMovieMotionHumanBase.swing({
            start: "start",
            end: "end",
            amplitude: props.amplitude,
            holds: props.grips.map(({ side, target }) => ({
              effector: { type: "hand", side },
              target,
              kind: "grip",
            })),
          }),
        },
      },
    };
  }

  /**
   * Bounce on a trampoline bed and settle on it.
   *
   * Enter with both feet at the rest height. The apexes build up to `apex` and
   * then hold. `relax`, the decisive end, opens the next bout or a stand.
   *
   * @param props The occurrence, trampoline and authored bounce window.
   * @returns The bounces and the stand on the moving bed.
   */
  export function trampolineBounce(
    props: ITrampolineBounce,
  ): IAutoMovieMotionHumanPlay {
    const { seconds, blend, ...bounce } = props;
    return {
      name: "trampolineBounce",
      law: {
        type: "human",
        timing: { type: "input" },
        base: { type: "input", name: "bounce", operation: "flightBounce" },
        parts: [],
        policy: {
          family: "trampolineBounce",
          decisive: "relax",
          interrupts: {
            stand: [
              {
                window: { start: "relax", end: 1 },
                kind: "inertialize",
                entry: 0,
                blend,
                keep: ["stanceFoot"],
              },
            ],
            trampolineBounce: [
              {
                window: { start: "relax", end: 1 },
                kind: "inertialize",
                entry: 0,
                blend,
                keep: ["stanceFoot"],
              },
            ],
          },
        },
      },
      binding: {
        timing: {
          phases: [
            { name: "bounce", length: seconds, fixed: true, event: false },
          ],
          names: { end: "relax" },
        },
        operands: {
          bounce: AutoMovieMotionHumanFlight.bounce({
            ...bounce,
            start: "start",
            end: "end",
          }),
        },
      },
    };
  }

  /**
   * Swing from both entered rope grips, let go and land.
   *
   * The body flies on with the velocity it has at `release`, the decisive
   * instant. `relax` opens a stand once the feet have settled on the landing.
   *
   * @param props The occurrence, entered rope, landing and authored clock.
   * @returns The swing, the flight and the planted landing.
   */
  export function ropeSwing(props: IRopeSwing): IAutoMovieMotionHumanPlay {
    const { anchor, landing, rope, release, seconds, blend } = props;
    const flight = AutoMovieMotionHumanFlight.arc({
      start: "release",
      end: "land",
      launch: { type: "carried" },
      land: landing,
      landing: "feet",
    });
    return {
      name: "ropeSwing",
      law: {
        type: "human",
        timing: { type: "input" },
        base: { type: "input", name: "swing", operation: "swing" },
        parts: [
          {
            type: "input",
            name: "flight",
            operation: "flight",
            over: ["base"],
            as: "air",
          },
          {
            type: "input",
            name: "land",
            operation: "flightLand",
            over: ["base", "air"],
          },
        ],
        policy: {
          family: "ropeSwing",
          decisive: "release",
          interrupts: {
            stand: [
              {
                window: { start: "relax", end: 1 },
                kind: "inertialize",
                entry: 0,
                blend,
                keep: ["stanceFoot"],
              },
            ],
          },
        },
      },
      binding: {
        timing: {
          phases: [
            { name: "swing", length: release, fixed: true, event: false },
            {
              name: "release",
              length: { type: "operation", operation: flight },
            },
            {
              name: "land",
              length: { type: "at", time: seconds },
              event: false,
            },
          ],
          names: { end: "relax" },
        },
        operands: {
          swing: AutoMovieMotionHumanBase.swing({
            pivot: anchor,
            holds: (["left", "right"] as const).map((side) => ({
              effector: { type: "hand", side },
              target: rope,
              kind: "grip",
            })),
            amplitude: "entered",
            start: "start",
            end: "release",
            release: true,
          }),
          flight,
          land: AutoMovieMotionHumanFlight.land({
            time: "land",
            end: "end",
            feet: "both",
          }),
        },
      },
    };
  }

  /**
   * Traverse a fixed rope or bar from a single entered grip.
   *
   * Enter hanging with the other hand free. Each hand lets go as the other
   * grasps. `settle` marks the last transfer, and the final hand keeps its grip
   * into the next traverse.
   *
   * @param props The hanging entry, named holds and authored clock.
   * @returns The traverse, ending hanging.
   */
  export function ropeTraverse(
    props: IRopeTraverse,
  ): IAutoMovieMotionHumanPlay {
    const { holds, body, seconds, hold } = props;
    return {
      name: "ropeTraverse",
      law: {
        type: "human",
        timing: { type: "input" },
        base: { type: "input", name: "course", operation: "climb" },
        parts: [],
        policy: {
          family: "ropeTraverse",
          decisive: "settle",
          interrupts: {
            ropeTraverse: [
              {
                window: { start: "settle", end: 1 },
                kind: "inertialize",
                entry: 0,
                keep: ["grip"],
              },
            ],
          },
        },
      },
      binding: {
        timing: {
          phases: [
            { name: "traverse", length: seconds, fixed: true, event: false },
            { name: "settle", length: hold ?? 0, fixed: true },
          ],
        },
        operands: {
          course: AutoMovieMotionHumanBase.climb({
            route: { type: "hands", holds, body },
            start: "start",
            end: "settle",
          }),
        },
      },
    };
  }

  /**
   * Mount and cross a fixed level rope with alternating hand grips and foot hooks.
   *
   * Stage the performer standing at rest just beneath and facing across the
   * rope, with both feet on the ground and both hands free. The rope is a fixed
   * prop with a level `bar` affordance. Give `along` in metres from the entered
   * root's projection on the bar, along its signed +X axis.
   *
   * Set `entry: "hanging"` to continue from the preceding course on the same
   * bar, with both grips and foot hooks still in place. `along` then starts at
   * the entered leading grip and keeps the direction of travel.
   *
   * When mounting, the performer takes both grips, leaves the ground and hooks
   * one foot at a time. One hand advances while the other hand and both feet
   * hold, then the feet advance separately. All four contacts remain at the end.
   *
   * @param props The staged entry, fixed rope and requested travel.
   * @returns The crossing, ending hanging.
   */
  export function monkeyTraverse(
    props: IMonkeyTraverse,
  ): IAutoMovieMotionHumanPlay {
    const { clock, operation } = AutoMovieMotionHumanBase.prepareRopeTraverse({
      ...props,
      kind: "traverse",
      style: "monkey",
    });
    return {
      name: "monkeyTraverse",
      law: {
        type: "human",
        timing: { type: "input" },
        base: { type: "input", name: "course", operation: "climb" },
        parts: [],
        policy: {},
      },
      binding: { timing: clock, operands: { course: operation } },
    };
  }
}
