import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanTemplateParams,
  IAutoMoviePropRef,
  IAutoMovieVector3,
} from "@automovie/interface";

import { GESTURE_FACES } from "../../../internal/gesture/GESTURE_FACES";
import type { IHandPhrase } from "../../../internal/gesture/IHandPhrase";
import type { IHandPlace } from "../../../internal/gesture/IHandPlace";
import { besides } from "../../../internal/gesture/besides";
import { gesturePlay } from "../../../internal/gesture/gesturePlay";
import { handPhrase } from "../../../internal/gesture/handPhrase";
import { handPlace } from "../../../internal/gesture/handPlace";
import { SMOKE_PUFF } from "../../../internal/habit/SMOKE_PUFF";
import { shakenOut } from "../../../internal/habit/shakenOut";
import { toolRounds } from "../../../internal/play/toolRounds";
import { eyelid } from "../../../internal/social-act/eyelid";
import { faceShown } from "../../../internal/social-act/faceShown";
import { sided } from "../../../internal/social-act/sided";
import { handledBeat } from "../../../internal/work/handledBeat";
import { padTap } from "../../../internal/work/padTap";
import { workPlay } from "../../../internal/work/workPlay";
import { AutoMovieMotionHumanContact } from "../../../primitives/human/authoring/contact/AutoMovieMotionHumanContact";
import { AutoMovieMotionHumanGrip } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanMechanism } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanMechanism";
import { AutoMovieMotionHumanLook } from "../../../primitives/human/authoring/gaze/AutoMovieMotionHumanLook";
import { AutoMovieMotionHumanHand } from "../../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPose } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanPose";
import { AutoMovieMotionHumanTrunk } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanReach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanSide } from "../../../primitives/human/body/AutoMovieMotionHumanSide";

/** Hand-to-face movements, grooming and held displays. */
export namespace AutoMovieMotionHumanFace {
  /** Seconds to arrive, dwell after the task and return to entry. */
  export interface IVisit {
    approach: number;
    hold: IAutoMovieMotionHumanPhases.Length;
    recover: number;
  }
  /** A held working site replaces the mimed hand surface. */
  export type ITool = { prop: string; point: string } | { prop?: never; point?: never };

  /** Round trips across the working place and the seconds they take together. */
  export interface IStrokes {
    /**
     * Number of round trips.
     *
     * @minimum 1
     * @multipleOf 1
     */
    strokes: number;

    /**
     * Seconds of all the round trips together.
     *
     * @exclusiveMinimum 0
     */
    strokeSeconds: number;
  }

  /** Bring a hand or held prop to a live region using the named face operation. */
  export type IHandToFace = Hand & {
    region: AutoMovieHumanoidRegion;
    contact: IAutoMovieMotionHumanReach.IFace<string>["contact"];
    arrival: string;
    strokeSeconds: number;
  } & ({ prop: string; site: string } | { prop?: never; site?: never });
  /** Bring a hand or held prop to a live region using the named face operation. */
  export function handToFace(p: IHandToFace): IAutoMovieMotionHumanPlay {
    return play(
      "handToFace",
      p,
      p.arrival,
      p.strokeSeconds,
      entry(p.hand, p.prop),
      [
        AutoMovieMotionHumanReach.face<string>({
          side: p.hand,
          region: p.region,
          contact: p.contact,
          start: "ready",
          end: "relax",
          ...(p.prop === undefined ? {} : { prop: p.prop, site: p.site }),
        }),
      ],
    );
  }
  /**
   * Read a wristwatch.
   *
   * With a `target` the left wrist goes to that frame at `atWatch`. Otherwise the named
   * wrist is held before the eyes from `atWatch`, the other hand may push the sleeve back
   * by `nudged`, and what the time means shows at `reacted`.
   */
  export function checkWatch(
    p: IWatchFrame | IReadWatch,
  ): IAutoMovieMotionHumanPlay {
    if ("target" in p) return play("checkWatch", p, "atWatch", 0, entry("left"), [
      reach("left", { type: "hand", side: "left", surface: "wrist" }, p.target, "frame"),
    ]);
    const { wears, shown, approach, hold, recover, cuff, reaction, body, manner } = p;
    const read: string = cuff === undefined ? "atWatch" : "nudged";
    const nudging = (share: number): IHandPhrase.IHand => ({
      side: AutoMovieMotionHumanSide.other(wears),
      surface: "indexPad",
      fingers: "eased",
      touch: true,
      at: { type: "segment", link: `${wears}LowerArm`, share, face: "back" },
    });
    return gesturePlay("checkWatch", handPhrase({
      beats: [
        {
          name: "atWatch", approach, ...(cuff === undefined ? { hold } : {}),
          hands: [{ side: wears, fingers: "eased", at: shown }, ...(cuff === undefined ? [] : [nudging(cuff.from)])],
        },
        ...(cuff === undefined ? [] : [{ name: "nudged", approach: cuff.seconds, hold, hands: [nudging(cuff.to)] }]),
        ...(reaction === undefined ? [] : [{ name: "reacted", approach: reaction.seconds, hold: reaction.hold, hands: [] }]),
      ],
      retract: recover, ...(manner === undefined ? {} : { manner }),
    }), "atWatch", [
      ...besides({
        ...body, reached: "atWatch", leave: `${read}Leave`, gaze: { target: { type: "site", site: sided("wrist", wears) }, recruit: "head" },
      }),
      ...(reaction === undefined ? [] : besides({
        ...reaction.body, start: `${read}Leave`, reached: "reacted", leave: "reactedLeave",
      })),
    ]);
  }

  /** The left wrist at an authored frame. */
  export interface IWatchFrame extends IVisit {
    target: Target;
  }
  /** The parameters of a wrist read before the eyes. */
  export interface IReadWatch extends IAutoMovieMotionHumanTemplateParams {
    /** The wrist that wears the watch. */
    readonly wears: AutoMovieHumanSide;

    /** Where that hand is held, such as {@link READING_WRIST}. */
    readonly shown: IHandPlace;

    /**
     * Seconds to there.
     *
     * @exclusiveMinimum 0
     */
    readonly approach: number;

    /**
     * Seconds the watch is read.
     *
     * @exclusiveMinimum 0
     */
    readonly hold: number;

    /**
     * Seconds back.
     *
     * @exclusiveMinimum 0
     */
    readonly recover: number;

    /**
     * The other hand pushes the sleeve back first: shares along the forearm, 0 at the
     * elbow and 1 at the wrist, and the seconds; it is free when absent.
     */
    readonly cuff?: { readonly from: number; readonly to: number; readonly seconds: number };

    /** What the time means to the performer; nothing when absent. */
    readonly reaction?: IReaction;

    /** The head and the face while the watch is read. The eyes and the head look at the wrist. */
    readonly body?: Omit<besides.IBody, "gaze">;
  }

  /** What shows on the performer: the seconds it comes in, how long it stays, and what it is. */
  export interface IReaction {
    readonly seconds: number;
    readonly hold: number;
    readonly body: besides.IBody;
  }

  type Operation = IAutoMovieMotionHumanOperand;

  type Target = IAutoMovieMotionFrameTarget;

  type Hand = IVisit & { hand: AutoMovieHumanSide };

  type Tool = Hand & ITool;

  type Sweep = IStrokes & { to: Target };

  function play(
    name: string, p: IVisit, arrival: string, stroke: number | toolRounds.ICourse["phases"],
    require: IAutoMovieMotionHumanBase.IEntryRequirement, work: readonly Operation[],
  ): IAutoMovieMotionHumanPlay {
    const cut = [
      { window: { start: "relax", end: 1 }, kind: "inertialize", entry: 0 },
    ] as const;
    return {
      name,
      law: {
        type: "human",
        timing: { type: "input" },
        base: AutoMovieMotionHumanBase.entered({ require }),
        parts: [{ type: "inputs", name: "task", over: ["base"] }],
        policy: {
          family: "handToFace",
          overlay: true,
          decisive: arrival,
          interrupts: { stand: cut, walk: cut, gesture: cut, putDown: cut },
        },
      },
      binding: {
        timing: {
          phases: [
            { name: "approach", length: p.approach, fixed: true, event: false },
            ...(typeof stroke === "number" ? [{ name: "ready", length: stroke, fixed: true }] : stroke),
            { name: "strokeEnd", length: p.hold, still: true, fixed: true },
            { name: "relax", length: p.recover, fixed: true },
          ],
          names: {
            ready: arrival === "contact"
              ? ["contact", "strokeStart"]
              : [arrival, "contact", "strokeStart"],
            strokeEnd: "taskEnd",
            relax: "release",
          },
        },
        groups: { task: work },
      },
    };
  }

  function entry(
    hand: AutoMovieHumanSide,
    prop?: string,
  ): IAutoMovieMotionHumanBase.IEntryRequirement {
    return prop === undefined
      ? { free: [hand] }
      : { held: [{ side: hand, prop }] };
  }

  function bow(degrees: number): Operation {
    return AutoMovieMotionHumanPose.add<string>({
      angles: { head: [degrees, 0, 0] },
      start: "start",
      end: "end",
      rise: { start: "start", end: "ready" },
      fall: { start: "relax", end: "end" },
    });
  }

  function reach(
    side: AutoMovieHumanSide, effector: IAutoMovieMotionHumanEffector,
    target: Target, align: "frame" | "contact", sweep?: { to: Target; count: number; touch?: true },
  ): Operation {
    const goal = { effector, target, align };
    const stages: IAutoMovieMotionHumanReach.IStage<string>[] = [];
    if (sweep !== undefined) {
      stages.push(
        {
          type: "goal",
          start: "ready",
          goal,
          ...(sweep.touch ? { touch: true as const } : {}),
        },
        {
          type: "stroke",
          start: "strokeStart",
          end: "strokeEnd",
          count: sweep.count,
          stroke: {
            type: "between",
            from: goal,
            to: { ...goal, target: sweep.to },
          },
        },
      );
    }
    stages.push({
      type: "goal",
      start: sweep === undefined ? "ready" : "strokeEnd",
      end: "relax",
      goal,
    });
    return AutoMovieMotionHumanReach.arm<string>({ side, back: "end", stages });
  }

  /** A hand strokes the skin by itself; a held tool goes round between the two places. */
  function swept(
    name: string, arrival: string, p: Tool & Sweep, surface: IAutoMovieMotionHumanHand.Surface,
    target: Target, align: "frame" | "contact", more: readonly Operation[],
  ): IAutoMovieMotionHumanPlay {
    const { hand, to, strokes, strokeSeconds } = p;
    if (p.prop === undefined)
      return play(name, p, arrival, strokeSeconds, entry(hand), [
        reach(hand, tool(p, surface), target, align, { to, count: strokes }), ...more,
      ]);
    const effector = tool(p, surface);
    const { phases, stages } = toolRounds({
      name: "ready",
      after: "strokeEnd",
      count: strokes,
      seconds: strokeSeconds,
      places: [
        { effector, target, align },
        { effector, target: to, align },
      ],
    });
    return play(name, p, arrival, phases, entry(hand, p.prop), [
      AutoMovieMotionHumanReach.arm<string>({
        side: hand, back: "end",
        // The last round closes where the tool then stays.
        stages: [...stages.slice(0, -1), { type: "goal", start: "strokeEnd", end: "relax", goal: { effector, target, align } }],
      }),
    ]);
  }

  function tool(
    p: Tool,
    surface: IAutoMovieMotionHumanHand.Surface,
  ): IAutoMovieMotionHumanEffector {
    return p.prop === undefined
      ? { type: "hand", side: p.hand, surface }
      : { type: "held", prop: p.prop, site: p.point };
  }

  /**
   * The hand rests on one place of the skin from `from` until it leaves.
   *
   * @todo Waits for a contact whose place runs along a surface. Then the strokes before
   *   `strokeEnd` are a contact too; now they are only the way of the hand.
   */
  function contact(
    subject: string, side: AutoMovieHumanSide, region: AutoMovieHumanoidRegion, from: "ready" | "strokeEnd",
  ): Operation {
    return AutoMovieMotionHumanContact.hold<string>({
      part: side === "left" ? "leftHand" : "rightHand",
      kind: "grip",
      support: { kind: "person", subject, type: "region", region },
      start: from,
      end: "relax",
    });
  }

  /** The back of the wrist up before the chest. The numbers are authored choices. */
  export const READING_WRIST = {
    out: 0.2,
    up: 0.05,
    ahead: 1,
    fingers: { x: -0.9, y: 0.1, z: 0.35 },
    palm: { x: 0, y: -0.8, z: 0.6 },
  } as const satisfies IHandPlace;

  /** Looks at the time. The numbers are authored choices. */
  export const WATCH_READS = {
    neutral: { shown: READING_WRIST, hold: 0.8 },
    relieved: {
      shown: READING_WRIST,
      hold: 0.9,
      reaction: {
        seconds: 0.35,
        hold: 0.5,
        body: { angles: { head: [-6, 0, 0] }, face: GESTURE_FACES.smile },
      },
    },
    late: {
      shown: READING_WRIST,
      hold: 0.5,
      reaction: {
        seconds: 0.2,
        hold: 0.4,
        body: { angles: { head: [-8, 0, 0] }, face: GESTURE_FACES.shocked },
      },
    },
  } as const satisfies Record<string, Pick<IReadWatch, "shown" | "hold" | "reaction">>;

  /**
   * Rub an eye with the pad of the index, along the lid from the inner corner to the outer
   * one and back, with the eye shut.
   *
   * The finger is on the lid at `atEyes`, and again from `taskEnd` until `release`.
   */
  export function rubEyes(p: IRubEyes): IAutoMovieMotionHumanPlay {
    const { hand, eye = hand, strokes, strokeSeconds } = p;
    return play("rubEyes", p, "atEyes", strokeSeconds, entry(hand), [
      reach(hand, { type: "hand", side: hand, surface: "indexPad" }, eyelid(eye, -eyelid.CORNER), "contact",
        { to: eyelid(eye, eyelid.CORNER), count: strokes, touch: true }),
      // The lid is down before the finger comes to it.
      faceShown("rubbedEye", { [sided("eyeBlink", eye)]: 1 }, { onset: "start", hold: "ready", offset: "relax", end: "end" }),
    ]);
  }

  /** The parameters of {@link rubEyes}. */
  export interface IRubEyes extends IVisit, IStrokes {
    /** The hand that rubs. */
    hand: AutoMovieHumanSide;

    /** The eye that is rubbed; the one on the hand's own side when absent. */
    eye?: AutoMovieHumanSide;
  }

  /** A held screen or the hand frame for a mimed display. */
  export type IDisplay = Hand & { prop?: string; target: Target };

  /**
   * Read a phone.
   *
   * With a `target` the screen goes to that frame at `atSheet` under the authored bow of
   * the head. Otherwise the phone is taken from where it lies at `phoneTaken`, or is in the
   * hand already, and its screen is before the eyes from `atSheet`. The display is woken at
   * `woken`, each stroke of the thumb goes from `scroll1` to `scroll1End`, and the last
   * read opens at `read`. A phone that is put away again is let go at `phonePlaced`.
   */
  export function checkPhone(
    p: (IDisplay & { head: number }) | IReadPhone,
  ): IAutoMovieMotionHumanPlay {
    if ("target" in p)
      return play("checkPhone", p, "atSheet", 0, entry(p.hand, p.prop), [bow(p.head), display(p)]);
    const { phone, hand, view, take, raise, glance, wake, scrolls, read, stow, lower, body, manner } = p;
    const strokes: readonly string[] = Array.from(
      { length: scrolls?.count ?? 0 },
      (_, i) => `scroll${i + 1}`,
    );
    const within: readonly IAutoMovieMotionHumanPhases.IPhase<string>[] = [
      ...(wake === undefined ? [] : [
        { name: "waking", length: wake.press, event: false }, { name: "woken", length: wake.hold }, { name: "wokenLeft", length: wake.release, event: false },
      ]),
      ...(scrolls === undefined ? [] : [
        { name: "thumbing", length: scrolls.reach, event: false },
        ...strokes.flatMap((stroke) => [
          { name: stroke, length: scrolls.drag }, { name: `${stroke}End`, length: scrolls.lift }, { name: `${stroke}Up`, length: scrolls.back, event: false },
        ]),
      ]),
      { name: "read", length: read },
    ];
    return workPlay({
      name: "checkPhone", decisive: "atSheet", ...(manner === undefined ? {} : { manner }),
      beats: [
        handledBeat({
          name: "phone", prop: phone, hand, start: take === undefined ? { type: "held" } : { type: "taken", ...take },
          stops: [{ name: "atSheet", seconds: raise, hold: glance, within, move: { type: "at", site: "screen", target: view } }],
          ...(stow === undefined ? { back: lower } : { place: { ...stow, seconds: lower } }),
        }, "start", "end"),
        {
          phases: [],
          operations: [
            ...(wake === undefined ? [] : [AutoMovieMotionHumanHand.driveHeld<string>({
              prop: phone, side: hand, by: { digit: wake.digit, site: "sideButtonPad" },
              start: "waking", time: "woken", holdEnd: "wokenLeft", end: scrolls === undefined ? "read" : "thumbing",
            })]),
            ...(scrolls === undefined ? [] : [AutoMovieMotionHumanHand.sequence<string>({
              side: hand, prop: phone, start: "thumbing", back: "atSheetLeft",
              keys: strokes.flatMap((stroke) => [
                { time: stroke, digits: [thumb(scrolls.from, true)], stop: true },
                { time: `${stroke}End`, digits: [thumb(scrolls.to, false)], stop: true },
                { time: `${stroke}Up`, digits: [thumb(scrolls.hover, false)] },
              ]),
            })]),
            ...besides({
              ...body, reached: "atSheet", leave: "atSheetLeft", gaze: { target: { type: "site", entity: phone, site: "screen" }, recruit: "head" },
            }),
          ],
        },
      ],
    });
  }

  /** The parameters of a phone read before the eyes. */
  export interface IReadPhone extends IAutoMovieMotionHumanTemplateParams {
    readonly phone: IAutoMoviePropRef<"grip" | "topEdge" | "screen" | "sideButtonPad">;

    /** The hand that holds it and whose thumb works the display. */
    readonly hand: AutoMovieHumanSide;

    /** Where the screen is read, +Y out of the glass and +Z down the phone. */
    readonly view: Target;

    /**
     * How it is taken from a pocket or a table, and the seconds to it, those of the
     * performer's `style.transport` when absent. The hand holds the phone already when all
     * of it is absent.
     */
    readonly take?: { readonly grip: "grip" | "topEdge"; readonly reach?: number };

    /**
     * Seconds from there to before the eyes.
     *
     * @exclusiveMinimum 0
     */
    readonly raise: number;

    /**
     * Seconds of the first look.
     *
     * @exclusiveMinimum 0
     */
    readonly glance: number;

    /** The side button pressed to wake the display: the digit, and the seconds down, held and up; it is awake when absent. */
    readonly wake?: { readonly digit: "thumb" | "index"; readonly press: number; readonly hold: number; readonly release: number };

    /** The strokes of the thumb over the glass; none when absent. */
    readonly scrolls?: IScrolls;

    /**
     * Seconds of the last look.
     *
     * @exclusiveMinimum 0
     */
    readonly read: number;

    /** Where the phone is put away; the hand keeps it when absent. */
    readonly stow?: Omit<handledBeat.IPlace, "seconds">;

    /**
     * Seconds down, to there or back to the hand's rest.
     *
     * @exclusiveMinimum 0
     */
    readonly lower: number;

    /** The head, the trunk and the face. The eyes and the head look at the screen. */
    readonly body?: Omit<besides.IBody, "gaze">;
  }

  /** Strokes of the thumb of the holding hand over a display. */
  export interface IScrolls {
    /**
     * How many.
     *
     * @minimum 1
     * @multipleOf 1
     */
    readonly count: number;

    /** Where the pad comes down, where it leaves the glass, and its way back over the glass; +Y out of it. */
    readonly from: Target;
    readonly to: Target;
    readonly hover: Target;

    /** Seconds of the thumb to the glass, over it, off it and back. Each is longer than 0. */
    readonly reach: number;
    readonly drag: number;
    readonly lift: number;
    readonly back: number;
  }

  /**
   * Film with a phone and follow what is filmed.
   *
   * The lens is at its place at `framed` and stays on the target until `filmed`. The thumb
   * starts the recording at `recorded` and stops it at `stopped`.
   */
  export function recordSmartphoneVideo(
    p: IFilming,
  ): IAutoMovieMotionHumanPlay {
    const { phone, hand, second, from, target, follow, raise, settle, start, seconds, stop, lower, body, manner } = p;
    const first: padTap.ITouch = padTap(
      { stem: "start", down: "recorded", lifted: "rolling" },
      start,
    );
    const last: padTap.ITouch = padTap(
      { stem: "stop", down: "stopped", lifted: "filmed" },
      stop,
    );
    const keys = [...first.keys, ...last.keys];
    const window = {
      start: "start",
      end: "end",
      rise: { start: "start", end: "framed" },
      fall: { start: "filmed", end: "end" },
    } as const;
    return workPlay({
      name: "recordSmartphoneVideo", decisive: "rolling", ...(manner === undefined ? {} : { manner }),
      beats: [{
        phases: [
          { name: "start", length: raise }, { name: "framed", length: settle }, ...first.phases, { name: "rolling", length: seconds },
          ...last.phases, { name: "filmed", length: lower },
        ],
        operations: [
          AutoMovieMotionHumanReach.arm<string>({
            side: hand, back: "end",
            stages: [{
              type: "goal", start: "framed", end: "filmed",
              goal: {
                effector: { type: "held", prop: phone, site: "lens" }, align: "frame",
                target: { type: "aimed", at: from, toward: target, roll: from },
              },
            }],
          }),
          ...(second === undefined ? [] : [AutoMovieMotionHumanGrip.on<string>({
            target: { type: "site", entity: phone, site: second }, side: AutoMovieMotionHumanSide.other(hand),
            start: "start", time: "framed", release: "filmed", back: "end", take: false,
          })]),
          ...(keys.length === 0 ? [] : [AutoMovieMotionHumanHand.sequence<string>({ side: hand, prop: phone, back: "end", keys })]),
          ...(follow === undefined ? [] : [AutoMovieMotionHumanTrunk.turn<string>({
            ...window, by: { type: "target", target, track: "live", most: follow.most }, share: "hips", feet: follow.feet,
          })]),
          ...besides({
            ...body, reached: "framed", leave: "filmed", gaze: { target: { type: "site", entity: phone, site: "screen" }, recruit: "head" },
          }),
        ],
      }],
    });
  }

  /** The parameters of {@link recordSmartphoneVideo}. */
  export interface IFilming extends IAutoMovieMotionHumanTemplateParams {
    /** The phone in the hand. */
    readonly phone: IAutoMoviePropRef<"lens" | "screen" | "pinch" | "topEdge">;

    readonly hand: AutoMovieHumanSide;

    /** The end that the other hand holds, for a phone on its side; one hand films when absent. */
    readonly second?: "pinch" | "topEdge";

    /**
     * Where the lens is, best said from the performer's chest so that it goes along with
     * the trunk. The phone's lower end points along its +Z: down to film upright, aside to
     * film on the phone's side.
     */
    readonly from: Target;

    /** What is filmed. The lens follows it as it moves. */
    readonly target: Target;

    /**
     * The trunk turns after the target, by these degrees at the most, with the feet planted
     * or turning on their balls; the arms alone follow when absent.
     */
    readonly follow?: { readonly most: number; readonly feet: "planted" | "pivot" };

    /**
     * Seconds to bring the phone up.
     *
     * @exclusiveMinimum 0
     */
    readonly raise: number;

    /**
     * Seconds to steady it.
     *
     * @exclusiveMinimum 0
     */
    readonly settle: number;

    /** The thumb on the display that starts the recording, and that stops it; not shown when absent. */
    readonly start?: padTap.ITap;
    readonly stop?: padTap.ITap;

    /**
     * Seconds of the film.
     *
     * @exclusiveMinimum 0
     */
    readonly seconds: number;

    /**
     * Seconds back.
     *
     * @exclusiveMinimum 0
     */
    readonly lower: number;

    /** The head, the trunk and the face. The eyes and the head look at the screen. */
    readonly body?: Omit<besides.IBody, "gaze">;
  }

  /** Present the screen at the extended selfie frame. */
  export function selfie(p: IDisplay): IAutoMovieMotionHumanPlay {
    return play("selfie", p, "atCamera", 0, entry(p.hand, p.prop), [
      display(p),
    ]);
  }

  /** The author may leave the operating side to the actual camera grip. */
  export interface IPhotograph extends IVisit {
    prop: string;
    hand?: AutoMovieHumanSide;
    target: Target;
  }

  /** Hold the screen at the nose bridge and aim the lens while supporting the camera. */
  export function photograph(p: IPhotograph): IAutoMovieMotionHumanPlay {
    const { hand, prop, target } = p;
    const by = { type: "holder", prop } as const;
    function camera(
      side: AutoMovieHumanSide,
    ): readonly [Operation, Operation, Operation] {
      const other = side === "left" ? "right" : "left";
      return [
        reach(
          side,
          { type: "held", prop, site: "screen" },
          { type: "site", site: "noseBridge" },
          "contact",
        ),
        AutoMovieMotionHumanLook.aim<string>({
          effector: { type: "held", prop, site: "lens" },
          target,
          axis: { x: 0, y: 1, z: 0 },
          root: side === "left" ? "leftHand" : "rightHand",
          start: "start",
          end: "end",
          rise: { start: "start", end: "ready" },
          fall: { start: "relax", end: "end" },
        }),
        AutoMovieMotionHumanGrip.on<string>({
          side: other,
          target: { type: "site", entity: prop, site: "support" },
          time: "ready",
          release: "relax",
          back: "end",
        }),
      ];
    }
    if (hand !== undefined)
      return play("photograph", p, "atCamera", 0, {
        held: [{ prop, side: hand }], free: [hand === "left" ? "right" : "left"],
      }, camera(hand));
    const left = camera("left");
    const right = camera("right");
    return play(
      "photograph",
      p,
      "atCamera",
      0,
      { held: [{ prop }] },
      left.map((part, index) =>
        AutoMovieMotionHumanReach.side(by, part, right[index]!),
      ),
    );
  }

  /** Keep the lens target and the supporting handle available to the preceding pickup. */
  export function photographPlaying(p: IPhotograph) {
    return {
      ...photograph(p),
      presentation: {
        prop: p.prop,
        ...(p.hand === undefined ? {} : { side: p.hand }),
        handle: "grip",
        point: "screen",
        aim: { site: "lens", target: p.target },
        other: "support",
      },
    };
  }

  function display(p: IDisplay): Operation {
    return reach(
      p.hand,
      p.prop === undefined
        ? { type: "hand", side: p.hand, surface: "grip" }
        : { type: "held", prop: p.prop, site: "screen" },
      p.target,
      "frame",
    );
  }

  function thumb(
    target: Target,
    hold: boolean,
  ): IAutoMovieMotionHumanHand.ISequenceDigit {
    return {
      type: "contact",
      digit: "thumbPad",
      target,
      ...(hold ? {} : { hold }),
    };
  }

  /** Seconds of one puff, measured, between 1.6 and 2.1. */
  export const PUFF: IAutoMovieMotionHumanPhases.Length = SMOKE_PUFF;

  /**
   * Hold a cigarette at the lips for one puff.
   *
   * A mime states where its grip is, because there is no filter to bring to the lips.
   */
  export function smoke(p: Omit<Hand, "hold"> & {
    /**
     * Seconds of the puff; {@link PUFF} when absent.
     *
     * @minimum 0
     */
    hold?: number;
  } & (
    | { prop: string; point: string }
    | { prop?: never; target: Target }
  )): IAutoMovieMotionHumanPlay {
    const visit: Hand = {
      ...p,
      hold: p.hold ?? PUFF,
    };
    return play("smoke", visit, "atMouth", 0, entry(p.hand, p.prop), [
      p.prop === undefined
        ? reach(
            p.hand,
            { type: "hand", side: p.hand, surface: "grip" },
            p.target,
            "frame",
          )
        : reach(
            p.hand,
            { type: "held", prop: p.prop, site: p.point },
            { type: "site", site: "mouth" },
            "contact",
          ),
    ]);
  }

  /**
   * One beat of smoking: strike a match, light a lighter, draw and breathe out, or tap the
   * ash off.
   *
   * The match touches the strip at `set`, leaves it at `struck`, holds its flame to the
   * place from `lit` to `litLeft` and is out at `out`. The lighter sparks at `sparked` and
   * burns from `burning` to `shut`. The filter is at the lips from `puffed`, and the breath
   * goes out from `lowered` to `exhaled`. The ash is tapped at `tap1`, `tap2` and so on.
   *
   * Flame, smoke and ash are not shown.
   */
  export function strikeMatchAndSmokeCycle(
    p: ISmoking,
  ): IAutoMovieMotionHumanPlay {
    switch (p.stage) {
      case "strikeMatch":
        return struck(p);
      case "flickLighter":
        return flicked(p);
      case "inhaleExhale":
        return breathed(p);
      case "tapAsh":
        return tapped(p);
    }
  }

  /** The parameters of {@link strikeMatchAndSmokeCycle}. */
  export type ISmoking = IStrikeMatch | IFlickLighter | IInhaleExhale | ITapAsh;

  /** A match drawn along the box, held to what it lights and shaken out. */
  export interface IStrikeMatch extends IAutoMovieMotionHumanTemplateParams {
    readonly stage: "strikeMatch";

    /** The hand that holds the match; the other one holds the box. */
    readonly hand: AutoMovieHumanSide;

    readonly match: IAutoMoviePropRef<"head">;
    readonly matchbox: IAutoMoviePropRef<"strikeStrip">;

    /** Where the strip is held, +Y out of it and +X along the box. */
    readonly box: Target;

    /**
     * Metres along the strip from its middle where the head comes down and where it leaves,
     * and the way the stick points to it, square to the box: `+Y` out of the strip and `+Z`
     * across it.
     */
    readonly strike: { readonly from: number; readonly to: number; readonly lean: IAutoMovieVector3 };

    /** Metres the head is off the strip before and after. */
    readonly setback: number;

    /** Where the burning head is held, +Y the way the stick points. */
    readonly flame: Target;

    /** The palm of the other hand beside the flame against a wind; it is free when absent. */
    readonly shield?: Omit<IHandPlace, "from">;

    /** The hand as the match is shaken out: both ends of a shake and how many. */
    readonly shake: shakenOut.IShake;

    /**
     * Seconds until the hands are ready, onto the strip, along it, of the flare, to the
     * place, there, away, of all shakes and back. Each is longer than 0.
     */
    readonly pace: Readonly<Record<"ready" | "set" | "strike" | "flare" | "carry" | "light" | "clear" | "shake" | "withdraw", number>>;

    readonly body?: besides.IBody;
  }

  /** A pocket lighter held up, sparked with the thumb and kept burning. */
  export interface IFlickLighter extends IAutoMovieMotionHumanTemplateParams {
    readonly stage: "flickLighter";

    readonly hand: AutoMovieHumanSide;

    /** The lighter in that hand. */
    readonly lighter: IAutoMoviePropRef<"flame" | "wheel" | "valve">;

    /** Where the flame is held, +Y up out of the lighter. */
    readonly flame: Target;

    /** The palm of the other hand beside the flame against a wind; it is free when absent. */
    readonly shield?: Omit<IHandPlace, "from">;

    /** Where the pad of the thumb lies on the rim of the wheel, +Y out of it; it turns with the wheel. */
    readonly rim: Target;

    /** Degrees the wheel is rolled from where it stands, negative against its own turn. */
    readonly roll: number;

    /** Metres the gas lever goes down. */
    readonly valveMetres: number;

    /** Seconds to the place, of the roll, onto the lever, burning, off it and back. Each is longer than 0. */
    readonly pace: Readonly<Record<"raise" | "roll" | "press" | "burn" | "release" | "withdraw", number>>;

    readonly body?: besides.IBody;
  }

  /** A puff, and the breath let out with the hand down. */
  export interface IInhaleExhale extends IAutoMovieMotionHumanTemplateParams {
    readonly stage: "inhaleExhale";

    readonly hand: AutoMovieHumanSide;

    /** The cigarette in that hand. */
    readonly cigarette: IAutoMoviePropRef<"mouth">;

    /**
     * Seconds of the puff; {@link PUFF} when absent.
     *
     * @exclusiveMinimum 0
     */
    readonly puff?: number;

    /** Where the hand rests while the breath goes out, such as {@link SMOKING_REST}. */
    readonly rest: IHandPlace;

    /** What the head and the face do as it goes out, such as {@link EXHALE}. */
    readonly exhale: besides.IBody;

    /** Seconds to the lips, down, of the breath and back. Each is longer than 0. */
    readonly pace: Readonly<Record<"raise" | "lower" | "breathe" | "withdraw", number>>;
  }

  /** The index tapping a cigarette over an ashtray. */
  export interface ITapAsh extends IAutoMovieMotionHumanTemplateParams {
    readonly stage: "tapAsh";

    readonly hand: AutoMovieHumanSide;

    /** The cigarette in that hand. */
    readonly cigarette: IAutoMoviePropRef<"flame">;

    readonly ashtray: IAutoMoviePropRef<"inside">;

    /** Metres the lit end is held above the floor of the tray. */
    readonly over: number;

    /** The way the lit end points, `y`, and its turn about that, `z`, on the performer's heading, such as {@link INTO_TRAY}. */
    readonly pointed: { readonly y: IAutoMovieVector3; readonly z: IAutoMovieVector3 };

    /** Where the pad of the index strikes the cigarette, +Y out of its side. */
    readonly struck: Target;

    /** The index off the cigarette: its flexion from the knuckle to the tip, in degrees. */
    readonly raised: readonly [number, number, number];

    /**
     * How often it taps.
     *
     * @minimum 1
     * @multipleOf 1
     */
    readonly taps: number;

    /** Seconds to the tray, of a tap down, of the finger's way up and back. Each is longer than 0. */
    readonly pace: Readonly<Record<"reach" | "tap" | "lift" | "withdraw", number>>;

    readonly body?: besides.IBody;
  }

  /** A hand with a cigarette before the chest. The numbers are authored choices. */
  export const SMOKING_REST = {
    out: 0.9,
    up: 0.1,
    ahead: 0.7,
    fingers: { x: -0.2, y: 0.9, z: 0.3 },
    palm: { x: -0.9, y: 0, z: 0.3 },
  } as const satisfies IHandPlace;

  /** A cigarette that slants down and ahead, and the index raised over it. The numbers are authored choices. */
  export const INTO_TRAY = {
    pointed: { y: { x: 0, y: -0.7, z: 0.7 }, z: { x: 0, y: -0.7, z: -0.7 } },
    raised: [5, 25, 15],
  } as const satisfies Pick<ITapAsh, "pointed" | "raised">;

  /** Smoke let out up and aside. The numbers are authored choices. */
  export const EXHALE = {
    angles: { head: [-12, 0, 15] },
    face: GESTURE_FACES.blowing,
  } as const satisfies besides.IBody;

  /** Stop the lighter ahead of the lips without declaring contact. */
  export function lightCigarette(
    p: Tool & { target: Target },
  ): IAutoMovieMotionHumanPlay {
    return play("lightCigarette", p, "atFlame", 0, entry(p.hand, p.prop), [
      reach(p.hand, tool(p, "palm"), p.target, "frame"),
    ]);
  }

  /** Sweep the working tip across the lips and back. */
  export function applyLipstick(
    p: Tool & Sweep & { subject: string },
  ): IAutoMovieMotionHumanPlay {
    return swept(
      "applyLipstick",
      "atMouth",
      p,
      "indexTip",
      { type: "site", site: "mouth" },
      "contact",
      [contact(p.subject, p.hand, "mouth", "strokeEnd")],
    );
  }

  /** Stroke both cheeks with flat palms. */
  export function applyCream(p: IVisit & IStrokes & {
    subject: string; left: Target; right: Target;
  }): IAutoMovieMotionHumanPlay {
    const hands = ["left", "right"] as const;
    return play(
      "applyCream",
      p,
      "atFace",
      p.strokeSeconds,
      { free: hands },
      hands.flatMap((side) => {
        const site = side === "left" ? "cheekLeft" : "cheekRight";
        return [
          AutoMovieMotionHumanHand.shape<string>({
            side,
            shape: "flat",
            start: "start",
            end: "end",
          }),
          reach(
            side,
            { type: "hand", side, surface: "palm" },
            { type: "site", site },
            "contact",
            { to: p[side], count: p.strokes },
          ),
          contact(p.subject, side, site, "strokeEnd"),
        ];
      }),
    );
  }

  /** Bow to the tissue or miming palm and recover after release. */
  export function blowNose(
    p: Tool & { subject: string; head: number },
  ): IAutoMovieMotionHumanPlay {
    return play("blowNose", p, "atNose", 0, entry(p.hand, p.prop), [
      bow(p.head),
      reach(p.hand, tool(p, "palm"), { type: "site", site: "nose" }, "contact"),
      ...(p.prop === undefined ? [contact(p.subject, p.hand, "nose", "ready")] : []),
    ]);
  }

  /** Fan beside the face with a free palm or a held fan. */
  export function fanSelf(
    p: Tool & Sweep & { target: Target },
  ): IAutoMovieMotionHumanPlay {
    return swept("fanSelf", "atFace", p, "palm", p.target, "frame", []);
  }

  function struck(p: IStrikeMatch): IAutoMovieMotionHumanPlay {
    const { hand, match, matchbox, box, strike, setback, flame, shield, shake, pace, body, manner } = p;
    const helper: AutoMovieHumanSide = AutoMovieMotionHumanSide.other(hand);
    const head: IAutoMovieMotionHumanEffector = {
      type: "held",
      prop: match,
      site: "head",
    };
    /** A place by the strip whose +Z runs along the box and whose +Y is the way the stick points. */
    const strip = (along: number, out: number): Target => ({
      type: "proportional",
      of: { type: "site", entity: matchbox, site: "strikeStrip" },
      x: { metres: along },
      y: { metres: out },
      facing: { z: { x: 1, y: 0, z: 0 }, y: strike.lean },
    });
    const hold = (
      start: string,
      target: Target,
      end?: string,
    ): IAutoMovieMotionHumanReach.IStage<string> =>
      ({
        type: "goal",
        start,
        ...(end === undefined ? {} : { end }),
        goal: { effector: head, target, align: "frame" },
      });
    return workPlay({
      name: "strikeMatchAndSmokeCycle",
      decisive: "struck",
      ...(manner === undefined ? {} : { manner }),
      beats: [
        {
          phases: [
            { name: "start", length: pace.ready },
            { name: "readied", length: pace.set, event: false },
            { name: "set", length: pace.strike },
            { name: "struck", length: pace.flare },
            { name: "flared", length: pace.carry },
            { name: "lit", length: pace.light },
            { name: "litLeft", length: pace.clear, event: false },
            { name: "shaking", length: pace.shake },
            { name: "out", length: pace.withdraw },
          ],
          operations: [
            AutoMovieMotionHumanReach.arm<string>({
              side: hand,
              back: "end",
              stages: [
                hold("readied", strip(strike.from, setback)),
                hold("set", strip(strike.from, 0)),
                {
                  type: "trace",
                  effector: head,
                  frame: strip(0, 0),
                  start: "set",
                  end: "struck",
                  align: "frame",
                  path: {
                    type: "polyline",
                    points: [
                      { x: 0, y: 0, z: strike.from },
                      { x: 0, y: 0, z: strike.to },
                    ],
                  },
                },
                hold("flared", strip(strike.to, setback)),
                hold("lit", flame, "litLeft"),
                ...shakenOut(hand, shake, "shaking", "out"),
              ],
            }),
            AutoMovieMotionHumanReach.arm<string>({
              side: helper,
              back: "end",
              stages: [
                {
                  type: "goal",
                  start: "readied",
                  end: "flared",
                  goal: {
                    effector: {
                      type: "held",
                      prop: matchbox,
                      site: "strikeStrip",
                    },
                    target: box,
                    align: "frame",
                  },
                },
                ...(shield === undefined ? [] : [cupped(helper, shield, flame, "lit", "litLeft")]),
              ],
            }),
            ...besides({ ...body, reached: "readied", leave: "out" }),
          ],
        },
      ],
    });
  }

  /** The palm of one hand beside a flame. */
  function cupped(
    side: AutoMovieHumanSide, place: Omit<IHandPlace, "from">, flame: Target, start: string, end: string,
  ): IAutoMovieMotionHumanReach.IStage<string> {
    return {
      type: "goal",
      start,
      end,
      goal: {
        effector: { type: "hand", side, surface: "palm" },
        align: "frame",
        target: handPlace(side, { ...place, from: { frame: flame } }),
      },
    };
  }

  function flicked(p: IFlickLighter): IAutoMovieMotionHumanPlay {
    const { hand, lighter, flame, shield, rim, roll, valveMetres, pace, body, manner } = p;
    const helper: AutoMovieHumanSide = AutoMovieMotionHumanSide.other(hand);
    const valve: Target = { type: "site", entity: lighter, site: "valve" };
    return workPlay({
      name: "strikeMatchAndSmokeCycle", decisive: "burning", ...(manner === undefined ? {} : { manner }),
      beats: [{
        phases: [
          { name: "start", length: pace.raise }, { name: "raised", length: pace.roll }, { name: "sparked", length: pace.press },
          { name: "burning", length: pace.burn }, { name: "shut", length: pace.release }, { name: "lowered", length: pace.withdraw, event: false },
        ],
        operations: [
          AutoMovieMotionHumanReach.arm<string>({
            side: hand, back: "end",
            stages: [{
              type: "goal", start: "raised", end: "lowered",
              goal: { effector: { type: "held", prop: lighter, site: "flame" }, target: flame, align: "frame" },
            }],
          }),
          AutoMovieMotionHumanMechanism.drive<string>({
            prop: lighter, articulation: "wheel",
            keys: [{ time: "raised", travel: 0, stop: true }, { time: "sparked", travel: roll, stop: true }],
          }),
          AutoMovieMotionHumanMechanism.drive<string>({
            prop: lighter, articulation: "valve",
            keys: [
              { time: "sparked", travel: 0, stop: true }, { time: "burning", travel: valveMetres, stop: true },
              { time: "shut", travel: valveMetres, stop: true }, { time: "lowered", travel: 0, stop: true },
            ],
          }),
          AutoMovieMotionHumanHand.sequence<string>({
            side: hand, prop: lighter, back: "end",
            keys: [
              { time: "raised", digits: [thumb(rim, true)], stop: true }, { time: "sparked", digits: [thumb(rim, false)] },
              { time: "burning", digits: [thumb(valve, true)], stop: true }, { time: "shut", digits: [thumb(valve, true)], stop: true },
              { time: "lowered", digits: [thumb(valve, false)], stop: true },
            ],
          }),
          ...(shield === undefined ? [] : [AutoMovieMotionHumanReach.arm<string>({
            side: helper, back: "end", stages: [cupped(helper, shield, flame, "raised", "shut")],
          })]),
          ...besides({ ...body, reached: "raised", leave: "shut" }),
        ],
      }],
    });
  }

  function breathed(p: IInhaleExhale): IAutoMovieMotionHumanPlay {
    const { hand, cigarette, puff = PUFF, rest, exhale, pace, manner } = p;
    return workPlay({
      name: "strikeMatchAndSmokeCycle",
      decisive: "puffed",
      ...(manner === undefined ? {} : { manner }),
      beats: [
        {
          phases: [
            { name: "start", length: pace.raise },
            { name: "puffed", length: puff },
            { name: "puffLeft", length: pace.lower, event: false },
            { name: "lowered", length: pace.breathe },
            { name: "exhaled", length: pace.withdraw },
          ],
          operations: [
            AutoMovieMotionHumanReach.arm<string>({
              side: hand,
              back: "end",
              stages: [
                {
                  type: "goal",
                  start: "puffed",
                  end: "puffLeft",
                  goal: {
                    effector: { type: "held", prop: cigarette, site: "mouth" },
                    target: { type: "site", site: "mouth" },
                    align: "contact",
                  },
                },
                {
                  type: "goal",
                  start: "lowered",
                  end: "exhaled",
                  goal: {
                    effector: { type: "hand", side: hand, surface: "palm" },
                    target: handPlace(hand, rest),
                    align: "frame",
                  },
                },
              ],
            }),
            ...besides({ ...exhale, start: "puffLeft", reached: "lowered", leave: "exhaled" }),
          ],
        },
      ],
    });
  }

  function tapped(p: ITapAsh): IAutoMovieMotionHumanPlay {
    const { hand, cigarette, ashtray, over, pointed, struck: place, raised: flexion, taps, pace, body, manner } = p;
    const tray: Target = { type: "site", entity: ashtray, site: "inside" };
    const names: readonly string[] = Array.from(
      { length: taps },
      (_, i) => `tap${i + 1}`,
    );
    const raised: IAutoMovieMotionHumanHand.ISequenceDigit = {
      type: "pose",
      digit: "index",
      flexion,
    };
    return workPlay({
      name: "strikeMatchAndSmokeCycle", decisive: "tap1", ...(manner === undefined ? {} : { manner }),
      beats: [{
        phases: [
          { name: "start", length: pace.reach }, { name: "overTray", length: pace.tap },
          ...names.flatMap((
            name,
            i,
          ): IAutoMovieMotionHumanPhases.IPhase<string>[] => [
            { name, length: pace.lift }, { name: `${name}Up`, length: i === taps - 1 ? pace.withdraw : pace.tap, event: false },
          ]),
        ],
        operations: [
          AutoMovieMotionHumanReach.arm<string>({
            side: hand, back: "end",
            stages: [{
              type: "goal", start: "overTray", end: `tap${taps}Up`,
              goal: {
                effector: { type: "held", prop: cigarette, site: "flame" }, align: "frame",
                target: {
                  type: "proportional", of: { type: "link", link: "chest" }, axes: "heading",
                  x: { from: tray }, y: { from: tray, metres: over }, z: { from: tray }, facing: pointed,
                },
              },
            }],
          }),
          AutoMovieMotionHumanHand.sequence<string>({
            side: hand, prop: cigarette, back: "end",
            keys: [
              { time: "overTray", digits: [raised], stop: true },
              ...names.flatMap((
                name,
              ): IAutoMovieMotionHumanHand.ISequenceKey<string>[] => [
                { time: name, digits: [{ type: "contact", digit: "indexPad", target: place, hold: false }], stop: true },
                { time: `${name}Up`, digits: [raised], stop: true },
              ]),
            ],
          }),
          ...besides({ ...body, reached: "overTray", leave: `tap${taps}Up` }),
        ],
      }],
    });
  }
}
