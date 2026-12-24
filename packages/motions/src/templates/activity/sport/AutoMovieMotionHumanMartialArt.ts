import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanInterruptRow,
  IAutoMovieMotionHumanMartialArt,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionManner,
} from "@automovie/interface";

import { martialForm } from "../../../internal/sport/martialForm";
import { AutoMovieMotionHumanHand as Hand } from "../../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanBase as Base } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";

/** Solo forms entered from quiet standing and recovered on the original footprints. */
export namespace AutoMovieMotionHumanMartialArt {
  /** Lead sole destination, clearance in metres and timed changes of bearing in seconds. */
  export interface IStep {
    lead: AutoMovieHumanSide;
    target: IAutoMovieMotionFrameTarget;
    lift: number;
    shift: number;
    enter: number;
    ready: Key;
    exit: number;
    settle: number;
    manner?: IAutoMovieMotionManner;
    /** Seconds for a cut to standing or the next form from relax. */
    blend?: number;
  }

  export interface IBeat extends Key {
    /** Seconds from the preceding key. */
    seconds: number;
  }

  /** A form that brings its own feet, body and arms, for any performer. */
  export interface INamed {
    kind: IAutoMovieMotionHumanMartialArt.Kind;

    /** The foot that steps; the left one when absent. */
    lead?: AutoMovieHumanSide;

    /**
     * Seconds a horse, front or wing chun stance is held; 1 when absent.
     *
     * @exclusiveMinimum 0
     */
    hold?: number;

    /**
     * Punches of a choku-zuki series; 4 when absent.
     *
     * @minimum 1
     * @multipleOf 1
     */
    count?: number;

    /** The shape of both hands, in place of the form's own. */
    hands?: IAutoMovieMotionHumanHand.Shape;

    /** The pace, in place of the form's own; each part alone. */
    seconds?: martialForm.ISeconds;

    manner?: IAutoMovieMotionManner;

    /** Seconds for a cut to standing or the next form from relax. */
    blend?: number;

    /** Only a form of the author's own states its postures. */
    ready?: never;
  }

  /** A named form, or one whose feet and postures are the author's own. */
  export type IForm = INamed | IStaged;
  /** The two punch postures include the opposite fist's withdrawal to its chamber. */
  export type IStaged = IStep & (
    | { kind: Simple; hold: number; hands: IAutoMovieMotionHumanHand.Shape }
    | { kind: "chokuZuki"; count: number; extend: number; pause: number; left: Key; right: Key }
    | { kind: "taiChiPush"; push: number; draw: number; extended: Key }
    | { kind: Linked; hands: IAutoMovieMotionHumanHand.Shape; outward: IBeat; inward: IBeat }
  );

  /**
   * Play a solo martial form from a quiet stand and return to it.
   *
   * One foot steps to the stance, the arms take the form's guard, punches or push over
   * both planted soles, and the foot steps back to where it stood. A kind alone brings
   * the whole form, in shares of the performer; `ready` with its companions stages one
   * of the author's own.
   *
   * @param p The form, the foot that steps and the pace.
   * @returns The form, decided at `ready`. Another form may follow from `relax`.
   */
  export function martialArt(p: IForm): IAutoMovieMotionHumanPlay {
    const { lead = "left" } = p;
    const { phases, keys, target, heading, hands } = p.ready === undefined
      ? { heading: undefined, ...martialForm({
          kind: p.kind, lead, hold: p.hold ?? 1, count: p.count ?? 4,
          ...(p.hands === undefined ? {} : { hands: p.hands }), ...(p.seconds === undefined ? {} : { seconds: p.seconds }),
        }) }
      : { heading: undefined, target: p.target, ...staged(p) };
    const lift = p.ready === undefined ? {} : { lift: p.lift };
    const foot = { type: "foot", side: lead, point: "sole" } as const;
    const cut: IAutoMovieMotionHumanInterruptRow = {
      kind: "inertialize",
      window: { start: "relax", end: 1 },
      entry: 0,
      ...(p.blend === undefined ? {} : { blend: p.blend }),
    };
    return {
      name: "martialArt",
      law: {
        type: "human",
        timing: { type: "input" },
        base: { type: "input", name: "stance", operation: "support" },
        parts: [{ type: "inputs", name: "hands", over: ["base"] }],
        policy: { decisive: "ready" },
      },
      binding: {
        family: p.kind,
        timing: {
          phases,
          ...(p.manner === undefined ? {} : { manner: p.manner }),
        },
        ...(p.blend === undefined ? {} : { interrupts: { stand: [cut], martialArt: [cut] } }),
        operands: {
          stance: Base.support<string>({
            keys,
            ends: "standing",
            contacts: [
              {
                effector: {
                  type: "foot",
                  side: lead === "left" ? "right" : "left",
                  point: "sole",
                },
              },
              { effector: foot, end: "step", ...lift },
              {
                effector: foot,
                target,
                start: "ready",
                end: "relax",
                ...(heading === undefined ? {} : { heading }),
                ...lift,
              },
              {
                effector: foot,
                start: "returned",
                ...lift,
                target: {
                  type: "site",
                  site: lead === "left" ? "soleLeft" : "soleRight",
                },
              },
            ],
          }),
        },
        groups: { hands },
      },
    };
  }

  type Key = Omit<IAutoMovieMotionHumanBase.ISupportKey<string>, "time">;

  type Simple = "horseStance" | "frontStance" | "wingChunStance";

  type Linked = Exclude<IAutoMovieMotionHumanMartialArt.Kind, Simple | "chokuZuki" | "taiChiPush">;

  /** The clock, the keys and the hands of a form whose postures are the author's own. */
  function staged(
    p: IStaged,
  ): Pick<martialForm.IPlayed, "phases" | "keys" | "hands"> {
    const phases: IAutoMovieMotionHumanPhases.IPhase[] = [
      { name: "shift", length: p.shift, event: false },
      { name: "step", length: p.enter },
    ];
    const keys: IAutoMovieMotionHumanBase.ISupportKey<string>[] = [
      { ...p.ready, time: "ready" },
    ];
    if (p.kind === "chokuZuki") {
      for (const i of Array.from({ length: p.count }).keys()) {
        const stroke = `stroke${i + 1}`;
        const posture = i % 2 === 0 ? p.right : p.left;
        phases.push(
          { name: i === 0 ? "ready" : `draw${i}`, length: p.extend },
          { name: stroke, length: p.pause, still: true },
        );
        keys.push(
          { ...posture, time: stroke, stop: true },
          {
            ...posture,
            time: i + 1 === p.count ? "relax" : `draw${i + 1}`,
            stop: true,
          },
        );
      }
    } else if (p.kind === "taiChiPush") {
      phases.push(
        { name: "ready", length: p.push },
        { name: "stroke", length: p.draw },
      );
      keys.push(
        { ...p.extended, time: "stroke" },
        { ...p.ready, time: "relax" },
      );
    } else if ("hold" in p) {
      phases.push({ name: "ready", length: p.hold, still: true });
      keys.push({ ...p.ready, time: "relax" });
    } else {
      const { seconds: push, ...outward } = p.outward;
      const { seconds: draw, ...inward } = p.inward;
      phases.push(
        { name: "ready", length: push },
        { name: "stroke", length: draw },
      );
      keys.push({ ...outward, time: "stroke" }, { ...inward, time: "relax" });
    }
    phases.push(
      { name: "relax", length: p.exit },
      { name: "returned", length: p.settle },
    );
    keys.push({ time: "end", posture: "entered" });
    const shape = p.kind === "chokuZuki"
      ? "fist"
      : p.kind === "taiChiPush"
        ? "flat"
        : p.hands;
    return {
      phases,
      keys,
      hands: (["left", "right"] as const).map((side) =>
        Hand.shape({ side, shape, start: "start", end: "end" }),
      ),
    };
  }
}
