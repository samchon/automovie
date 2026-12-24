import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanFasten,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanReachTiming,
  IAutoMovieMotionHumanSideRule,
} from "@automovie/interface";

import { reachLength } from "../../../internal/play/reachLength";
import { AutoMovieMotionHumanHand } from "../../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanReach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";

/** Action templates for dressing. */
export namespace AutoMovieMotionHumanDressing {
  /**
   * Pinch the button or zip pull, drive its slider, then release and return.
   * The named hand or the performer's dominant hand leads both the measured
   * approach and the stroke. A supplied steady site braces the opposite hand.
   *
   * @see https://lyncs.ykkfastening.com/shop/pages/about_products_09.aspx
   * @mechanics delegated
   */
  export function fasten(
    p: IAutoMovieMotionHumanFasten & {
      /** Seconds or steady pace from entry to the fastener. Omit for compiler aimed timing. */
      approach?: IAutoMovieMotionHumanReachTiming;
      /** Seconds or steady pace to withdraw the hand after fastening. Omit for the performer's `style.transport`. */
      recover?: IAutoMovieMotionHumanReachTiming;
    },
  ): IAutoMovieMotionHumanPlay {
    const { hand, duration, approach, recover, ...fixture } = p;
    const by: IAutoMovieMotionHumanSideRule = {
      type: "dominant",
      limb: "hand",
    };
    const target = p.fastener.type === "button"
      ? p.fastener.button
      : p.fastener.pull[0];
    function stroke(side: AutoMovieHumanSide): IAutoMovieMotionHumanOperand {
      return AutoMovieMotionHumanHand.fasten<string>({
        ...fixture,
        side,
        start: "start",
        time: "stroke",
        holdEnd: "relax",
        end: "end",
      });
    }
    function length(
      type: "aimed" | "transport",
      authored: IAutoMovieMotionHumanReachTiming | undefined,
    ): IAutoMovieMotionHumanPhases.Length {
      if (typeof authored === "number") return authored;
      function travel(
        side: AutoMovieHumanSide,
      ): IAutoMovieMotionHumanPhases.Length {
        const reach = AutoMovieMotionHumanReach.travel({
          side,
          limb: side === "left" ? "leftArm" : "rightArm",
          target,
          effector: { type: "hand", side, surface: "wrist" },
        });
        return reachLength(
          authored,
          type === "aimed" ? { type, reach, target: 0 } : { type, reach },
        );
      }
      return hand === undefined
        ? { type: "sided", by, left: travel("left"), right: travel("right") }
        : travel(hand);
    }
    return {
      name: "fasten",
      law: {
        type: "human",
        timing: { type: "input" },
        base: AutoMovieMotionHumanBase.entered(),
        parts: [{ type: "inputs", name: "work", over: ["base"] }],
        policy: {
          decisive: "fastened",
          interrupts: {
            any: [
              {
                window: { start: "relax", end: 1 },
                kind: "inertialize",
                entry: 0,
              },
            ],
          },
        },
      },
      binding: {
        timing: {
          phases: [
            {
              name: "approach",
              length: length("aimed", approach),
              event: false,
            },
            { name: "stroke", length: duration },
            { name: "relax", length: length("transport", recover) },
          ],
          names: { stroke: "pinched", relax: "fastened" },
        },
        groups: {
          work: [
            hand === undefined
              ? AutoMovieMotionHumanReach.side(
                  by,
                  stroke("left"),
                  stroke("right"),
                )
              : stroke(hand),
          ],
        },
      },
    };
  }

  /** The fixed zipper's geometry, direction and authored phase lengths. */
  export interface ISeparatingZip
    extends Omit<
      IAutoMovieMotionHumanHand.ISeparatingZip,
      "phases" | "start" | "first" | "transfer" | "finish"
    > {
    /** Seconds to reach the first fastener. */
    approach: number;

    /** Seconds for the first slider to reach its stop. */
    firstStroke: number;

    /** Seconds for the second slider to reach its stop. */
    secondStroke: number;

    /** Seconds to hold the final pinches. */
    settle: number;
  }

  /**
   * Close or separate the two halves of a straight zipper on a fixed prop.
   *
   * On closing, `pinHeld` starts insertion, `pinSeated` starts the pull,
   * and `zipClosed` marks the closed stop. On opening, `pullHeld` starts
   * the pull, `pullReturned` starts extraction, and `pinRemoved` marks the
   * withdrawn stop. All phase lengths are authored in seconds.
   *
   * @mechanics delegated
   */
  export function separatingZip(p: ISeparatingZip): IAutoMovieMotionHumanPlay {
    const { approach, firstStroke, secondStroke, settle, ...fixture } = p;
    const closing = p.direction === "close";
    const first = closing ? "pinHeld" : "pullHeld";
    const transfer = closing ? "pinSeated" : "pullReturned";
    const finish = closing ? "zipClosed" : "pinRemoved";
    return {
      name: "separatingZip",
      law: {
        type: "human",
        timing: { type: "input" },
        base: AutoMovieMotionHumanBase.entered(),
        parts: [{ type: "inputs", name: "work", over: ["base"] }],
        policy: { decisive: finish },
      },
      binding: {
        timing: {
          phases: [
            { name: "approach", length: approach, fixed: true, event: false },
            { name: first, length: firstStroke, fixed: true },
            { name: transfer, length: secondStroke, fixed: true },
            { name: finish, length: settle, fixed: true },
          ],
        },
        groups: {
          work: [
            AutoMovieMotionHumanHand.separatingZip<string>({
              ...fixture,
              start: "start",
              first,
              transfer,
              finish,
            }),
          ],
        },
      },
    };
  }
}
