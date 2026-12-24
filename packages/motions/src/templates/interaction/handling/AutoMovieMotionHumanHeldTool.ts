import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanHeldWork,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanWrite,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanTrace as Trace } from "../../../primitives/human/authoring/contact/AutoMovieMotionHumanTrace";
import { AutoMovieMotionHumanCustody as Custody } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanHand as Hand } from "../../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";

/** Writing and operating a tool already held by the performing hand. */
export namespace AutoMovieMotionHumanHeldTool {
  /** Take the tip through a single timed path in the paper's frame, including approach and lift. */
  export function write(p: IWrite): IAutoMovieMotionHumanPlay {
    const phases: IAutoMovieMotionHumanPhases.IPhase[] = [
      { name: "approach", length: p.approach, fixed: true, event: false },
    ];
    const times = ["start", "strokeStart"];
    const points = [p.ready, { ...p.first, y: 0 }];
    for (const [i, segment] of p.segments.entries()) {
      phases.push({
        name: times[i + 1]!,
        length: segment.seconds,
        fixed: true,
        event: i === 0,
      });
      times.push(i + 1 === p.segments.length ? "strokeEnd" : `vertex${i + 1}`);
      points.push({ ...segment.point, y: 0 });
    }
    phases.push({ name: "strokeEnd", length: p.lift, fixed: true });
    times.push("end");
    points.push(p.lifted);
    return {
      name: "write",
      law: {
        type: "human",
        timing: { type: "input" },
        base: AutoMovieMotionHumanBase.entered({
          require: { held: [{ prop: p.tool, side: p.side }] },
        }),
        parts: [
          {
            type: "input",
            name: "stroke",
            operation: "traceAlong",
            over: ["base"],
          },
        ],
        policy: { decisive: "strokeStart" },
      },
      binding: {
        timing: { phases },
        operands: {
          stroke: Trace.tool({
            effector: { type: "held", prop: p.tool, site: p.tip },
            path: { type: "polyline", points },
            frame: p.surface,
            start: "start",
            end: "end",
            times,
            touch: ["strokeStart", "strokeEnd"],
          }),
        },
      },
    };
  }

  /** Position the tool when requested and follow the moving joint through its full return. */
  export function workHeld(p: IWorkHeld): IAutoMovieMotionHumanPlay {
    const { tool, side, position, by } = p;
    const parts: IAutoMovieMotionHumanOperand<string>[] = [];
    const phases: IAutoMovieMotionHumanPhases.IPhase[] = [];
    if (position !== undefined) {
      phases.push({
        name: "position",
        length: position.seconds,
        fixed: true,
        event: false,
      });
      parts.push(Custody.move({
        prop: tool, lead: side, frame: position.frame,
        path: [
          { time: "start", pose: { type: "held", prop: tool } },
          { time: "squeeze", pose: position.pose },
          { time: "end", pose: position.pose },
        ],
        upright: position.upright ?? "squeeze",
        ...(position.recourse === undefined ? {} : { recourse: position.recourse }),
      }));
    }
    phases.push(
      { name: "squeeze", length: p.squeeze, fixed: true },
      { name: "actuated", length: p.dwell, fixed: true },
      { name: "release", length: p.release, fixed: true },
    );
    parts.push(
      Hand.driveHeld({
        prop: tool,
        side,
        by,
        start: "squeeze",
        time: "actuated",
        holdEnd: "release",
        end: "end",
      }),
    );
    return {
      name: "workHeld",
      law: {
        type: "human",
        timing: { type: "input" },
        base: AutoMovieMotionHumanBase.entered({
          require: { held: [{ prop: tool, side }] },
        }),
        parts: [
          { type: "inputs", name: "operation", over: ["base"], chained: true },
        ],
        policy: { decisive: "actuated" },
      },
      binding: { timing: { phases }, groups: { operation: parts } },
    };
  }

  export interface IWrite {
    /** The pen held at entry by `side` alone. */
    tool: string;
    /** The pen's material tip site. */
    tip: string;
    /** The hand holding the pen. */
    side: AutoMovieHumanSide;
    /** The paper's site, with +Y pointing out of the paper. */
    surface: IAutoMovieMotionFrameTargetSite & { entity: string };
    /** The entry tip point in the site's frame, with positive Y. */
    ready: IAutoMovieVector3;
    /** The first mark in the site's XZ plane, metres. */
    first: IAutoMovieMotionHumanWrite.IVertex;
    /** The segments of the mark in drawing order. */
    segments: readonly [IWriteSegment, ...IWriteSegment[]];
    /** The last tip point in the site's frame, with positive Y. */
    lifted: IAutoMovieVector3;
    /**
     * Seconds from entry to the first mark, positive.
     *
     * @exclusiveMinimum 0
     */
    approach: number;
    /**
     * Seconds from the last mark to `lifted`, positive.
     *
     * @exclusiveMinimum 0
     */
    lift: number;
  }

  /** One pen-down segment with its time from the previous vertex. */
  export interface IWriteSegment {
    /** The segment's last point in the site's XZ plane, metres. */
    point: IAutoMovieMotionHumanWrite.IVertex;
    /**
     * The segment's duration, positive seconds.
     *
     * @exclusiveMinimum 0
     */
    seconds: number;
  }

  /** A held tool's return cycle, with an optional pose before actuation. */
  export interface IWorkHeld {
    /** The tool held at entry. */
    tool: string;
    /** The hand holding and operating the tool. */
    side: AutoMovieHumanSide;
    /** The digit and its contact site on the driven hinge or slider. */
    by: IAutoMovieMotionHumanHeldWork.IDigit;
    /** An approach to the working pose. Omit to operate in the entry pose. */
    position?: IWorkPosition;
    /**
     * Seconds from the entry travel to full travel, positive.
     *
     * @exclusiveMinimum 0
     */
    squeeze: number;
    /** Seconds at full travel, zero or greater. */
    dwell: number;
    /**
     * Seconds to return to the entry travel, positive.
     *
     * @exclusiveMinimum 0
     */
    release: number;
  }

  /** The held tool's pose during actuation. */
  export interface IWorkPosition {
    /** A frame independent of the operating hand and tool. */
    frame: IAutoMovieMotionFrameTarget;
    /** The tool's reachable pose in that frame. */
    pose: IAutoMovieRigidTransform;
    /**
     * Seconds to place the tool at the working pose, positive.
     *
     * @exclusiveMinimum 0
     */
    seconds: number;
    /** Body recourse in order. An empty list admits only arm reach. */
    recourse?: readonly IAutoMovieMotionHumanDefault.Recourse[];
    /** When recruited body joints return to entry. Defaults to `squeeze`. */
    upright?: "squeeze" | "actuated" | "release" | "end";
  }
}
