import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanEffectorHeld,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { reachLength } from "../play/reachLength";
import type { IWorkBeat } from "./IWorkBeat";

/**
 * Draw with the point of a held tool: to the first mark, through every point in order
 * and back to where the hand was.
 *
 * It opens `marks` at the first mark, `mark1` and on at the end of each segment, and
 * `lifted` as the point leaves.
 *
 * @param props The tool, the surface and the marks.
 * @param from The instant the hand sets off.
 * @param after The instant it is back.
 */
export function drawnMarks(
  props: drawnMarks.IDrawing,
  from: string,
  after: string,
): IWorkBeat {
  const { tool, tip, hand, surface, first, segments, approach, withdraw } = props;
  const effector: IAutoMovieMotionHumanEffectorHeld = {
    type: "held",
    prop: tool,
    site: tip,
  };
  const names: readonly string[] = [
    "marks",
    ...segments.map((_, i) => i === segments.length - 1 ? "lifted" : `mark${i + 1}`),
  ];
  const opening: IAutoMovieMotionFrameTarget = {
    type: "offset",
    of: surface,
    transform: { position: first, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };
  return {
    phases: [
      {
        name: from,
        event: false,
        length: reachLength(approach, {
          type: "transport",
          reach: {
            type: "frames",
            from: { type: "site", entity: tool, site: tip },
            to: opening,
          },
        }),
      },
      ...segments.map(({ seconds }, i) => ({ name: names[i]!, length: seconds, event: i === 0 })),
      { name: "lifted", length: withdraw },
    ],
    operations: [
      AutoMovieMotionHumanReach.arm<string>({
        side: hand,
        start: from,
        back: after,
        stages: [
          { type: "goal", start: "marks", goal: { effector, target: opening } },
          {
            type: "trace",
            effector,
            frame: surface,
            start: "marks",
            end: "lifted",
            times: names,
            path: {
              type: "polyline",
              points: [first, ...segments.map(({ point }) => point)],
            },
          },
        ],
      }),
    ],
  };
}

/** Companion types of {@link drawnMarks}. */
export namespace drawnMarks {
  /** What is drawn, on what and with what. */
  export interface IDrawing extends IMarks {
    /** The pen, pencil or marker that `hand` holds as the action is entered. */
    readonly tool: string;

    /** The site of its point. */
    readonly tip: string;

    readonly hand: AutoMovieHumanSide;

    /** The paper or the board, +Y out of it. */
    readonly surface: IAutoMovieMotionFrameTarget;

    /**
     * Seconds to the first mark; the performer's `style.transport` when absent.
     *
     * @exclusiveMinimum 0
     */
    readonly approach?: number;

    /**
     * Seconds from the last mark until the hand is back.
     *
     * @exclusiveMinimum 0
     */
    readonly withdraw: number;
  }

  /** The way of the point, in metres of the surface's frame, and its time. */
  export interface IMarks {
    /** Where the first mark starts, with Y zero. */
    readonly first: IAutoMovieVector3;

    /**
     * Straight segments in order. A point with a positive Y is off the surface, as
     * between two lines of writing.
     *
     * @minItems 1
     */
    readonly segments: readonly ISegment[];
  }

  /** One segment. */
  export interface ISegment {
    /** Its end. */
    readonly point: IAutoMovieVector3;

    /**
     * Seconds along it.
     *
     * @exclusiveMinimum 0
     */
    readonly seconds: number;
  }
}
