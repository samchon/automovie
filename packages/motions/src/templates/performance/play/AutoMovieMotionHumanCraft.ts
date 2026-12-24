import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanDriveKeys,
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

import { besides } from "../../../internal/gesture/besides";
import { WORLD_FRAME } from "../../../internal/play/WORLD_FRAME";
import { heldDrive } from "../../../internal/play/heldDrive";
import { sided } from "../../../internal/social-act/sided";
import { heldPlace } from "../../../internal/work/heldPlace";
import { workPlay } from "../../../internal/work/workPlay";
import { AutoMovieMotionHumanMechanism as Mechanism } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanMechanism";
import { AutoMovieMotionHumanLook as Look } from "../../../primitives/human/authoring/gaze/AutoMovieMotionHumanLook";
import { AutoMovieMotionHumanHand as Hand } from "../../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanBase as Base } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanReach as Reach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanSide } from "../../../primitives/human/body/AutoMovieMotionHumanSide";

type Operand = IAutoMovieMotionHumanOperand<string>;
type Phase = IAutoMovieMotionHumanPhases.IPhase<string>;
type Stage = IAutoMovieMotionHumanReach.IStage<string>;

const { other } = AutoMovieMotionHumanSide;

/** Work of a hand or a tool on a surface, of both hands on turning clay, and of a tape along an edge. */
export namespace AutoMovieMotionHumanCraft {
  /** A place in the axes of the surface, in metres from its origin. Each is 0 when absent. */
  export interface IPlace {
    readonly x?: number;

    /** Out of the surface where the frame's +Y is; into it below 0. */
    readonly y?: number;

    readonly z?: number;
  }

  /** How the working site is held, in the axes of the surface it works on. */
  export interface IAttitude {
    /** Where its +Z points, such as from the butt of a brush to its tip. */
    readonly forward: IAutoMovieVector3;

    /** Where its +Y looks, as near as `forward` allows. A pad, a palm or a grit face looks into the surface. */
    readonly up: IAutoMovieVector3;
  }

  /** The straight way to the next place. */
  export interface IWay {
    readonly to: IPlace;

    /** @exclusiveMinimum 0 */
    readonly seconds: number;
  }

  /**
   * From the first place through every other one, at rest for a moment at each.
   *
   * Taps are ways off the surface and onto it again.
   *
   * @todo Waits for the engine to let a frame follow a declared path in any frame, with its
   *   attitude along it, its time, its distance to the surface and a pressure on it. Then a
   *   curve is drawn without a rest at each place, and the pressure of the tool is stated.
   */
  export interface IThrough {
    readonly type: "through";

    readonly from: IPlace;

    /** @minItems 1 */
    readonly ways: readonly IWay[];
  }

  /** To another place and back, over and over. */
  export interface IStrokes {
    readonly type: "strokes";

    /** Where every stroke starts and ends. */
    readonly from: IPlace;

    /** Where every stroke turns back. */
    readonly to: IPlace;

    /**
     * @minimum 1
     * @multipleOf 1
     */
    readonly count: number;

    /** Seconds of the way out and of the way back of one stroke. Each is longer than 0. */
    readonly seconds: Readonly<Record<"out" | "back", number>>;

    /** How much further each stroke reaches on its way out than the one before it, such as deeper into a cut, and comes back there; all are in one place when absent. */
    readonly step?: IPlace;
  }

  /** One piece of work on a surface. */
  export interface IPass {
    /** Names its instants. */
    readonly name: string;

    /** The surface: its origin on it and +Y out of it. The axes of a cut have +Z along the blade. */
    readonly on: IAutoMovieMotionFrameTarget;

    readonly path: IThrough | IStrokes;

    readonly attitude: IAttitude;

    /**
     * Seconds of the way to it.
     *
     * @exclusiveMinimum 0
     */
    readonly approach: number;

    /** How it comes off the surface at its last place; it goes straight on to the next work when absent. */
    readonly clear?: {
      /**
       * Metres along +Y.
       *
       * @exclusiveMinimum 0
       */
      readonly metres: number;

      /** @exclusiveMinimum 0 */
      readonly seconds: number;
    };

    /** A digit of the working hand that rests on the surface meanwhile; none when absent. */
    readonly brace?: { readonly digit: IAutoMovieMotionHumanHand.DigitSurface; readonly at: IPlace };
  }

  /** A surface of the other hand lies at places in turn. */
  export interface ILaid {
    readonly type: "laid";

    readonly surface: IAutoMovieMotionHumanHand.Surface;

    /** @minItems 1 */
    readonly places: readonly {
      /** +Y out of what it lies on. */
      readonly on: IAutoMovieMotionFrameTarget;

      /** The instants it is there. The second one is that of a later place at the most. */
      readonly from: string;

      /** It passes on at `from` when absent. */
      readonly until?: string;
    }[];
  }

  /** The other hand holds a prop at a place, such as a palette, from the first work to the end. */
  export interface IHeldAt {
    readonly type: "held";

    /** In that hand as the action is entered. */
    readonly prop: string;

    readonly site: string;

    /** The frame of the site, or a place in the measures of the holder. */
    readonly at: IAutoMovieMotionFrameTarget | heldPlace.IPlace;

    /** The site's +Y stays vertical and the prop may turn about it; it is held in its whole attitude when absent. */
    readonly level?: true;
  }

  /** The other hand turns or slides what carries the work, by a handle on it. */
  export interface ITurned extends Pick<
    IAutoMovieMotionHumanDriveKeys<string>,
    "prop" | "articulation" | "keys"
  > {
    readonly type: "turned";

    /** The site it holds from the first work to the last. */
    readonly handle: string;
  }

  /** One footfall, measured from where that sole was as the action was entered. */
  export interface IStep {
    readonly foot: AutoMovieHumanSide;

    /** Metres ahead; back when negative. */
    readonly ahead: number;

    readonly leave: string;

    readonly land: string;
  }

  export interface IWorkSurface extends IAutoMovieMotionHumanTemplateParams {
    readonly hand: AutoMovieHumanSide;

    /** A site of a tool that is in the hand as the action is entered, or a surface of the hand itself. */
    readonly by:
      | { readonly type: "tool"; readonly prop: string; readonly site: string }
      | { readonly type: "hand"; readonly surface: IAutoMovieMotionHumanHand.Surface };

    /** @minItems 1 */
    readonly passes: readonly IPass[];

    /**
     * Seconds until the working arm is back.
     *
     * @exclusiveMinimum 0
     */
    readonly withdraw: number;

    /** What the other hand does; nothing when absent. */
    readonly other?: ILaid | IHeldAt | ITurned;

    /** Further instants after the working arm is back, each with the seconds that follow it; none when absent. */
    readonly moments?: readonly { readonly name: string; readonly seconds: number }[];

    /** What is looked at between two instants, in order; the eyes stay free when absent. */
    readonly looks?: readonly { readonly target: IAutoMovieMotionFrameTarget; readonly from: string; readonly until: string }[];

    /** A tilt of the head: degrees to its left, to its right below 0. */
    readonly tilt?: { readonly degrees: number } & Readonly<Record<"start" | "reached" | "leave" | "end", string>>;

    /** Steps in the order they land; the feet stay where they are when absent. */
    readonly steps?: {
      /**
       * Metres a foot clears the floor by.
       *
       * @exclusiveMinimum 0
       */
      readonly lift: number;

      /** @minItems 1 */
      readonly falls: readonly IStep[];
    };

    /** The rest of the body over the work, from the first of it to the last. */
    readonly body?: Omit<besides.IBody, "gaze">;
  }

  /**
   * Work on a surface with a tool or with the hand itself: paint, draw, carve, model, saw, sand, scrub.
   *
   * A pass is at its first place at `<name>`, at the end of its first way at `<name>At1` and so
   * on, at its last place at `<name>Left` and off the surface at `<name>Clear`. A stroke turns
   * back at `<name>Out1` and is back at `<name>Back1`, and so on. The working arm is back at the
   * first of `moments`, or at the end without them.
   *
   * @example
   *   // Six strokes of a saw at 45 degrees, each 2 mm deeper. The cut's +X runs ahead along its line.
   *   const pass: AutoMovieMotionHumanCraft.IPass = {
   *     name: "sawing", approach: 1, on: { type: "proportional", of: cut, yaw: 90, pitch: 45 },
   *     path: { type: "strokes", from: { z: -0.13 }, to: { z: 0.13 }, count: 6, seconds: { out: 0.45, back: 0.45 }, step: { y: -0.002 } },
   *     attitude: { forward: { x: 1, y: 0, z: 0 }, up: { x: 0, y: -1, z: 0 } },
   *   };
   * @param props The hand, what it works with, each pass and what the rest of the body does.
   * @returns The play. A tool stays in the hand. The surface does not change and no trace is shown.
   */
  export function workSurface(props: IWorkSurface): IAutoMovieMotionHumanPlay {
    const { hand, by, passes, withdraw, other: aside, moments = [], looks = [], tilt, steps, body, manner } = props;
    const effector: IAutoMovieMotionHumanEffector = by.type === "tool"
      ? { type: "held", prop: by.prop, site: by.site }
      : { type: "hand", side: hand, surface: by.surface };
    const phases: Phase[] = [{ name: "start", length: passes[0]!.approach }];
    const stages: Stage[] = [];
    const first: string = passes[0]!.name;
    let last: string = first;
    for (const [i, { name, on, path, attitude, clear }] of passes.entries()) {
      const after: number = passes[i + 1]?.approach ?? withdraw;
      const meet = (time: string, place: IPlace): void => {
        stages.push({
          type: "goal",
          start: time,
          end: time,
          goal: {
            effector,
            target: {
              ...placed(on, place),
              facing: { z: attitude.forward, y: attitude.up },
            },
            align: "frame",
          },
        });
      };
      const row: readonly IMark[] = path.type === "through"
        ? wayMarks(name, path)
        : strokeMarks(name, path);
      for (const [k, { time, place }] of row.entries()) {
        phases.push({
          name: time,
          length: row[k + 1]?.seconds ?? clear?.seconds ?? after,
        });
        meet(time, place);
      }
      const { place } = row.at(-1)!;
      last = `${name}Left`;
      if (clear === undefined) continue;
      last = `${name}Clear`;
      phases.push({ name: last, length: after });
      meet(last, { ...place, y: (place.y ?? 0) + clear.metres });
    }
    phases.push(
      ...moments.map(({ name, seconds }) => ({ name, length: seconds })),
    );
    return workPlay({
      name: "workSurface", decisive: first, ...(manner === undefined ? {} : { manner }),
      ...(steps === undefined ? {} : {
        base: Base.footwork<string>({ start: "start", end: "end", lift: steps.lift, steps: steps.falls.map(soleStep) }),
      }),
      beats: [{
        phases,
        operations: [
          Reach.arm<string>({ side: hand, start: "start", back: moments[0]?.name ?? "end", stages }),
          ...(aside === undefined ? [] : asideOf(aside, other(hand), first, last)),
          ...passes.flatMap(({ name, on, clear, brace }, i) => {
            if (brace === undefined) return [];
            const digits = [{ type: "contact", digit: brace.digit, target: placed(on, brace.at) }] as const;
            return [Hand.sequence<string>({
              side: hand, start: name, back: clear === undefined ? (passes[i + 1]?.name ?? moments[0]?.name ?? "end") : `${name}Clear`,
              keys: [{ time: name, digits, stop: true }, { time: `${name}Left`, digits, stop: true }],
            })];
          }),
          ...looks.map(({ target, from, until }) => Look.at<string>({ target, recruit: "head", start: from, end: until })),
          ...(tilt === undefined ? [] : [Look.tilt<string>({
            start: tilt.start, end: tilt.end, rise: { start: tilt.start, end: tilt.reached }, fall: { start: tilt.leave, end: tilt.end },
            roll: tilt.degrees, toward: "left",
          })]),
          ...besides({ ...body, reached: first, leave: last }),
        ],
      }],
    });
  }

  /** A hand on turning clay: a place about the axis, which does not turn with it. */
  export interface IClayHand {
    /** What of the hand is on the clay. */
    readonly surface: IAutoMovieMotionHumanHand.Surface;

    /** Metres from the axis along the +X of `axis`. */
    readonly x: number;

    /** Metres from the axis along its +Z. */
    readonly z: number;

    /** Metres above the rim; below it when negative. */
    readonly up: number;

    /** Where the clay faces there, in the axes of `axis`. */
    readonly out: IAutoMovieVector3;

    /** Where the fingers point, as near as `out` allows. */
    readonly fingers: IAutoMovieVector3;
  }

  /** One pass of both hands over the turning clay. */
  export interface IClayPass {
    /** What the pass does, such as `center`, `open`, `pull` or `collar`. It names its instants. */
    readonly name: string;

    /**
     * Seconds the hands take to it.
     *
     * @exclusiveMinimum 0
     */
    readonly approach: number;

    /** @exclusiveMinimum 0 */
    readonly seconds: number;

    /** Where each hand is as the pass opens and as it ends; it stays where it is when `to` is absent. */
    readonly hands: Readonly<Record<AutoMovieHumanSide, { readonly from: IClayHand; readonly to?: IClayHand }>>;
  }

  export interface IThrowClay extends IAutoMovieMotionHumanTemplateParams {
    /** The vertical axis the clay turns about, +Y up. It does not turn itself. */
    readonly axis: IAutoMovieMotionFrameTarget;

    /** A place at the height of the rim of the clay. It is followed as the wall rises. */
    readonly rim: IAutoMovieMotionFrameTarget;

    /** @minItems 1 */
    readonly passes: readonly IClayPass[];

    /**
     * The joints that move with the work, such as the wheel's head and the clay's wall, each by its
     * own travels on the instants of the passes.
     *
     * @todo Waits for a joint that turns at a stated speed between two instants. Then the speed of
     *   the wheel is stated once instead of its travel at each instant.
     * @todo Waits for a material whose shape changes under the hands. Then the clay opens and
     *   narrows where the fingers press; today only a joint of its model moves its wall.
     */
    readonly drives: readonly IAutoMovieMotionHumanDriveKeys<string>[];

    /** The elbows are held on the inner sides of the potter's own thighs through all passes. */
    readonly brace: boolean;

    /** The rest of the body over the wheel. */
    readonly body?: besides.IBody;

    /**
     * Seconds until the hands are back.
     *
     * @exclusiveMinimum 0
     */
    readonly withdraw: number;
  }

  /**
   * Shape clay on a turning wheel with both hands, seated before it.
   *
   * A pass lasts from `<name>` to `<name>Done`.
   *
   * @param props The axis and the rim of the clay, the passes and what turns meanwhile.
   * @returns The play. The clay changes only as far as a joint of its model moves it.
   */
  export function throwClay(props: IThrowClay): IAutoMovieMotionHumanPlay {
    const { axis, rim, passes, drives, brace, body, withdraw, manner } = props;
    const first: string = passes[0]!.name;
    const last: string = `${passes.at(-1)!.name}Done`;
    const arm = (side: AutoMovieHumanSide): Operand => Reach.arm<string>({
      side, start: "start", back: "end",
      ...(brace ? {
        brace: {
          start: first, end: last,
          goal: { effector: { type: "elbow", side }, target: { type: "site", site: sided("thighInner", side) }, align: "contact" },
        },
      } : {}),
      stages: passes.flatMap(({ name, hands }): readonly Stage[] => {
        const { from, to } = hands[side];
        const on = (
          start: string,
          end: string,
          { surface, x, z, up, out, fingers }: IClayHand,
        ): Stage => ({
          type: "goal", start, end,
          goal: {
            effector: { type: "hand", side, surface }, align: "contact", track: "live",
            target: {
              type: "proportional", of: axis, x: { metres: x }, y: { from: rim, metres: up }, z: { metres: z },
              facing: { y: out, z: fingers, exact: "y" },
            },
          },
        });
        const done: string = `${name}Done`;
        return to === undefined ? [on(name, done, from)] : [on(name, name, from), on(done, done, to)];
      }),
    });
    return workPlay({
      name: "throwClay", decisive: first, base: Base.requireStationarySeatAndFeet(), ...(manner === undefined ? {} : { manner }),
      beats: [{
        phases: [
          { name: "start", length: passes[0]!.approach },
          ...passes.flatMap(({ name, seconds }, i) => [
            { name, length: seconds }, { name: `${name}Done`, length: passes[i + 1]?.approach ?? withdraw },
          ]),
        ],
        operations: [
          ...drives.map((drive) => Mechanism.drive<string>(drive)), arm("left"), arm("right"),
          ...besides({ ...body, reached: first, leave: last }),
        ],
      }],
    });
  }

  export interface IMeasureByTape extends IAutoMovieMotionHumanTemplateParams {
    /** The hand that holds the case as the action is entered. */
    readonly hand: AutoMovieHumanSide;

    readonly tape: IAutoMoviePropRef<"bladeExtension" | "bladeLockPad" | "caseGrip" | "hookTip">;

    /** The end of what is measured, that the hook catches, +Y out of its face. The case stands with its lock toward +Z. */
    readonly end: IAutoMovieMotionFrameTarget;

    /** Where the other hand keeps the hook on, +Y toward that finger, and with what. */
    readonly hook: { readonly at: IAutoMovieMotionFrameTarget; readonly surface: IAutoMovieMotionHumanHand.DigitSurface };

    /**
     * Metres of blade that are drawn out.
     *
     * @exclusiveMinimum 0
     */
    readonly length: number;

    /** The rest of the body as the length is read. */
    readonly body?: besides.IBody;

    /** Seconds to the end, of the draw, of the thumb going down and up, of the reading, of the recoil and until the arms are back. Each is longer than 0. */
    readonly pace: Readonly<Record<"approach" | "draw" | "lock" | "read" | "recoil" | "withdraw", number>>;
  }

  /**
   * Measure a length with a pull-out tape: hook it on, draw it out, lock it, read it and let it in again.
   *
   * The tape is on the end at `hooked`, out at `drawn`, locked at `locked`, read until `read`,
   * free at `unlocked` and in again at `recoiled`.
   *
   * @param props The tape, the end it catches, the length and the paces.
   * @returns The play. The tape stays in the hand.
   */
  export function measureByTape(
    props: IMeasureByTape,
  ): IAutoMovieMotionHumanPlay {
    const { tape, hand, end, hook, length, body, pace, manner } = props;
    const free: AutoMovieHumanSide = other(hand);
    return workPlay({
      name: "measureByTape", decisive: "locked", ...(manner === undefined ? {} : { manner }),
      beats: [{
        phases: [
          { name: "start", length: pace.approach }, { name: "hooked", length: pace.draw }, { name: "drawn", length: pace.lock },
          { name: "locked", length: pace.read }, { name: "read", length: pace.lock }, { name: "unlocked", length: pace.recoil },
          { name: "recoiled", length: pace.withdraw },
        ],
        operations: [
          Mechanism.drive<string>({
            prop: tape, articulation: "bladeExtension",
            keys: [
              { time: "hooked", travel: 0, stop: true }, { time: "drawn", travel: length, stop: true },
              { time: "unlocked", travel: length, stop: true }, { time: "recoiled", travel: 0, stop: true },
            ],
          }),
          // The hook stays on the end, so the blade that comes out takes the case along.
          Reach.arm<string>({
            side: hand, start: "start", back: "end",
            stages: [{
              type: "goal", start: "hooked", end: "recoiled",
              goal: { effector: { type: "held", prop: tape, site: "hookTip" }, target: end, align: "contact", track: "live" },
            }],
          }),
          Hand.driveHeld<string>({
            prop: tape, side: hand, by: { digit: "thumb", site: "bladeLockPad" }, start: "drawn", time: "locked", holdEnd: "read", end: "unlocked",
          }),
          Reach.arm<string>({
            side: free, start: "start", back: "end",
            stages: [{
              type: "goal", start: "hooked", end: "recoiled",
              goal: { effector: { type: "hand", side: free, surface: hook.surface }, target: hook.at, align: "contact" },
            }],
          }),
          ...besides({ ...body, start: "drawn", reached: "locked", leave: "read", end: "unlocked" }),
        ],
      }],
    });
  }

  /** A place of a pass with its instant and the seconds of the way that led to it. */
  interface IMark {
    readonly time: string;
    readonly place: IPlace;
    readonly seconds?: number;
  }

  function wayMarks(name: string, { from, ways }: IThrough): readonly IMark[] {
    return [
      { time: name, place: from },
      ...ways.map(({ to, seconds }, i) => ({ time: i === ways.length - 1 ? `${name}Left` : `${name}At${i + 1}`, place: to, seconds })),
    ];
  }

  function strokeMarks(
    name: string,
    { from, to, count, seconds, step = {} }: IStrokes,
  ): readonly IMark[] {
    const moved = (place: IPlace, strokes: number): IPlace => ({
      x: (place.x ?? 0) + (step.x ?? 0) * strokes,
      y: (place.y ?? 0) + (step.y ?? 0) * strokes,
      z: (place.z ?? 0) + (step.z ?? 0) * strokes,
    });
    return [
      { time: name, place: moved(from, 0) },
      ...Array.from({ length: count }, (_, i): readonly IMark[] => [
        { time: `${name}Out${i + 1}`, place: moved(to, i + 1), seconds: seconds.out },
        { time: i === count - 1 ? `${name}Left` : `${name}Back${i + 1}`, place: moved(from, i + 1), seconds: seconds.back },
      ]).flat(),
    ];
  }

  function placed(
    of: IAutoMovieMotionFrameTarget,
    { x = 0, y = 0, z = 0 }: IPlace,
  ) {
    return {
      type: "proportional",
      of,
      x: { metres: x },
      y: { metres: y },
      z: { metres: z },
    } as const;
  }

  /** The other hand through the work. */
  function asideOf(
    aside: ILaid | IHeldAt | ITurned,
    side: AutoMovieHumanSide,
    first: string,
    last: string,
  ): readonly Operand[] {
    switch (aside.type) {
      case "laid":
        return [Reach.arm<string>({
          side, start: "start", back: "end", ...(aside.surface === "palm" ? { shape: "flat" as const } : {}),
          stages: aside.places.map(({ on, from, until = from }): Stage => ({
            type: "goal", start: from, end: until,
            goal: {
              effector: { type: "hand", side, surface: aside.surface }, target: on, align: "contact",
              // It may turn on what it lies on.
              freedom: { type: "slab", of: on, normal: { x: 0, y: -1, z: 0 } },
            },
          })),
        })];
      case "held":
        return [Reach.arm<string>({
          side, start: "start",
          stages: [{
            type: "goal", start: first, end: "end",
            goal: {
              effector: { type: "held", prop: aside.prop, site: aside.site }, align: "frame",
              target: "type" in aside.at ? aside.at : heldPlace(side, aside.at),
              ...(aside.level === undefined ? {} : {
                freedom: { type: "slab", of: WORLD_FRAME, normal: { x: 0, y: 1, z: 0 } },
              }),
            },
          }],
        })];
      case "turned": {
        const { prop, articulation, keys, handle } = aside;
        return heldDrive({
          prop,
          articulation,
          keys,
          handle,
          side,
          start: "start",
          time: first,
          release: last,
          end: "end",
        });
      }
    }
  }

  function soleStep(
    { foot, ahead, leave, land }: IStep,
  ): IAutoMovieMotionHumanBase.IFootfall<string> {
    return {
      side: foot,
      leave,
      time: land,
      kept: true,
      point: "sole",
      target: {
        type: "proportional",
        of: { type: "site", site: sided("sole", foot) },
        axes: "heading",
        z: { metres: ahead },
      },
    };
  }
}
