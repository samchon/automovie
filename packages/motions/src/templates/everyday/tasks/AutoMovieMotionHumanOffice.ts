import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanEffectorHand,
  IAutoMovieMotionHumanPhasesAimed,
  IAutoMovieMotionHumanPlay,
  IAutoMoviePropRef,
} from "@automovie/interface";

import { AutoMovieMotionHumanGrip } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanReach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";

/**
 * Work at a desk with office devices.
 *
 * Each act is a play over the entered posture, sitting or standing. It names the
 * sites the hands use and what happens there. The engine finds the reach, the
 * grip, the arc of a lid and the time a hand takes to arrive. Where the eyes
 * look, the face and the manner are changes of the play.
 *
 * @example
 *   Open a laptop, with the eyes going to the display as it turns.
 *   ```ts
 *   AutoMovieMotionHumanChain.modify(
 *     AutoMovieMotionHumanOffice.openCloseLaptop({
 *       laptop: "laptop",
 *       hand: "right",
 *       steady: "palmRestSteady",
 *       gripClosed: 0.14,
 *       turn: 1.2,
 *       move: AutoMovieMotionHumanOffice.LIDS.open,
 *     }),
 *     {
 *       gaze: {
 *         target: { type: "site", entity: "laptop", site: "screen" },
 *         recruit: "head", start: "turnStart", end: "end",
 *       },
 *     },
 *   );
 *   ```
 */
export namespace AutoMovieMotionHumanOffice {
  /**
   * Open or shut a laptop: one hand pinches the lid's edge and turns it on its
   * hinge while the other palm rests on the deck, then both hands return.
   *
   * @param props The laptop, the hand on the lid, where the other palm rests and
   *   how far the lid turns.
   * @returns The play. The lid is held from `lidHeld`, turns from `turnStart` and
   *   has turned at `lidTurned`, where both hands let go.
   */
  export function openCloseLaptop(props: IOpenCloseLaptop): IAutoMovieMotionHumanPlay {
    const { laptop, hand, steady, gripClosed, turn, move } = props;
    const other: AutoMovieHumanSide = hand === "right" ? "left" : "right";
    const lid: IAutoMovieMotionFrameTargetSite = { type: "site", entity: laptop, site: "lidGrip" };
    const pinch: IAutoMovieMotionHumanEffectorHand = { type: "hand", side: hand, surface: "grip" };
    const reach: IAutoMovieMotionHumanPhasesAimed = {
      type: "aimed",
      reach: { type: "effector", limb: hand === "right" ? "rightArm" : "leftArm", side: hand, target: lid, effector: pinch },
      target: { type: "grip", target: lid, side: hand, mechanism: "swing" },
    };
    return {
      name: "openCloseLaptop",
      law: {
        type: "human",
        timing: { type: "input" },
        base: { type: "entered", props: {} },
        parts: [{ type: "inputs", name: "work", over: ["base"] }],
        policy: { family: "operate", decisive: "lidTurned" },
      },
      binding: {
        timing: {
          phases: [
            { name: "approach", length: reach, event: false },
            { name: "lidHeld", length: gripClosed, still: true },
            { name: "turnStart", length: turn },
            { name: "lidTurned", length: reach },
          ],
        },
        groups: {
          work: [
            AutoMovieMotionHumanGrip.drive({
              target: lid,
              effector: pinch,
              // The hinge turns forward as the lid comes down.
              mechanism: { type: "swing", angle: move.type === "open" ? -move.angle : "forwardStop" },
              time: "lidHeld",
              driveStart: "turnStart",
              holdEnd: "lidTurned",
              release: "lidTurned",
              end: "end",
            }),
            AutoMovieMotionHumanReach.arm({
              side: other,
              stages: [{
                type: "goal",
                start: "lidHeld",
                end: "lidTurned",
                touch: true,
                goal: {
                  effector: { type: "hand", side: other, surface: "palm" },
                  target: { type: "site", entity: laptop, site: steady },
                  align: "contact",
                },
              }],
              back: "end",
            }),
          ],
        },
      },
    };
  }

  /** The parameters of {@link openCloseLaptop}. */
  export interface IOpenCloseLaptop {
    /** The laptop. It rests on a desk and has a `lidGrip` site on its lid. */
    laptop: IAutoMoviePropRef<"lidGrip">;

    /** The hand that turns the lid. The other one steadies the deck. */
    hand: AutoMovieHumanSide;

    /** The laptop's site under the steadying palm, such as `palmRestSteady`. */
    steady: string;

    /**
     * Seconds to close the hand on the lid before it turns.
     *
     * @exclusiveMinimum 0
     */
    gripClosed: number;

    /**
     * Seconds the lid turns.
     *
     * @exclusiveMinimum 0
     */
    turn: number;

    /** Which way the lid turns, and how far. */
    move: ILidMove;
  }

  /** A turn of a laptop's lid. */
  export type ILidMove = ILidOpen | ILidClose;

  /** The lid turns up and back. */
  export interface ILidOpen {
    /** The variant's tag. */
    type: "open";

    /**
     * Degrees the lid turns from where it stands. From a shut laptop it is the
     * angle between the display and the deck. A turn past the hinge's end is
     * refused.
     *
     * @exclusiveMinimum 0
     */
    angle: number;
  }

  /** The lid turns down until it lies on the deck. */
  export interface ILidClose {
    /** The variant's tag. */
    type: "close";
  }

  /** Turns of a lid by what they are for. The angle is an authored choice. */
  export const LIDS = {
    /** From shut to a display that faces a person sitting upright. */
    open: { type: "open", angle: 110 },

    /** Shut. */
    close: { type: "close" },
  } as const satisfies Record<string, ILidMove>;
}
