import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionHumanPhasesDefault,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanReachTraceStage,
  IAutoMovieMotionHumanTemplateParams,
  IAutoMovieMotionHumanTraceCircle,
  IAutoMovieMotionManner,
  IAutoMovieVector3,
} from "@automovie/interface";

import { besides } from "../../../internal/gesture/besides";
import { workPlay } from "../../../internal/work/workPlay";
import { AutoMovieMotionHumanTrace } from "../../../primitives/human/authoring/contact/AutoMovieMotionHumanTrace";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanReach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanSide } from "../../../primitives/human/body/AutoMovieMotionHumanSide";

/** Hand work on a level surface or a pane. */
export namespace AutoMovieMotionHumanSurfaceTasks {
  export interface IWipe {
    /** Patch centre with +Y pointing out of the surface. */
    on: IAutoMovieMotionFrameTarget;
    hand: AutoMovieHumanSide;
    /** Complete circles, starting at the near edge. */
    count: number;
    radius: IAutoMovieMotionHumanTraceCircle["radius"];
    /** Palm speed in metres per second. */
    speed: number | IAutoMovieMotionHumanPhasesDefault;
    approachSeconds: number;
    recoverSeconds: number;

    /**
     * What the body does, in order, for a stroke beyond the arm; the trunk leans when absent,
     * and an empty list refuses such a stroke.
     */
    recourse?: readonly IAutoMovieMotionHumanDefault.Recourse[];
    manner?: IAutoMovieMotionManner;
    balance?: IAutoMovieMotionHumanBalance;
  }

  /** Approach the near edge, wipe in contact and return the arm to rest. */
  export function wipe(p: IWipe): IAutoMovieMotionHumanPlay {
    const trace = AutoMovieMotionHumanTrace.along({
      effector: { type: "hand", side: p.hand, surface: "palm" },
      frame: p.on,
      path: { type: "circle", radius: p.radius, turns: p.count, start: "near" },
      contact: { type: "slab", of: p.on, normal: { x: 0, y: -1, z: 0 } },
      start: "strokeStart",
      end: "strokeEnd",
      speed: p.speed,
    });
    const { effector, frame, path, contact, start, end } = trace.props;
    return {
      name: "wipe",
      law: {
        type: "human",
        timing: { type: "input" },
        base: { type: "input", operation: "stand", name: "stance" },
        parts: [{ type: "inputs", name: "wipe", over: ["base"] }],
        policy: {
          decisive: "strokeStart",
          ...(p.balance === undefined ? {} : { balance: p.balance }),
        },
      },
      binding: {
        timing: {
          phases: [
            { name: "approach", length: p.approachSeconds, event: false },
            {
              name: "strokeStart",
              length: AutoMovieMotionHumanTrace.length(trace),
            },
            { name: "strokeEnd", length: p.recoverSeconds },
          ],
          names: { strokeStart: "ready", strokeEnd: "relax" },
          ...(p.manner === undefined ? {} : { manner: p.manner }),
        },
        operands: { stance: AutoMovieMotionHumanBase.stand() },
        groups: {
          wipe: [
            AutoMovieMotionHumanReach.arm<string>({
              side: p.hand,
              back: "end",
              recourse: p.recourse ?? ["lean"],
              stages: [
                {
                  type: "trace",
                  effector,
                  frame,
                  path,
                  align: "contact",
                  ...(contact === undefined ? {} : { contact }),
                  start,
                  end,
                },
              ],
            }),
          ],
        },
      },
    };
  }

  /** One pass over a pane, between a touch and a lift. */
  export type IPanePass = IColumn | ISerpentine | IBuff;

  /** One foot and then the other one sets off to its place while the hand is off the pane. */
  export interface IPaneStep {
    /** The foot that steps first. The other one follows on the way to the next pass. */
    readonly first: AutoMovieHumanSide;

    /** Where each sole lands, +Y up and +Z ahead. */
    readonly to: Readonly<Record<AutoMovieHumanSide, IAutoMovieMotionFrameTarget>>;

    /**
     * Seconds of the first foot.
     *
     * @exclusiveMinimum 0
     */
    readonly seconds: number;
  }

  /** Straight down, as with a squeegee. */
  export interface IColumn extends IPanePassShared {
    readonly pattern: "squeegeeVertical";

    /** Metres to the left of the middle, and of both ends above it. */
    readonly column: number;
    readonly top: number;
    readonly bottom: number;
  }

  /** From side to side and down by a row at each turn. */
  export interface ISerpentine extends IPanePassShared {
    readonly pattern: "serpentine";

    /**
     * Metres of each row above the middle, in order. The first one goes from `from` to `to`.
     *
     * @minItems 1
     */
    readonly rows: readonly number[];

    /** Metres of both ends of a row to the left of the middle. */
    readonly from: number;
    readonly to: number;
  }

  /** Round and round on one spot. */
  export interface IBuff extends IPanePassShared {
    readonly pattern: "circularBuff";

    /** Metres of the spot to the left of the middle and above it. */
    readonly left: number;
    readonly up: number;

    /** Metres. */
    readonly radius: number;

    /**
     * Whole rounds, the other way round when negative.
     *
     * @multipleOf 1
     */
    readonly turns: number;
  }

  /** The parameters of {@link wipeVerticalAndGlass}. */
  export interface IWipePane extends IAutoMovieMotionHumanTemplateParams {
    /** The middle of the pane, +Y out of it, +Z up and +X to the performer's left. */
    readonly on: IAutoMovieMotionFrameTarget;

    readonly hand: AutoMovieHumanSide;

    /** What the hand holds as the act opens, and its place that lies on the pane; the palm wipes when absent. */
    readonly tool?: { readonly prop: string; readonly site: string };

    /**
     * The passes in order.
     *
     * @minItems 1
     */
    readonly passes: readonly IPanePass[];

    /** Metres off the pane between two passes. */
    readonly clear: number;

    /** Metres a stepping foot rises; the performer's own step clearance when absent. */
    readonly lift?: number;

    /** Seconds to the first pass, off the pane, to the next pass and back. Each is longer than 0. */
    readonly pace: Readonly<Record<"approach" | "lift" | "way" | "withdraw", number>>;
  }

  /**
   * Wipe a window or a mirror in passes, off the pane between them.
   *
   * The passes start at `pass1`, `pass2` and on, end at `pass1Left` and on, and the hand is
   * off the pane at `pass1Clear` and on. A foot that steps before a pass lands at its `Way`,
   * the other one as the pass starts.
   *
   * @param props The pane, the hand, the passes and the paces.
   * @returns The play. Water and dirt are not shown.
   */
  export function wipeVerticalAndGlass(
    props: IWipePane,
  ): IAutoMovieMotionHumanPlay {
    const { on, hand, tool, passes, clear, lift, pace, manner } = props;
    const effector: IAutoMovieMotionHumanEffector = tool === undefined
      ? { type: "hand", side: hand, surface: "palm" }
      : { type: "held", ...tool };
    const windows = passes.map(({ step }, i) => {
      const name: string = `pass${i + 1}`;
      const opening: string = i === 0 ? "start" : `pass${i}Clear`;
      return {
        name,
        opening,
        way: step === undefined ? opening : `${name}Way`,
        left: `${name}Left`,
        clear: `${name}Clear`,
      };
    });
    const steps = passes.flatMap(
      ({ step }, i): readonly IAutoMovieMotionHumanBase.IFootfall<string>[] => {
        if (step === undefined) return [];
        const { name, opening, way } = windows[i]!;
        const second: AutoMovieHumanSide = AutoMovieMotionHumanSide.other(
          step.first,
        );
        return [
          {
            side: step.first,
            leave: opening,
            time: way,
            target: step.to[step.first],
            point: "sole",
          },
          {
            side: second,
            leave: way,
            time: name,
            target: step.to[second],
            point: "sole",
          },
        ];
      },
    );
    return workPlay({
      name: "wipeVerticalAndGlass", decisive: "pass1", ...(manner === undefined ? {} : { manner }),
      ...(steps.length === 0 ? {} : {
        base: AutoMovieMotionHumanBase.footwork<string>({ start: "start", end: "end", steps, ...(lift === undefined ? {} : { lift }) }),
      }),
      beats: [{
        phases: [
          ...passes.flatMap(({ step, seconds }, i) => {
            const { name, opening, way, left } = windows[i]!;
            return [
              ...(step === undefined ? [] : [{ name: opening, length: step.seconds }]),
              { name: way, length: i === 0 ? pace.approach : pace.way }, { name, length: seconds }, { name: left, length: pace.lift },
            ];
          }),
          { name: windows.at(-1)!.clear, length: pace.withdraw },
        ],
        operations: [
          AutoMovieMotionHumanReach.arm<string>({
            side: hand, start: "start", back: "end", ...(tool === undefined ? { shape: "flat" } : {}),
            stages: passes.flatMap((
              pass,
              i,
            ): readonly IAutoMovieMotionHumanReach.IStage<string>[] => {
              const { name, left, clear: off } = windows[i]!;
              const { frame, path, last } = paneLine(on, pass);
              return [
                { type: "trace", effector, frame, path, align: "contact", start: name, end: left },
                {
                  type: "goal", start: off, end: windows[i + 1]?.way ?? off,
                  goal: { effector, target: { type: "proportional", of: frame, ...last, y: { metres: clear } }, align: "contact" },
                },
              ];
            }),
          }),
          ...passes.flatMap(({ body }, i) => {
            const { name, opening, left, clear: end } = windows[i]!;
            return besides({ ...body, start: opening, reached: name, leave: left, end });
          }),
        ],
      }],
    });
  }

  interface IPanePassShared {
    /**
     * Seconds on the pane.
     *
     * @exclusiveMinimum 0
     */
    readonly seconds: number;

    /** The feet step to another place before the pass; they stay when absent. */
    readonly step?: IPaneStep;

    /** The trunk, the hips, the head, the face and the eyes during the pass; still when absent. */
    readonly body?: besides.IBody;
  }

  /** The line of a pass, its frame, and where it ends in that frame. */
  function paneLine(on: IAutoMovieMotionFrameTarget, pass: IPanePass): {
    frame: IAutoMovieMotionFrameTarget;
    path: IAutoMovieMotionHumanReachTraceStage["path"];
    last: Required<Pick<IAutoMovieMotionFrameTargetProportional, "x" | "z">>;
  } {
    switch (pass.pattern) {
      case "squeegeeVertical":
        return drawn(on, [
          { x: pass.column, y: 0, z: pass.top },
          { x: pass.column, y: 0, z: pass.bottom },
        ]);
      case "serpentine": {
        const ends = [pass.from, pass.to] as const;
        return drawn(
          on,
          pass.rows.flatMap((z, i) => [
            { x: ends[i % 2]!, y: 0, z },
            { x: ends[(i + 1) % 2]!, y: 0, z },
          ]),
        );
      }
      case "circularBuff":
        return {
          frame: {
            type: "proportional",
            of: on,
            x: { metres: pass.left },
            z: { metres: pass.up },
          },
          path: {
            type: "circle",
            radius: pass.radius,
            turns: pass.turns,
            start: 0,
          },
          last: { x: { metres: pass.radius }, z: { metres: 0 } },
        };
    }
  }

  function drawn(
    frame: IAutoMovieMotionFrameTarget,
    points: readonly IAutoMovieVector3[],
  ): ReturnType<typeof paneLine> {
    const { x, z } = points.at(-1)!;
    return {
      frame,
      path: { type: "polyline", points },
      last: { x: { metres: x }, z: { metres: z } },
    };
  }
}
