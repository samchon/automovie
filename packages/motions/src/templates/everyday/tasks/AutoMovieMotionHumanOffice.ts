import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanEffectorHand,
  IAutoMovieMotionHumanEffectorHeld,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPhasesAimed,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanTemplateParams,
  IAutoMovieVector3,
} from "@automovie/interface";

import { besides } from "../../../internal/gesture/besides";
import { heldDrive } from "../../../internal/play/heldDrive";
import { reachLength } from "../../../internal/play/reachLength";
import { sided } from "../../../internal/social-act/sided";
import type { IWorkBeat } from "../../../internal/work/IWorkBeat";
import { drawnMarks } from "../../../internal/work/drawnMarks";
import { handWay } from "../../../internal/work/handWay";
import { mouseBeat } from "../../../internal/work/mouseBeat";
import { trackpadBeat } from "../../../internal/work/trackpadBeat";
import { workPlay } from "../../../internal/work/workPlay";
import { AutoMovieMotionHumanCustody } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanGrip } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanMechanism } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanMechanism";
import { AutoMovieMotionHumanLook } from "../../../primitives/human/authoring/gaze/AutoMovieMotionHumanLook";
import { AutoMovieMotionHumanHand } from "../../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPose } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanPose";
import { AutoMovieMotionHumanReach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanSide } from "../../../primitives/human/body/AutoMovieMotionHumanSide";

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
  export function openCloseLaptop(
    props: IOpenCloseLaptop,
  ): IAutoMovieMotionHumanPlay {
    const { laptop, hand, edge = "lidGrip", steady, gripClosed, turn, move } = props;
    const other: AutoMovieHumanSide = hand === "right" ? "left" : "right";
    const lid: IAutoMovieMotionFrameTargetSite = {
      type: "site",
      entity: laptop,
      site: edge,
    };
    const pinch: IAutoMovieMotionHumanEffectorHand = {
      type: "hand",
      side: hand,
      surface: "grip",
    };
    const reach: IAutoMovieMotionHumanPhasesAimed = {
      type: "aimed",
      reach: {
        type: "effector",
        limb: hand === "right" ? "rightArm" : "leftArm",
        side: hand,
        target: lid,
        effector: pinch,
      },
      target: { type: "grip", target: lid, side: hand, mechanism: "swing" },
    };
    return {
      name: "openCloseLaptop",
      law: {
        type: "human",
        timing: { type: "input" },
        base: AutoMovieMotionHumanBase.entered(),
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
              // The hinge counts how far the lid stands open, and rests shut.
              mechanism: { type: "swing", angle: move.type === "open" ? move.angle : "rest" },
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
    /** The laptop. It rests on a desk. */
    laptop: string;

    /** The hand that turns the lid. The other one steadies the deck. */
    hand: AutoMovieHumanSide;

    /** The pinched site on the edge of the lid, which rides its hinge; `lidGrip`, that of the archetypes' laptop, when absent. */
    edge?: string;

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

  /** The parameters of {@link mouseAndKeyboardWorkflow}. */
  export interface IWorkflow extends IAutoMovieMotionHumanTemplateParams {
    /**
     * What is done, in order.
     *
     * @minItems 1
     */
    readonly beats: readonly IDeskBeat[];
  }

  /** One stretch of work at a computer. */
  export type IDeskBeat = ITypeBeat | mouseBeat.IMouse | trackpadBeat.ITrackpad | IPauseBeat;

  /** Type a text with both hands. */
  export interface ITypeBeat {
    readonly type: "type";

    /** The stem of the published instants, unique in the work. */
    readonly name: string;

    /** The keyboard or the laptop. */
    readonly keyboard: string;

    /** Lower-case characters of US QWERTY keys and spaces. */
    readonly text: string;
  }

  /** Read what is on the display. The body is there from `<name>Held` to `<name>Left`. */
  export interface IPauseBeat {
    readonly type: "pause";

    /** The stem of the published instants, unique in the work. */
    readonly name: string;

    /**
     * Seconds the body comes in, and again goes back.
     *
     * @exclusiveMinimum 0
     */
    readonly settle: number;

    /**
     * Seconds it stays.
     *
     * @exclusiveMinimum 0
     */
    readonly hold: number;

    /** What the head and the trunk add meanwhile, such as a small lean ahead. */
    readonly body: besides.IBody;
  }

  /**
   * Work at a computer: type, use the mouse or the trackpad, and read.
   *
   * Every beat after the first opens at the `<name>Done` of the one before it.
   *
   * @param props The beats.
   * @returns The play, over the posture the performer sits or stands in.
   */
  export function mouseAndKeyboardWorkflow(
    props: IWorkflow,
  ): IAutoMovieMotionHumanPlay {
    const { beats } = props;
    return worked(
      "mouseAndKeyboardWorkflow",
      props,
      beats.map((beat, i) => {
        const from: string = i === 0 ? "start" : `${beats[i - 1]!.name}Done`;
        const after: string = i === beats.length - 1
          ? "end"
          : `${beat.name}Done`;
        switch (beat.type) {
          case "mouse":
            return mouseBeat(beat, from, after);
          case "trackpad":
            return trackpadBeat(beat, from, after);
          case "type": {
            const operation = AutoMovieMotionHumanHand.type<string>({
              keyboard: beat.keyboard,
              text: beat.text,
              start: from,
            });
            return {
              phases: [
                {
                  name: from,
                  length: { type: "operation", operation },
                  fixed: true,
                },
              ],
              operations: [operation],
            };
          }
          case "pause": {
            const reached: string = `${beat.name}Held`;
            const leave: string = `${beat.name}Left`;
            return {
              phases: [
                { name: from, length: beat.settle },
                { name: reached, length: beat.hold },
                { name: leave, length: beat.settle },
              ],
              operations: besides({
                ...beat.body,
                start: from,
                reached,
                leave,
                end: after,
              }),
            };
          }
        }
      }),
    );
  }

  /** The parameters of {@link sketchAndFlipNotebook}. */
  export interface ISketch
    extends
      IAutoMovieMotionHumanTemplateParams,
      Omit<drawnMarks.IDrawing, "tool"> {
    /** The pen, pencil or stylus that `hand` holds as the action is entered. */
    readonly pen: string;

    /** The other hand flat on the margin while the pen draws. */
    readonly anchor: IAutoMovieMotionFrameTarget;

    /** The pen's button pressed before; the pen is ready when absent. */
    readonly click?: IClickPen;

    /** A leaf turned after the drawing; none when absent. */
    readonly flip?: IFlip;
  }

  /** Press the button at the end of a pen with the thumb of the hand that holds it. */
  export interface IClickPen {
    /** The button's site and joint. */
    readonly button: string;

    /**
     * Metres it goes down.
     *
     * @exclusiveMinimum 0
     */
    readonly travel: number;

    /**
     * Seconds down, and again up.
     *
     * @exclusiveMinimum 0
     */
    readonly press: number;

    /**
     * Seconds the button stays down.
     *
     * @exclusiveMinimum 0
     */
    readonly hold: number;
  }

  /** Turn a leaf by its free edge. */
  export interface IFlip {
    /** The book or notebook. */
    readonly book: string;

    /** The free edge that is pinched, which rides the hinge of the leaf; `page-edge`, that of the archetypes' notebook, when absent. */
    readonly site?: string;

    /** The hand that turns it. */
    readonly hand: AutoMovieHumanSide;

    /** Degrees the leaf turns about its hinge. */
    readonly degrees: number;

    /**
     * Seconds until the edge is pinched.
     *
     * @exclusiveMinimum 0
     */
    readonly pinch: number;

    /**
     * Seconds of the turn.
     *
     * @exclusiveMinimum 0
     */
    readonly turn: number;

    /**
     * Seconds until the hand is back.
     *
     * @exclusiveMinimum 0
     */
    readonly withdraw: number;
  }

  /**
   * Write or draw in a notebook while the other hand holds the page still.
   *
   * It publishes `clicked`, `marks` as the point meets the page,
   * `lifted` as it leaves, and `pageHeld` and `pageTurned`. The other palm lies on the
   * page from `marks` to `lifted`.
   *
   * @param props The pen, the page and the marks, such as those of {@link MARKS}.
   * @returns The play. The pen is still held at its end.
   */
  export function sketchAndFlipNotebook(
    props: ISketch,
  ): IAutoMovieMotionHumanPlay {
    const { pen, hand, anchor, click, flip } = props;
    const other: AutoMovieHumanSide = AutoMovieMotionHumanSide.other(hand);
    const from: string = click === undefined ? "start" : "penReady";
    const after: string = flip === undefined ? "end" : "drawn";
    return worked("sketchAndFlipNotebook", props, [
      ...(click === undefined ? [] : [clicked(pen, hand, click, from)]),
      drawnMarks({ ...props, tool: pen }, from, after),
      {
        phases: [],
        operations: [AutoMovieMotionHumanReach.arm<string>({
          side: other, start: from, back: after,
          stages: [{
            type: "goal", start: "marks", end: "lifted", touch: true,
            goal: { effector: { type: "hand", side: other, surface: "palm" }, target: anchor, align: "contact" },
          }],
        })],
      },
      ...(flip === undefined ? [] : [turned({ ...flip, name: "page", site: flip.site ?? "page-edge" }, after, "end")]),
    ], "marks");
  }

  /**
   * Marks on a page whose X runs toward the left of the reader and whose Z runs up it,
   * for a right hand that writes from its left. The numbers are authored choices.
   */
  export const MARKS = {
    /** Two short lines of joined writing. */
    writeLines: {
      first: { x: 0.05, y: 0, z: 0.03 },
      segments: [
        { point: { x: 0.044, y: 0, z: 0.035 }, seconds: 0.12 }, { point: { x: 0.04, y: 0, z: 0.03 }, seconds: 0.12 },
        { point: { x: 0.034, y: 0, z: 0.034 }, seconds: 0.12 }, { point: { x: 0.03, y: 0, z: 0.03 }, seconds: 0.12 },
        { point: { x: 0.022, y: 0, z: 0.037 }, seconds: 0.14 }, { point: { x: 0.018, y: 0, z: 0.03 }, seconds: 0.14 },
        { point: { x: 0.012, y: 0, z: 0.034 }, seconds: 0.12 }, { point: { x: 0.006, y: 0, z: 0.03 }, seconds: 0.12 },
        // Off the page and back to the start of the next line.
        { point: { x: 0.03, y: 0.015, z: 0.024 }, seconds: 0.25 }, { point: { x: 0.05, y: 0, z: 0.018 }, seconds: 0.25 },
        { point: { x: 0.044, y: 0, z: 0.022 }, seconds: 0.12 }, { point: { x: 0.04, y: 0, z: 0.018 }, seconds: 0.12 },
        { point: { x: 0.032, y: 0, z: 0.025 }, seconds: 0.14 }, { point: { x: 0.028, y: 0, z: 0.018 }, seconds: 0.14 },
        { point: { x: 0.02, y: 0, z: 0.022 }, seconds: 0.12 }, { point: { x: 0.014, y: 0, z: 0.018 }, seconds: 0.12 },
      ],
    },

    /** Quick hatching to and fro. */
    sketch: {
      first: { x: 0.02, y: 0, z: 0 },
      segments: [
        { point: { x: -0.005, y: 0, z: 0.025 }, seconds: 0.14 }, { point: { x: 0.016, y: 0, z: -0.002 }, seconds: 0.14 },
        { point: { x: -0.009, y: 0, z: 0.023 }, seconds: 0.14 }, { point: { x: 0.012, y: 0, z: -0.004 }, seconds: 0.14 },
        { point: { x: -0.013, y: 0, z: 0.021 }, seconds: 0.14 }, { point: { x: 0.008, y: 0, z: -0.006 }, seconds: 0.14 },
        { point: { x: -0.017, y: 0, z: 0.019 }, seconds: 0.14 }, { point: { x: 0.004, y: 0, z: -0.008 }, seconds: 0.14 },
      ],
    },

    /** A signature: a tall loop, a wave and a line under it. */
    sign: {
      first: { x: 0.03, y: 0, z: 0 },
      segments: [
        { point: { x: 0.022, y: 0, z: 0.018 }, seconds: 0.14 }, { point: { x: 0.018, y: 0, z: -0.004 }, seconds: 0.14 },
        { point: { x: 0.01, y: 0, z: 0.007 }, seconds: 0.1 }, { point: { x: 0.004, y: 0, z: 0 }, seconds: 0.1 },
        { point: { x: -0.004, y: 0, z: 0.006 }, seconds: 0.1 }, { point: { x: -0.016, y: 0, z: 0.001 }, seconds: 0.12 },
        { point: { x: 0.008, y: 0.012, z: -0.004 }, seconds: 0.2 }, { point: { x: 0.028, y: 0, z: -0.009 }, seconds: 0.2 },
        { point: { x: -0.018, y: 0, z: -0.006 }, seconds: 0.18 },
      ],
    },
  } as const satisfies Record<string, drawnMarks.IMarks>;

  /** The parameters of {@link whiteboardPresentAndErase}. */
  export type IWhiteboard = IBoardWrite | IBoardErase | ILaserPoint;

  /** Write on a board, walking along it. */
  export interface IBoardWrite
    extends
      IAutoMovieMotionHumanTemplateParams,
      Omit<drawnMarks.IDrawing, "tool"> {
    readonly mode: "write";

    /** The marker that `hand` holds as the action is entered, its tip bare. */
    readonly marker: string;

    /** Side steps along the board; both feet stay when absent. */
    readonly steps?: readonly IBoardStep[];

    /** Metres each foot clears the floor. Only with `steps`. */
    readonly lift?: number;

    /** A look back at the audience; none when absent. */
    readonly glance?: IBoardGlance;
  }

  /** One step along a board, on the instants `marks`, `mark1` and on of the writing. */
  export interface IBoardStep {
    readonly side: AutoMovieHumanSide;

    /** The instant the foot leaves. */
    readonly leave: string;

    /** The instant it lands. */
    readonly time: string;

    readonly target: IAutoMovieMotionFrameTarget;
  }

  /** A look over the shoulder, on the instants of the writing. */
  export interface IBoardGlance {
    readonly at: IAutoMovieMotionFrameTarget;

    /** The instant the head turns. */
    readonly start: string;

    /** The instant it turns back. */
    readonly end: string;
  }

  /** Take the eraser from its rest, wipe and put it back. */
  export interface IBoardErase extends IAutoMovieMotionHumanTemplateParams {
    readonly mode: "erase";

    readonly eraser: string;

    readonly hand: AutoMovieHumanSide;

    /** The board, +Y out of it. */
    readonly surface: IAutoMovieMotionFrameTarget;

    /**
     * The corners of the wiping in order, in metres of the board's frame with Y zero.
     *
     * @minItems 2
     */
    readonly sweep: readonly IAutoMovieVector3[];

    /** Where the eraser's own origin is laid down again. */
    readonly rest: IAutoMovieMotionFrameTarget;

    /**
     * Seconds to reach the eraser; the performer's `style.transport` when absent.
     *
     * @exclusiveMinimum 0
     */
    readonly reach?: number;

    /**
     * Seconds the eraser takes from its rest to the board, and again back.
     *
     * @exclusiveMinimum 0
     */
    readonly carry: number;

    /**
     * Seconds of the whole wiping.
     *
     * @exclusiveMinimum 0
     */
    readonly wipe: number;

    /**
     * Seconds until the empty hand is back.
     *
     * @exclusiveMinimum 0
     */
    readonly withdraw: number;
  }

  /** Point out places with a laser pointer. */
  export interface ILaserPoint extends IAutoMovieMotionHumanTemplateParams {
    readonly mode: "laserPoint";

    /** The pointer that `hand` holds as the action is entered. */
    readonly pointer: string;

    readonly hand: AutoMovieHumanSide;

    /** Where its mouth is held, such as ahead of the shoulder. */
    readonly from: IAutoMovieMotionFrameTarget;

    /**
     * Seconds to raise it; the performer's `style.transport` when absent.
     *
     * @exclusiveMinimum 0
     */
    readonly raise?: number;

    /**
     * The places in order.
     *
     * @minItems 1
     */
    readonly spots: readonly ILaserSpot[];

    /**
     * Metres its button goes down.
     *
     * @exclusiveMinimum 0
     */
    readonly buttonTravel: number;

    /**
     * Seconds the button goes down, and again up.
     *
     * @exclusiveMinimum 0
     */
    readonly press: number;

    /**
     * Seconds until the hand is back.
     *
     * @exclusiveMinimum 0
     */
    readonly withdraw: number;
  }

  /** A place the beam rests on from `<name>` to `<name>Left`. */
  export interface ILaserSpot {
    readonly name: string;

    readonly at: IAutoMovieMotionFrameTarget;

    /**
     * Seconds the beam rests there.
     *
     * @exclusiveMinimum 0
     */
    readonly hold: number;

    /**
     * Seconds from there to the next place. The last place reads none.
     *
     * @exclusiveMinimum 0
     */
    readonly travel: number;
  }

  /**
   * Write on a board, wipe it, or point at it with a laser.
   *
   * Writing publishes `marks` and `lifted`, wiping `eraserHeld`, `wipe`, `wiped` and
   * `eraserLeft`, and pointing the names of the places.
   *
   * @param props The mode and its places and seconds.
   * @returns The play. A marker or a pointer is still held at its end.
   */
  export function whiteboardPresentAndErase(
    props: IWhiteboard,
  ): IAutoMovieMotionHumanPlay {
    switch (props.mode) {
      case "write":
        return boardWrite(props);
      case "erase":
        return boardErase(props);
      case "laserPoint":
        return laserPoint(props);
    }
  }

  /** The parameters of {@link readDocumentOrBook}. */
  export interface IRead extends IAutoMovieMotionHumanTemplateParams {
    /** The book, newspaper or clipboard that `hand` holds as the action is entered. */
    readonly prop: string;

    /** The hand that never lets go. */
    readonly hand: AutoMovieHumanSide;

    /** The site it holds. */
    readonly grip: string;

    /** The site of the other hand, which leaves it to turn a leaf; one hand holds alone when absent. */
    readonly support?: string;

    /**
     * Where the prop is read, as a place of its own origin, such as one ahead of the
     * chest at the distance of the reader's forearms.
     */
    readonly place: IAutoMovieMotionFrameTarget;

    /** The middle of what is read. */
    readonly page: IAutoMovieMotionFrameTarget;

    /**
     * Seconds to raise it, and again to lower it.
     *
     * @exclusiveMinimum 0
     */
    readonly raise: number;

    /**
     * What is read, in order. A stretch is read from `<name>` on.
     *
     * @minItems 1
     */
    readonly stretches: readonly IReadStretch[];
  }

  /** Lines read, and what is done with a leaf after them. */
  export interface IReadStretch {
    readonly name: string;

    /**
     * Seconds of reading.
     *
     * @exclusiveMinimum 0
     */
    readonly seconds: number;

    /**
     * Lines read in these seconds, the head turning along each.
     *
     * @minimum 1
     * @multipleOf 1
     */
    readonly lines: number;

    /**
     * Degrees the head turns to either end of a line.
     *
     * @minimum 0
     */
    readonly sweep: number;

    /**
     * What the other hand turns after the last line: the leaf of a book, or the fold of
     * a newspaper in and out again; nothing when absent.
     */
    readonly turn?: ILeaf;
  }

  /** A leaf or a fold. It is pinched at `<name>Held` and has turned at `<name>Turned`. */
  export interface ILeaf extends Omit<IFlip, "book" | "hand"> {
    /** The stem of the published instants, unique in the reading. */
    readonly name: string;

    /** The pinched site, which rides the hinge. */
    readonly site: string;

    /**
     * Seconds the fold goes back the way it came, as a newspaper snapped at its crease. It
     * stays turned when absent.
     *
     * @exclusiveMinimum 0
     */
    readonly back?: number;

    /** The hinge that goes there and `back`; `fold`, that of the archetypes' newspaper, when absent. */
    readonly hinge?: string;
  }

  /**
   * Hold a book, a newspaper or a clipboard to read, and turn its leaves.
   *
   * It publishes `raised`, the names of the stretches, the instants of the leaves and
   * `lowered`.
   *
   * @param props The prop, where it is read, and the stretches.
   * @returns The play. The prop is back where it was, still in `hand`.
   */
  export function readDocumentOrBook(props: IRead): IAutoMovieMotionHumanPlay {
    const { prop, hand, grip, support, place, page, raise, stretches } = props;
    const other: AutoMovieHumanSide = AutoMovieMotionHumanSide.other(hand);
    const beats: IWorkBeat[] = [
      {
        phases: [{ name: "start", length: raise, event: false }],
        operations: [],
      },
    ];
    /** When the other hand is on the prop. */
    const holds: { start: string; end: string }[] = [];
    let held: string = stretches[0]!.name;
    for (
      const [i, { name, seconds, lines, sweep, turn }] of
      stretches.entries()
    ) {
      const next: string = stretches[i + 1]?.name ?? "lowered";
      const read: string = turn === undefined ? next : `${turn.name}Reach`;
      beats.push({
        phases: [{ name, length: seconds }],
        operations: sweep === 0
          ? []
          : [
              AutoMovieMotionHumanPose.add<string>({
                start: name,
                end: read,
                angles: { head: [0, 0, sweep] },
                repeat: { count: lines, opposite: true },
              }),
            ],
      });
      if (turn === undefined) continue;
      holds.push({ start: held, end: read });
      held = next;
      beats.push(turned({ ...turn, book: prop, hand: other }, read, next));
    }
    if (held !== "lowered") holds.push({ start: held, end: "lowered" });
    return worked("readDocumentOrBook", props, [
      ...beats,
      {
        phases: [{ name: "lowered", length: raise }],
        operations: [
          AutoMovieMotionHumanCustody.share<string>({
            prop, frame: { type: "world", transform: ORIGIN },
            holders: [
              { side: hand, site: grip },
              ...(support === undefined ? [] : holds.map((window) => ({ side: other, site: support, ...window }))),
            ],
            path: [
              { time: "start", pose: { type: "root", entity: prop } },
              { time: stretches[0]!.name, pose: place }, { time: "lowered", pose: place },
              { time: "end", pose: { type: "root", entity: prop } },
            ],
          }),
          AutoMovieMotionHumanLook.at<string>({ target: page, recruit: "head", start: "start", end: "lowered" }),
        ],
      },
    ], stretches[0]!.name);
  }

  function boardWrite(props: IBoardWrite): IAutoMovieMotionHumanPlay {
    const { marker, steps, lift, glance } = props;
    return worked("whiteboardPresentAndErase", props, [
      drawnMarks({ ...props, tool: marker }, "start", "end"),
      ...(glance === undefined ? [] : [{
        phases: [],
        operations: [AutoMovieMotionHumanLook.at<string>({
          target: glance.at, recruit: "head", start: glance.start, end: glance.end,
        })],
      }]),
    ], "marks", steps === undefined ? undefined : AutoMovieMotionHumanBase.footwork<string>({
      start: "start", end: "end", steps, ...(lift === undefined ? {} : { lift }),
    }));
  }

  function boardErase(props: IBoardErase): IAutoMovieMotionHumanPlay {
    const { eraser, hand, surface, sweep, rest, reach, carry, wipe, withdraw } = props;
    const grip: IAutoMovieMotionFrameTargetSite = {
      type: "site",
      entity: eraser,
      site: "grip",
    };
    const felt: IAutoMovieMotionHumanEffectorHeld = {
      type: "held",
      prop: eraser,
      site: "feltFace",
    };
    return worked(
      "whiteboardPresentAndErase",
      props,
      [
        {
          phases: [
            handWay({
              name: "start",
              side: hand,
              to: grip,
              ...(reach === undefined ? {} : { seconds: reach }),
            }),
            { name: "eraserHeld", length: carry },
            { name: "wipe", length: wipe },
            { name: "wiped", length: carry },
            { name: "eraserLeft", length: withdraw },
          ],
          operations: [
            AutoMovieMotionHumanGrip.on<string>({
              target: grip,
              side: hand,
              start: "start",
              time: "eraserHeld",
              release: "eraserLeft",
              back: "end",
              stages: [
                {
                  type: "goal",
                  start: "wipe",
                  goal: {
                    effector: felt,
                    align: "contact",
                    target: {
                      type: "offset",
                      of: surface,
                      transform: {
                        position: sweep[0]!,
                        rotation: { x: 0, y: 0, z: 0, w: 1 },
                      },
                    },
                  },
                },
                {
                  type: "trace",
                  effector: felt,
                  frame: surface,
                  align: "contact",
                  start: "wipe",
                  end: "wiped",
                  path: { type: "polyline", points: sweep },
                  contact: {
                    type: "slab",
                    of: surface,
                    normal: { x: 0, y: -1, z: 0 },
                  },
                },
              ],
              place: { target: { type: "rest", on: rest } },
            }),
          ],
        },
      ],
      "wipe",
    );
  }

  function laserPoint(props: ILaserPoint): IAutoMovieMotionHumanPlay {
    const { pointer, hand, from, raise, spots, buttonTravel, press, withdraw } = props;
    const mouth: IAutoMovieMotionHumanEffectorHeld = {
      type: "held",
      prop: pointer,
      site: "emitterAxis",
    };
    const last: string = `${spots[spots.length - 1]!.name}Left`;
    return worked("whiteboardPresentAndErase", props, [{
      phases: [
        {
          name: "start", event: false,
          length: reachLength(raise, {
            type: "transport",
            reach: { type: "frames", from: { type: "site", entity: pointer, site: "emitterAxis" }, to: from },
          }),
        },
        ...spots.flatMap(({ name, hold, travel }, i): Phase[] => [
          ...(i === 0 ? [{ name: "pressed", length: press, fixed: true, event: false }] : []),
          { name, length: hold },
          { name: `${name}Left`, length: i === spots.length - 1 ? press : travel },
        ]),
        { name: "lowered", length: withdraw, event: false },
      ],
      operations: [
        AutoMovieMotionHumanReach.arm<string>({
          side: hand, back: "end",
          stages: spots.map(({ name, at }, i) => ({
            type: "goal", start: i === 0 ? "pressed" : name, end: i === spots.length - 1 ? "lowered" : `${name}Left`,
            goal: {
              effector: mouth, align: "frame",
              // Out of the mouth is toward the place, and the roll is the performer's own.
              target: { type: "aimed", at: from, toward: at, roll: { type: "root" } },
            },
          })),
        }),
        AutoMovieMotionHumanHand.press<string>({
          side: hand, digit: "thumbTip", target: { type: "site", entity: pointer, site: "thumbButton" },
          travel: buttonTravel, drive: "thumbButton", start: "pressed", time: spots[0]!.name, holdEnd: last, end: "lowered",
        }),
      ],
    }], spots[0]!.name);
  }

  /** The frame of the world. */
  const ORIGIN = {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  } as const;

  /** The parameters of {@link zipAndSlingBag}. */
  export type IBag = IBagZip | IBagRetrieve | IBagSling;

  /** Draw the zip of a bag while the other hand steadies its rim. */
  export interface IBagZip extends IAutoMovieMotionHumanTemplateParams {
    readonly action: "open" | "close";

    /** The hand on the pull. */
    readonly hand: AutoMovieHumanSide;

    /** The pull tab, which rides the zip's slider. */
    readonly pull: IAutoMovieMotionFrameTargetSite & { readonly entity: string };

    /** The zip's slider. It is shut at zero. */
    readonly slider: string;

    /**
     * Metres along the track from where the pull stands. A zip that shuts goes all the
     * way back and reads none.
     *
     * @exclusiveMinimum 0
     */
    readonly travel: number;

    /** What the other hand holds. */
    readonly steady: IAutoMovieMotionFrameTargetSite;

    /**
     * Seconds until the pull is pinched.
     *
     * @exclusiveMinimum 0
     */
    readonly pinch: number;

    /**
     * Seconds along the track.
     *
     * @exclusiveMinimum 0
     */
    readonly draw: number;

    /**
     * Seconds until both hands are back.
     *
     * @exclusiveMinimum 0
     */
    readonly withdraw: number;
  }

  /** Take something out of an open bag. */
  export interface IBagRetrieve extends IAutoMovieMotionHumanTemplateParams {
    readonly action: "retrieve";

    readonly hand: AutoMovieHumanSide;

    /** The thing and the site it is taken by. */
    readonly item: IAutoMovieMotionFrameTargetSite & { readonly entity: string };

    /** Over the mouth of the bag, where the hand passes in and the thing passes out. */
    readonly mouth: IAutoMovieMotionFrameTarget;

    /** Where the thing's own site ends. */
    readonly out: IAutoMovieMotionFrameTarget;

    /**
     * Seconds to the mouth; the performer's `style.transport` when absent.
     *
     * @exclusiveMinimum 0
     */
    readonly reach?: number;

    /**
     * Seconds from the mouth down to the thing, and again up.
     *
     * @exclusiveMinimum 0
     */
    readonly dip: number;

    /**
     * Seconds from the mouth to `out`.
     *
     * @exclusiveMinimum 0
     */
    readonly bring: number;
  }

  /** Swing a bag onto a shoulder by its strap. */
  export interface IBagSling extends IAutoMovieMotionHumanTemplateParams {
    readonly action: "sling";

    readonly bag: string;

    /** The strap's site. */
    readonly strap: string;

    readonly hand: AutoMovieHumanSide;

    /** The shoulder it hangs from. */
    readonly shoulder: AutoMovieHumanSide;

    /** Where the strap is swung through, clear of the hip and above the shoulder. */
    readonly over: IAutoMovieMotionFrameTarget;

    /** Where the strap lies on the shoulder, +Y out of it. */
    readonly seat: IAutoMovieMotionFrameTarget;

    /**
     * Seconds to reach the strap; the performer's `style.transport` when absent.
     *
     * @exclusiveMinimum 0
     */
    readonly reach?: number;

    /**
     * Seconds up to `over`.
     *
     * @exclusiveMinimum 0
     */
    readonly lift: number;

    /**
     * Seconds down onto the shoulder.
     *
     * @exclusiveMinimum 0
     */
    readonly lower: number;

    /**
     * Seconds until the hand is back.
     *
     * @exclusiveMinimum 0
     */
    readonly withdraw: number;
  }

  /**
   * Open or shut a bag, take something out of it or sling it over a shoulder.
   *
   * It publishes `pinched` and `drawn`, `itemHeld` and `itemOut`, or `strapHeld` and
   * `slung`. Chain the actions to open, take and leave.
   *
   * @param props The action and its places and seconds.
   * @returns The play. A thing taken out stays in the hand, and a slung bag is worn.
   */
  export function zipAndSlingBag(props: IBag): IAutoMovieMotionHumanPlay {
    switch (props.action) {
      case "open":
      case "close": {
        const { action, hand, pull, slider, travel, steady, pinch, draw, withdraw } = props;
        return worked("zipAndSlingBag", props, [{
          phases: [
            { name: "start", length: pinch, event: false }, { name: "pinched", length: draw }, { name: "drawn", length: withdraw },
          ],
          operations: [
            ...heldDrive({
              prop: pull.entity, articulation: slider, handle: pull.site, side: hand,
              start: "start", time: "pinched", release: "drawn", end: "end",
              keys: [
                { time: "pinched", travel: 0 }, { time: "drawn", travel: action === "open" ? travel : "rest", stop: true },
              ],
            }),
            AutoMovieMotionHumanGrip.on<string>({
              target: steady, side: AutoMovieMotionHumanSide.other(hand), start: "start", time: "pinched", release: "drawn", back: "end", take: false,
            }),
          ],
        }], "pinched");
      }
      case "retrieve": {
        const { hand, item, mouth, out, reach, dip, bring } = props;
        const held: IAutoMovieMotionHumanEffectorHeld = {
          type: "held",
          prop: item.entity,
          site: item.site,
        };
        return worked(
          "zipAndSlingBag",
          props,
          [
            {
              phases: [
                handWay({
                  name: "start",
                  side: hand,
                  to: mouth,
                  ...(reach === undefined ? {} : { seconds: reach }),
                }),
                { name: "mouth", length: dip, event: false },
                { name: "itemHeld", length: dip },
                { name: "itemOut", length: bring },
              ],
              operations: [
                AutoMovieMotionHumanGrip.on<string>({
                  target: item,
                  side: hand,
                  start: "start",
                  time: "itemHeld",
                  take: true,
                  stages: [
                    {
                      type: "goal",
                      start: "mouth",
                      goal: {
                        effector: { type: "hand", side: hand, surface: "grip" },
                        target: mouth,
                      },
                    },
                    {
                      type: "goal",
                      start: "itemOut",
                      goal: { effector: held, target: mouth },
                    },
                    {
                      type: "goal",
                      start: "end",
                      goal: { effector: held, target: out },
                    },
                  ],
                }),
              ],
            },
          ],
          "itemHeld",
        );
      }
      case "sling": {
        const { bag, strap, hand, shoulder, over, seat, reach, lift, lower, withdraw } = props;
        const target: IAutoMovieMotionFrameTargetSite = {
          type: "site",
          entity: bag,
          site: strap,
        };
        return worked(
          "zipAndSlingBag",
          props,
          [
            {
              phases: [
                handWay({
                  name: "start",
                  side: hand,
                  to: target,
                  ...(reach === undefined ? {} : { seconds: reach }),
                }),
                { name: "strapHeld", length: lift },
                { name: "over", length: lower, event: false },
                { name: "slung", length: withdraw },
              ],
              operations: [
                AutoMovieMotionHumanGrip.on<string>({
                  target,
                  side: hand,
                  start: "start",
                  time: "strapHeld",
                  release: "slung",
                  back: "end",
                  stages: [
                    {
                      type: "goal",
                      start: "over",
                      goal: {
                        effector: { type: "held", prop: bag, site: strap },
                        target: over,
                      },
                    },
                  ],
                  place: {
                    via: strap,
                    target: {
                      type: "wear",
                      on: { type: "site", site: sided("shoulder", shoulder) },
                      seat,
                    },
                  },
                }),
              ],
            },
          ],
          "slung",
        );
      }
    }
  }

  /** The parameters of {@link deskPaperworkAndStamp}. */
  export type IPaperwork = IJogStack | IStaple | IStamp | IFileInDrawer;

  /** Tap a stack of paper even on the desk. */
  export interface IJogStack extends IAutoMovieMotionHumanTemplateParams {
    readonly mode: "jogStack";

    readonly stack: string;

    /** The place of each hand on the stack. Both take it where it lies. */
    readonly holds: Readonly<Record<AutoMovieHumanSide, Pick<IAutoMovieMotionHumanCustody.IHolder<string>, "site" | "along">>>;

    /** Where the stack lies before, as a place of its own origin. */
    readonly lying: IAutoMovieMotionFrameTarget;

    /**
     * The edges that are tapped, in order, such as the lower one and then a side.
     *
     * @minItems 1
     */
    readonly edges: readonly IJoggedEdge[];

    /** Where the stack is laid down, as a place of its own origin. */
    readonly laid: IAutoMovieMotionFrameTarget;

    /**
     * Seconds until both hands hold it, and again until they are back.
     *
     * @exclusiveMinimum 0
     */
    readonly reach: number;

    /**
     * Seconds from lying to standing on an edge, from edge to edge and down again.
     *
     * @exclusiveMinimum 0
     */
    readonly turn: number;
  }

  /** An edge tapped on the desk. It is down at `<name>1`, `<name>2` and on. */
  export interface IJoggedEdge {
    readonly name: string;

    /** The stack standing on this edge, as a place of its own origin. */
    readonly down: IAutoMovieMotionFrameTarget;

    /** The same over the desk. */
    readonly up: IAutoMovieMotionFrameTarget;

    /**
     * How often it is tapped.
     *
     * @minimum 1
     * @multipleOf 1
     */
    readonly taps: number;

    /**
     * Seconds down, and again up.
     *
     * @exclusiveMinimum 0
     */
    readonly tap: number;
  }

  /** Staple the corner of a sheet. */
  export interface IStaple extends IAutoMovieMotionHumanTemplateParams {
    readonly mode: "staple";

    readonly stapler: string;

    /** The joint of its arm and the site under the palm; `pressTop` and `pressPad`, those of the archetypes' stapler, when absent. */
    readonly arm?: { readonly articulation: string; readonly pad: string };

    /** The palm that presses. */
    readonly hand: AutoMovieHumanSide;

    /** The sheet that the other hand holds as the action is entered. */
    readonly paper: string;

    /** The sheet with its corner in the stapler, as a place of its own origin. */
    readonly inserted: IAutoMovieMotionFrameTarget;

    /**
     * Seconds until the corner is in the stapler and the palm is on it.
     *
     * @exclusiveMinimum 0
     */
    readonly align: number;

    /**
     * Degrees the stapler's arm goes down.
     *
     * @exclusiveMinimum 0
     * @todo Waits for a drive to the far end of a joint. Then the arm goes down until it
     *   stops, and no degrees are asked for.
     */
    readonly degrees: number;

    /**
     * Seconds down, and again up.
     *
     * @exclusiveMinimum 0
     */
    readonly press: number;

    /**
     * Seconds it stays down.
     *
     * @exclusiveMinimum 0
     */
    readonly dwell: number;

    /**
     * Seconds until both hands are back.
     *
     * @exclusiveMinimum 0
     */
    readonly withdraw: number;
  }

  /** Ink a stamp and press it on a sheet. */
  export interface IStamp extends IAutoMovieMotionHumanTemplateParams {
    readonly mode: "stamp";

    readonly stamp: string;

    readonly hand: AutoMovieHumanSide;

    /** The inked face, +Y out of it. */
    readonly ink: IAutoMovieMotionFrameTarget;

    /** The place on the sheet, +Y out of it. */
    readonly mark: IAutoMovieMotionFrameTarget;

    /** Where the stamp passes from the one to the other. */
    readonly over: IAutoMovieMotionFrameTarget;

    /** Where its own origin is set down again. */
    readonly rest: IAutoMovieMotionFrameTarget;

    /**
     * Seconds to reach it; the performer's `style.transport` when absent.
     *
     * @exclusiveMinimum 0
     */
    readonly reach?: number;

    /**
     * Seconds of each way of the stamp: to the ink, up to `over`, down to the sheet and
     * to its rest.
     *
     * @exclusiveMinimum 0
     */
    readonly carry: number;

    /**
     * Seconds it stays on the ink.
     *
     * @exclusiveMinimum 0
     */
    readonly dab: number;

    /**
     * Seconds it stays on the sheet.
     *
     * @exclusiveMinimum 0
     */
    readonly dwell: number;

    /**
     * Seconds until the hand is back.
     *
     * @exclusiveMinimum 0
     */
    readonly withdraw: number;
  }

  /** Drop a folder into a drawer. */
  export interface IFileInDrawer extends IAutoMovieMotionHumanTemplateParams {
    readonly mode: "fileInDrawer";

    /** The shut drawer's handle, which rides its slider. */
    readonly pull: IAutoMovieMotionFrameTargetSite & { readonly entity: string };

    /** The drawer's slider. */
    readonly drawer: string;

    /**
     * Metres it is drawn out.
     *
     * @exclusiveMinimum 0
     */
    readonly travel: number;

    /** The hand that stays on the drawer until it is shut. */
    readonly hand: AutoMovieHumanSide;

    /** The folder that the other hand holds as the action is entered. */
    readonly folder: string;

    /** Where the folder's own origin comes to rest in the open drawer. */
    readonly inside: IAutoMovieMotionFrameTarget;

    /**
     * Seconds until the handle is held.
     *
     * @exclusiveMinimum 0
     */
    readonly reach: number;

    /**
     * Seconds the drawer slides out, and again in.
     *
     * @exclusiveMinimum 0
     */
    readonly slide: number;

    /**
     * Seconds the folder goes down.
     *
     * @exclusiveMinimum 0
     */
    readonly drop: number;

    /**
     * Metres of the straight way down to its rest.
     *
     * @minimum 0
     */
    readonly setback: number;

    /**
     * Seconds until both hands are back.
     *
     * @exclusiveMinimum 0
     */
    readonly withdraw: number;
  }

  /**
   * Do the paperwork of a desk: tap a stack even, staple, stamp or file.
   *
   * It publishes `stackHeld` and the taps, `pressed` and `released`, `inked` and
   * `stamped`, or `drawerOpen`, `filed` and `drawerShut`.
   *
   * @param props The mode and its places and seconds.
   * @returns The play.
   */
  export function deskPaperworkAndStamp(
    props: IPaperwork,
  ): IAutoMovieMotionHumanPlay {
    switch (props.mode) {
      case "jogStack":
        return jogStack(props);
      case "staple":
        return staple(props);
      case "stamp":
        return stamp(props);
      case "fileInDrawer":
        return fileInDrawer(props);
    }
  }

  function jogStack(props: IJogStack): IAutoMovieMotionHumanPlay {
    const { stack, holds, lying, edges, laid, reach, turn } = props;
    const phases: Phase[] = [
      { name: "start", length: reach, event: false },
      { name: "stackHeld", length: turn },
    ];
    const path: IAutoMovieMotionHumanCustody.IKey<string>[] = [
      { time: "stackHeld", pose: lying },
    ];
    for (const { name, down, up, taps, tap } of edges) {
      phases.push({ name: `${name}Up`, length: tap, event: false });
      path.push({ time: `${name}Up`, pose: up });
      for (let i = 1; i <= taps; ++i) {
        phases.push(
          { name: `${name}${i}`, length: tap },
          {
            name: `${name}${i}Up`,
            length: i === taps ? turn : tap,
            event: false,
          },
        );
        path.push(
          { time: `${name}${i}`, pose: down },
          { time: `${name}${i}Up`, pose: up },
        );
      }
    }
    phases.push({ name: "laid", length: reach });
    path.push({ time: "laid", pose: laid });
    return worked(
      "deskPaperworkAndStamp",
      props,
      [
        {
          phases,
          operations: [
            AutoMovieMotionHumanCustody.share<string>({
              prop: stack,
              approach: "together",
              frame: { type: "world", transform: ORIGIN },
              path,
              holders: (["left", "right"] as const).map((side) => ({
                side,
                ...holds[side],
                start: "stackHeld",
                end: "laid",
              })),
            }),
          ],
        },
      ],
      `${edges[0]!.name}1`,
    );
  }

  function staple(props: IStaple): IAutoMovieMotionHumanPlay {
    const {
      stapler, arm: { articulation, pad } = {
        articulation: "pressTop",
        pad: "pressPad",
      }, hand, paper, inserted, align, degrees, press, dwell, withdraw,
    } = props;
    return worked("deskPaperworkAndStamp", props, [{
      phases: [
        { name: "start", length: align, event: false }, { name: "ready", length: press },
        { name: "pressed", length: dwell }, { name: "rising", length: press, event: false }, { name: "released", length: withdraw },
      ],
      operations: [
        AutoMovieMotionHumanCustody.move<string>({
          prop: paper, lead: AutoMovieMotionHumanSide.other(hand), frame: { type: "world", transform: ORIGIN },
          path: [
            { time: "start", pose: { type: "root", entity: paper } },
            { time: "ready", pose: inserted }, { time: "released", pose: inserted },
            { time: "end", pose: { type: "root", entity: paper } },
          ],
        }),
        AutoMovieMotionHumanMechanism.drive<string>({
          prop: stapler, articulation,
          keys: [
            { time: "ready", travel: 0 }, { time: "pressed", travel: degrees, stop: true },
            { time: "rising", travel: degrees, stop: true }, { time: "released", travel: 0, stop: true },
          ],
        }),
        // The palm rides on the pad of the arm that goes down.
        AutoMovieMotionHumanReach.arm<string>({
          side: hand, back: "end",
          stages: [{
            type: "goal", start: "ready", end: "released", touch: true,
            goal: {
              effector: { type: "hand", side: hand, surface: "palm" },
              target: { type: "site", entity: stapler, site: pad }, align: "contact",
            },
          }],
        }),
      ],
    }], "pressed");
  }

  function stamp(props: IStamp): IAutoMovieMotionHumanPlay {
    const { stamp: prop, hand, ink, mark, over, rest, reach, carry, dab, dwell, withdraw } = props;
    const handle: IAutoMovieMotionFrameTargetSite = {
      type: "site",
      entity: prop,
      site: "handle",
    };
    const face: IAutoMovieMotionHumanEffectorHeld = {
      type: "held",
      prop,
      site: "stampFace",
    };
    return worked(
      "deskPaperworkAndStamp",
      props,
      [
        {
          phases: [
            handWay({
              name: "start",
              side: hand,
              to: handle,
              ...(reach === undefined ? {} : { seconds: reach }),
            }),
            { name: "stampHeld", length: carry },
            { name: "inked", length: dab },
            { name: "inkLeft", length: carry, event: false },
            { name: "over", length: carry, event: false },
            { name: "stamped", length: dwell },
            { name: "lifted", length: carry },
            { name: "stampLeft", length: withdraw },
          ],
          operations: [
            AutoMovieMotionHumanGrip.on<string>({
              target: handle,
              side: hand,
              start: "start",
              time: "stampHeld",
              release: "stampLeft",
              back: "end",
              stages: [
                {
                  type: "goal",
                  start: "inked",
                  end: "inkLeft",
                  goal: { effector: face, target: ink, align: "contact" },
                },
                {
                  type: "goal",
                  start: "over",
                  goal: { effector: face, target: over, align: "contact" },
                },
                {
                  type: "goal",
                  start: "stamped",
                  end: "lifted",
                  goal: { effector: face, target: mark, align: "contact" },
                },
              ],
              place: { target: { type: "rest", on: rest } },
            }),
          ],
        },
      ],
      "stamped",
    );
  }

  function fileInDrawer(props: IFileInDrawer): IAutoMovieMotionHumanPlay {
    const { pull, drawer, travel, hand, folder, inside, reach, slide, drop, setback, withdraw } = props;
    return worked("deskPaperworkAndStamp", props, [{
      phases: [
        { name: "start", length: reach, event: false }, { name: "pullHeld", length: slide },
        { name: "drawerOpen", length: drop }, { name: "filed", length: withdraw },
        { name: "pushing", length: slide }, { name: "drawerShut", length: withdraw },
      ],
      operations: [
        ...heldDrive({
          prop: pull.entity, articulation: drawer, handle: pull.site, side: hand,
          start: "start", time: "pullHeld", release: "drawerShut", end: "end",
          keys: [
            { time: "pullHeld", travel: 0 }, { time: "drawerOpen", travel, stop: true },
            { time: "pushing", travel, stop: true }, { time: "drawerShut", travel: 0, stop: true },
          ],
        }),
        AutoMovieMotionHumanCustody.place<string>({
          prop: folder, side: AutoMovieMotionHumanSide.other(hand), target: { type: "rest", on: inside }, setback,
          start: "drawerOpen", time: "filed", end: "pushing",
        }),
      ],
    }], "filed");
  }

  /** Press the button of a pen with the thumb of the hand that holds it. */
  function clicked(
    pen: string,
    hand: AutoMovieHumanSide,
    how: IClickPen,
    after: string,
  ): IWorkBeat {
    const { button, travel, press, hold } = how;
    return {
      phases: [
        { name: "start", length: press, fixed: true, event: false },
        { name: "clicked", length: hold, fixed: true },
        { name: "unclicked", length: press, fixed: true, event: false },
      ],
      operations: [
        AutoMovieMotionHumanHand.press<string>({
          side: hand,
          digit: "thumbTip",
          target: { type: "site", entity: pen, site: button },
          travel,
          drive: button,
          start: "start",
          time: "clicked",
          holdEnd: "unclicked",
          end: after,
        }),
      ],
    };
  }

  /** Turn a leaf by its edge, and back again when it is a fold that is only snapped. */
  function turned(
    leaf: ILeaf & Pick<IFlip, "book" | "hand">,
    from: string,
    after: string,
  ): IWorkBeat {
    const { name, book, site, hand, degrees, pinch, turn, back, hinge = "fold", withdraw } = leaf;
    const held: string = `${name}Held`;
    const open: string = `${name}Turned`;
    const left: string = back === undefined ? open : `${name}Back`;
    const grip = {
      target: { type: "site", entity: book, site },
      effector: { type: "hand", side: hand, surface: "grip" },
      start: from,
    } as const;
    return {
      phases: [
        { name: from, length: pinch, event: false }, { name: held, length: turn }, { name: open, length: back ?? withdraw },
        ...(back === undefined ? [] : [{ name: left, length: withdraw }]),
      ],
      operations: back === undefined
        ? [AutoMovieMotionHumanGrip.drive<string>({
            ...grip, mechanism: { type: "swing", angle: degrees }, time: held, holdEnd: open, release: open, end: after,
          })]
        : [
            // The fingers follow the edge there and back without letting go.
            ...heldDrive({
              prop: book, articulation: hinge, handle: site, side: hand, start: from, time: held, release: left, end: after,
              keys: [
                { time: held, travel: 0 }, { time: open, travel: degrees, stop: true }, { time: left, travel: 0, stop: true },
              ],
            }),
          ],
    };
  }

  type Phase = IAutoMovieMotionHumanPhases.IPhase<string>;

  /** Play the beats of a work one after another, over the entered posture or over steps. */
  function worked(
    name: string,
    { manner }: IAutoMovieMotionHumanTemplateParams,
    beats: readonly IWorkBeat[],
    decisive?: string,
    base?: IAutoMovieMotionHumanOperand<string>,
  ): IAutoMovieMotionHumanPlay {
    return workPlay({
      name,
      beats,
      ...(decisive === undefined ? {} : { decisive }),
      ...(base === undefined ? {} : { base }),
      ...(manner === undefined ? {} : { manner }),
    });
  }
}
