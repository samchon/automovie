import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanReachCourseStage,
  IAutoMovieMotionHumanTemplateParams,
  IAutoMoviePropRef,
  IAutoMovieVector3,
} from "@automovie/interface";

import { besides } from "../../../internal/gesture/besides";
import { heldDrive } from "../../../internal/play/heldDrive";
import { sided } from "../../../internal/social-act/sided";
import { handledBeat } from "../../../internal/work/handledBeat";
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

const { other } = AutoMovieMotionHumanSide;

/** Work at an easel, a potter's wheel, a sculptor's stand and a carpenter's bench. */
export namespace AutoMovieMotionHumanCraft {
  /** A place on a canvas, in metres from its centre. */
  export interface ICanvasPoint {
    /** Along the canvas's +X, which is the left of a painter who faces it. */
    readonly x: number;

    readonly up: number;
  }

  /** How a slender tool is held, in the axes of the surface it works on. */
  export interface IAttitude {
    /** Where it points, from its butt to its tip. */
    readonly forward: IAutoMovieVector3;

    /** Where its upper side looks, as near as `forward` allows. */
    readonly up: IAutoMovieVector3;
  }

  /** One stroke of the brush, from where the bristles meet the canvas to where they leave it. */
  export interface IStroke {
    /**
     * - `dab`: the bristles tap the canvas from the first place to the last.
     * - `sweep`: they stay on it all the way.
     * - `detail`: they stay on it, with the little fingertip resting on the canvas.
     */
    readonly style: IDab | ISweep | IDetail;

    readonly from: ICanvasPoint;

    readonly to: ICanvasPoint;

    /**
     * Seconds on the canvas.
     *
     * @exclusiveMinimum 0
     */
    readonly seconds: number;
  }

  export interface IDab {
    readonly type: "dab";

    /**
     * @minimum 1
     * @multipleOf 1
     */
    readonly taps: number;

    /**
     * Metres the bristles come off the canvas between two taps.
     *
     * @exclusiveMinimum 0
     */
    readonly lift: number;
  }

  export interface ISweep {
    readonly type: "sweep";
  }

  export interface IDetail {
    readonly type: "detail";

    /** Where the little fingertip rests. */
    readonly brace: ICanvasPoint;
  }

  /** The palette in the other hand and how the brush takes paint from it. */
  export interface IPalette {
    readonly prop: IAutoMoviePropRef<"hold" | "face">;

    /** Where its upper face is held. */
    readonly at: heldPlace.IPlace;

    /** The way of the bristles in one dip, in metres of the face from its middle. */
    readonly dip: {
      readonly x: number;
      readonly z: number;
      /** @exclusiveMinimum 0 */
      readonly radius: number;
      /** @exclusiveMinimum 0 */
      readonly turns: number;
      /** @exclusiveMinimum 0 */
      readonly seconds: number;
      readonly attitude: IAttitude;
    };

    /** `each` dips before every stroke and `first` before the first one only. */
    readonly before: "each" | "first";
  }

  /** The step back to look at the picture. */
  export interface IAppraise {
    /** The foot that steps back first. */
    readonly first: AutoMovieHumanSide;

    /**
     * Metres both feet go back.
     *
     * @exclusiveMinimum 0
     */
    readonly back: number;

    /**
     * Metres a foot clears the floor by.
     *
     * @exclusiveMinimum 0
     */
    readonly lift: number;

    /** Degrees the head tilts to its left; to its right below 0. */
    readonly tilt: number;

    /** Seconds of one footfall and of the look. Each is longer than 0. */
    readonly pace: Readonly<Record<"step" | "look", number>>;
  }

  export interface IPaint extends IAutoMovieMotionHumanTemplateParams {
    readonly easel: IAutoMoviePropRef<"canvas">;

    /** The brush in `hand` as the action is entered. */
    readonly brush: IAutoMoviePropRef<"grip" | "tip">;

    readonly hand: AutoMovieHumanSide;

    /** The palette in the other hand as the action is entered; no paint is taken when absent. */
    readonly palette?: IPalette;

    /** @minItems 1 */
    readonly strokes: readonly IStroke[];

    /** How the brush is held on the canvas, whose +Y is out of it and +Z up. */
    readonly attitude: IAttitude;

    /**
     * Metres the bristles stand off the canvas after each stroke.
     *
     * @exclusiveMinimum 0
     */
    readonly clear: number;

    /** The painter stays where they are when absent. */
    readonly appraise?: IAppraise;

    /** Seconds to the palette, to the canvas, off it and of the brush arm going back. Each is longer than 0. */
    readonly pace: Readonly<Record<"dip" | "approach" | "clear" | "withdraw", number>>;
  }

  /**
   * Paint on a canvas: take paint, lay each stroke, come off the canvas, and step back to look.
   *
   * The bristles are in the paint from `dip1` to `dip1Left`, on the canvas from `stroke1` to
   * `stroke1Left` and off it at `stroke1Clear`, and so on for each stroke. The painter goes
   * back at `backing`, looks from `appraising` and comes forward from `returning`.
   *
   * @param props The easel, the brush, the palette, the strokes and the paces.
   * @returns The play. Brush and palette stay in the hands. Paint and marks are not shown.
   */
  export function paintAtEasel(props: IPaint): IAutoMovieMotionHumanPlay {
    const { easel, brush, hand, palette, strokes, attitude, clear, appraise, pace, manner } = props;
    const canvas: IAutoMovieMotionFrameTarget = { type: "site", entity: easel, site: "canvas" };
    const last: string = `stroke${strokes.length}Clear`;
    const painted: string = appraise === undefined ? "end" : "backing";
    const dips: readonly boolean[] = strokes.map((_, i) => palette !== undefined && (i === 0 || palette.before === "each"));
    const stops = strokes.flatMap((stroke, i): readonly handledBeat.IStop[] => {
      const name: string = `stroke${i + 1}`;
      return [
        ...(palette === undefined || !dips[i] ? [] : [{
          name: `dip${i + 1}`, seconds: pace.dip, hold: palette.dip.seconds, move: dipped(palette),
        }]),
        { name, seconds: pace.approach, hold: stroke.seconds, move: painting(canvas, stroke, attitude) },
        {
          name: `${name}Clear`, seconds: pace.clear,
          move: {
            type: "at", site: "tip",
            target: {
              type: "proportional", of: canvas, x: { metres: stroke.to.x }, y: { metres: clear }, z: { metres: stroke.to.up },
              facing: { z: attitude.forward, y: attitude.up },
            },
          },
        },
      ];
    });
    const back = appraise === undefined ? undefined : stoodBack(appraise);
    return workPlay({
      name: "paintAtEasel", decisive: "stroke1", ...(manner === undefined ? {} : { manner }),
      ...(back === undefined ? {} : { base: back.base }),
      beats: [
        handledBeat({ name: "brush", prop: brush, hand, start: { type: "held" }, stops, back: pace.withdraw }, "start", painted),
        {
          phases: back?.phases ?? [],
          operations: [
            ...(palette === undefined ? [] : [levelled(palette, other(hand))]),
            ...strokes.flatMap(({ style }, i) => style.type === "detail" ? [braced(canvas, style.brace, hand, `stroke${i + 1}`)] : []),
            ...watched(canvas, palette?.prop, dips, appraise === undefined ? last : "returned"),
            ...back?.work ?? [],
          ],
        },
      ],
    });
  }

  /** A hand on turning clay: a place about the axis of the wheel, which does not turn with it. */
  export interface IClayHand {
    /** What of the hand is on the clay. */
    readonly surface: IAutoMovieMotionHumanHand.Surface;

    /** Metres from the axis along the +X of the wheel. */
    readonly x: number;

    /** Metres from the axis along its +Z. */
    readonly z: number;

    /** Metres above the rim; below it when negative. */
    readonly up: number;

    /** Where the clay faces there, in the axes of the wheel. */
    readonly out: IAutoMovieVector3;

    /** Where the fingers point, as near as `out` allows. */
    readonly fingers: IAutoMovieVector3;
  }

  /** One pass of both hands over the turning clay. */
  export interface IPass {
    /** What the pass does, which names its instants. */
    readonly stage: "center" | "open" | "pullWall" | "shape";

    /**
     * Seconds of the pass.
     *
     * @exclusiveMinimum 0
     */
    readonly seconds: number;

    /** Turns of the wheel meanwhile. */
    readonly turns: number;

    /** Metres the wall is drawn up on the slider `raise` of the wheel; the clay keeps its height when absent. */
    readonly raise?: number;

    /** Where each hand is as the pass opens and as it ends; it stays where it is when `to` is absent. */
    readonly hands: Readonly<Record<AutoMovieHumanSide, { readonly from: IClayHand; readonly to?: IClayHand }>>;
  }

  export interface IWheelThrow extends IAutoMovieMotionHumanTemplateParams {
    readonly mode: "wheelThrow";

    /** The wheel before the seated potter. */
    readonly wheel: IAutoMoviePropRef<"head" | "raise">;

    /** A place at the height of the rim of the clay, on the wheel or on the workpiece. It is followed as the wall rises. */
    readonly rim: IAutoMovieMotionFrameTarget;

    /** @minItems 1 */
    readonly passes: readonly IPass[];

    /** The elbows are held on the inner sides of the potter's own thighs through all passes. */
    readonly brace: boolean;

    /** The rest of the body over the wheel. */
    readonly body?: besides.IBody;

    /** Seconds and turns of the wheel as the hands come, between two passes and as they leave. Seconds are longer than 0. */
    readonly between: Readonly<Record<"approach" | "change" | "withdraw", { readonly seconds: number; readonly turns: number }>>;
  }

  /** One mark in the clay, from one place to another over its curve. */
  export interface IClayMark {
    /** The plane through both ends of the mark, +Y out of the clay. */
    readonly on: IAutoMovieMotionFrameTarget;

    /** Where the mark starts, in metres of `on`. */
    readonly from: { readonly x: number; readonly z: number };

    /** Where it ends. */
    readonly to: { readonly x: number; readonly z: number };

    /** Metres its middle stands out from the straight line between them; it goes in when negative. */
    readonly bulge: number;

    /** Where the finger or the tool points and its upper side, in the axes of `on`. A pad looks along `up`. */
    readonly attitude: IAttitude;

    /**
     * Seconds of the mark.
     *
     * @exclusiveMinimum 0
     */
    readonly seconds: number;

    /** Degrees the stand is turned by after the mark, before the next one; it stays when absent. */
    readonly turn?: number;
  }

  export interface ITabletopSculpt extends IAutoMovieMotionHumanTemplateParams {
    readonly mode: "tabletopSculpt";

    readonly stand: IAutoMoviePropRef<"turn" | "rim">;

    /** The hand that works the clay; the other one is on the rim of the stand. */
    readonly hand: AutoMovieHumanSide;

    /** A digit of that hand, or a loop tool it holds as the action is entered. */
    readonly with:
      | { readonly type: "digit"; readonly surface: IAutoMovieMotionHumanHand.DigitSurface }
      | { readonly type: "tool"; readonly prop: IAutoMoviePropRef<"grip" | "tip"> };

    /** @minItems 1 */
    readonly marks: readonly IClayMark[];

    /**
     * Metres the hand comes off the clay after each mark.
     *
     * @exclusiveMinimum 0
     */
    readonly clear: number;

    readonly body?: besides.IBody;

    /** Seconds to a mark, off it and until both hands are back. Each is longer than 0. */
    readonly pace: Readonly<Record<"approach" | "clear" | "withdraw", number>>;
  }

  /**
   * Throw clay on a turning wheel, or model it on a stand.
   *
   * On the wheel each pass has the instants `center1` and `center1Done`, named by its stage and
   * its number. On the stand a mark lasts from `mark1` to `mark1Left`, and the hand is off the
   * clay at `mark1Clear`.
   *
   * @param props The clay, the hands and the paces.
   * @returns The play. The clay changes only as far as the wheel's own slider draws its wall up.
   */
  export function sculptClay(props: IWheelThrow | ITabletopSculpt): IAutoMovieMotionHumanPlay {
    return props.mode === "wheelThrow" ? thrown(props) : sculpted(props);
  }

  function thrown(props: IWheelThrow): IAutoMovieMotionHumanPlay {
    const { wheel, rim, passes, brace, body, between, manner } = props;
    const names: readonly string[] = passes.map(({ stage }, i) => `${stage}${i + 1}`);
    const first: string = names[0]!;
    const last: string = `${names.at(-1)!}Done`;
    const place = ({ x, z, up, out, fingers }: IClayHand): IAutoMovieMotionFrameTarget => ({
      type: "proportional", of: { type: "root", entity: wheel },
      x: { metres: x }, y: { from: rim, metres: up }, z: { metres: z }, facing: { y: out, z: fingers, exact: "y" },
    });
    const arm = (side: AutoMovieHumanSide): Operand => Reach.arm<string>({
      side, start: "start", back: "end",
      ...(brace ? {
        brace: {
          start: first, end: last,
          goal: { effector: { type: "elbow", side }, target: { type: "site", site: sided("thighInner", side) }, align: "contact" },
        },
      } : {}),
      stages: passes.flatMap(({ hands }, i): readonly IAutoMovieMotionHumanReach.IStage<string>[] => {
        const { from, to } = hands[side];
        const on = (at: IClayHand) => ({
          effector: { type: "hand", side, surface: at.surface }, target: place(at), align: "contact", track: "live",
        } as const);
        const done: string = `${names[i]!}Done`;
        return to === undefined ? [{ type: "goal", start: names[i]!, end: done, goal: on(from) }] : [
          { type: "goal", start: names[i]!, end: names[i]!, goal: on(from) }, { type: "goal", start: done, end: done, goal: on(to) },
        ];
      }),
    });
    // The wheel turns on through every pass, so its angle is counted past full turns.
    let angle: number = 360 * between.approach.turns;
    let raised: number = 0;
    const spin: { time: string; travel: number }[] = [{ time: "start", travel: 0 }, { time: first, travel: angle }];
    const wall: { time: string; travel: number; stop: true }[] = [{ time: first, travel: 0, stop: true }];
    for (const [i, { turns, raise = 0 }] of passes.entries()) {
      const next: string | undefined = names[i + 1];
      const done: string = `${names[i]!}Done`;
      angle += 360 * turns;
      raised += raise;
      spin.push({ time: done, travel: angle });
      wall.push({ time: done, travel: raised, stop: true });
      angle += 360 * (next === undefined ? between.withdraw : between.change).turns;
      spin.push({ time: next ?? "end", travel: angle });
      if (next !== undefined) wall.push({ time: next, travel: raised, stop: true });
    }
    return workPlay({
      name: "sculptClay", decisive: first, base: Base.requireStationarySeatAndFeet(), ...(manner === undefined ? {} : { manner }),
      beats: [
        { phases: [{ name: "start", length: between.approach.seconds }], operations: [] },
        ...passes.map(({ seconds }, i) => ({
          phases: [
            { name: names[i]!, length: seconds },
            { name: `${names[i]!}Done`, length: (i === passes.length - 1 ? between.withdraw : between.change).seconds },
          ],
          operations: [],
        })),
        {
          phases: [],
          operations: [
            Mechanism.drive<string>({ prop: wheel, articulation: "head", keys: spin }),
            ...(passes.some(({ raise }) => raise !== undefined) ? [Mechanism.drive<string>({ prop: wheel, articulation: "raise", keys: wall })] : []),
            arm("left"), arm("right"),
            ...besides({ ...body, reached: first, leave: last }),
          ],
        },
      ],
    });
  }

  function sculpted(props: ITabletopSculpt): IAutoMovieMotionHumanPlay {
    const { stand, hand, with: by, marks, clear, body, pace, manner } = props;
    const effector: IAutoMovieMotionHumanEffector = by.type === "tool"
      ? { type: "held", prop: by.prop, site: "tip" } : { type: "hand", side: hand, surface: by.surface };
    const last: string = `mark${marks.length}Clear`;
    let angle: number = 0;
    const keys: { time: string; travel: number; stop: true }[] = [{ time: "mark1", travel: 0, stop: true }];
    const phases: Phase[] = [{ name: "start", length: pace.approach }];
    const stages: IAutoMovieMotionHumanReach.IStage<string>[] = [];
    for (const [i, { on, from, to, bulge, attitude, seconds, turn = 0 }] of marks.entries()) {
      const name: string = `mark${i + 1}`;
      const final: boolean = i === marks.length - 1;
      phases.push(
        { name, length: seconds }, { name: `${name}Left`, length: pace.clear },
        { name: `${name}Clear`, length: final ? pace.withdraw : pace.approach },
      );
      stages.push(
        {
          type: "course", effector, of: on, unit: { metres: 1 }, start: name, end: `${name}Left`,
          place: {
            x: { from: from.x, to: to.x },
            // Half a wave from one end of the mark to the other.
            y: { from: 0, waves: [{ amplitude: bulge, turns: 0.5 }] },
            z: { from: from.z, to: to.z },
          },
          ...attitude,
        },
        {
          type: "goal", start: `${name}Clear`, end: `${name}Clear`,
          goal: {
            effector, align: "frame",
            target: {
              type: "proportional", of: on, x: { metres: to.x }, y: { metres: clear }, z: { metres: to.z },
              facing: { z: attitude.forward, y: attitude.up },
            },
          },
        },
      );
      if (final) break;
      keys.push({ time: `${name}Clear`, travel: angle, stop: true });
      angle += turn;
      keys.push({ time: `mark${i + 2}`, travel: angle, stop: true });
    }
    return workPlay({
      name: "sculptClay", decisive: "mark1", ...(manner === undefined ? {} : { manner }),
      beats: [{
        phases,
        operations: [
          ...heldDrive({ prop: stand, articulation: "turn", handle: "rim", side: other(hand), keys, start: "start", time: "mark1", release: last, end: "end" }),
          Reach.arm<string>({ side: hand, start: "start", back: "end", stages }),
          ...besides({ ...body, reached: "mark1", leave: last }),
        ],
      }],
    });
  }

  /** The bristles go round in the paint on the palette's face. */
  function dipped({ prop, dip }: IPalette): handledBeat.ICourse {
    const swing = (from: number, phase: number): IAutoMovieMotionHumanReachCourseStage.ICurve => ({ from, waves: [{ amplitude: dip.radius, turns: dip.turns, phase }] });
    return {
      type: "course", site: "tip", of: { type: "site", entity: prop, site: "face" }, unit: { metres: 1 },
      place: { x: swing(dip.x, 0), y: 0, z: swing(dip.z, 90) }, ...dip.attitude,
    };
  }

  /** The bristles go from the first place to the last. A dab starts and ends off the canvas and meets it once a tap. */
  function painting(canvas: IAutoMovieMotionFrameTarget, { style, from, to }: IStroke, attitude: IAttitude): handledBeat.ICourse {
    return {
      type: "course", site: "tip", of: canvas, unit: { metres: 1 },
      place: {
        x: { from: from.x, to: to.x },
        y: style.type === "dab" ? { from: style.lift / 2, waves: [{ amplitude: style.lift / 2, turns: style.taps, phase: 90 }] } : 0,
        z: { from: from.up, to: to.up },
      },
      ...attitude,
    };
  }

  /** The palette's face stays level from the first dip on and may turn about the vertical alone. */
  function levelled({ prop, at }: IPalette, side: AutoMovieHumanSide): Operand {
    return Reach.arm<string>({
      side, start: "start",
      stages: [{
        type: "goal", start: "dip1", end: "end",
        goal: {
          effector: { type: "held", prop, site: "face" }, target: heldPlace(side, at), align: "frame",
          freedom: { type: "slab", of: { type: "world", transform: { position: ORIGIN, rotation: UNTURNED } }, normal: { x: 0, y: 1, z: 0 } },
        },
      }],
    });
  }

  /** The little fingertip lies on the canvas while the hand draws. */
  function braced(canvas: IAutoMovieMotionFrameTarget, { x, up }: ICanvasPoint, side: AutoMovieHumanSide, stroke: string): Operand {
    const digits = [{
      type: "contact", digit: "littleTip",
      target: { type: "offset", of: canvas, transform: { position: { x, y: 0, z: up }, rotation: UNTURNED } },
    }] as const;
    return Hand.sequence<string>({
      side, start: stroke, back: `${stroke}Clear`, keys: [{ time: stroke, digits, stop: true }, { time: `${stroke}Left`, digits, stop: true }],
    });
  }

  /** The eyes are on the paint while it is taken and on the canvas for the rest. */
  function watched(
    canvas: IAutoMovieMotionFrameTarget, palette: string | undefined, dips: readonly boolean[], end: string,
  ): readonly Operand[] {
    const looks: { readonly target: IAutoMovieMotionFrameTarget; readonly start: string }[] = [];
    for (const [i, dip] of dips.entries()) {
      const start: string = i === 0 ? "start" : `stroke${i}Clear`;
      if (dip && palette !== undefined) looks.push(
        { target: { type: "site", entity: palette, site: "face" }, start }, { target: canvas, start: `dip${i + 1}Left` },
      );
      else if (i === 0) looks.push({ target: canvas, start });
    }
    return looks.map(({ target, start }, i) => Look.at<string>({ target, recruit: "head", start, end: looks[i + 1]?.start ?? end }));
  }

  /** Two footfalls back, a look with the head tilted and two footfalls forward again. */
  function stoodBack({ first, back, lift, tilt, pace }: IAppraise): {
    readonly phases: readonly Phase[]; readonly base: Operand; readonly work: readonly Operand[];
  } {
    const second: AutoMovieHumanSide = other(first);
    const step = (side: AutoMovieHumanSide, leave: string, time: string, metres: number) => ({
      side, leave, time, kept: true, point: "sole" as const,
      target: { type: "proportional" as const, of: { type: "site" as const, site: sided("sole", side) }, axes: "heading" as const, z: { metres } },
    });
    return {
      phases: [
        { name: "backing", length: pace.step }, { name: "backed", length: pace.step }, { name: "appraising", length: pace.look },
        { name: "returning", length: pace.step }, { name: "returned", length: pace.step },
      ],
      base: Base.footwork<string>({
        start: "start", end: "end", lift,
        steps: [
          step(first, "backing", "backed", -back), step(second, "backed", "appraising", -back),
          // The foot that went back last comes forward first.
          step(second, "returning", "returned", 0), step(first, "returned", "end", 0),
        ],
      }),
      work: [Look.tilt<string>({
        start: "backed", end: "returned", rise: { start: "backed", end: "appraising" }, fall: { start: "returning", end: "returned" },
        roll: tilt, toward: "left",
      })],
    };
  }

  const ORIGIN = { x: 0, y: 0, z: 0 } as const;
  const UNTURNED = { x: 0, y: 0, z: 0, w: 1 } as const;
}
