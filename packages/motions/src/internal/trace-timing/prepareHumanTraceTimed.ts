import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanTrace,
  IAutoMovieMotionHumanVariation,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanTrace } from "../../authoring/AutoMovieMotionHumanTrace";
import { AutoMovieMotionHumanVariation } from "../../authoring/AutoMovieMotionHumanVariation";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_VARIATION_DRAW_TRUNCATE } from "../seeded-variation/HUMAN_VARIATION_DRAW_TRUNCATE";
import type { IHumanTraceDefaulted } from "../trace-placement/IHumanTraceDefaulted";
import type { IHumanTraceLimits } from "../trace-placement/IHumanTraceLimits";
import type { IHumanTracePathTimed } from "./IHumanTracePathTimed";
import type { IHumanTraceSize } from "../trace-placement/IHumanTraceSize";
import type { IHumanTraceTimed } from "./IHumanTraceTimed";
import { humanTraceKeyed } from "./humanTraceKeyed";
import type { IHumanTraceKeyedResult } from "./IHumanTraceKeyedResult";
import { humanTraceLimits } from "../trace-placement/humanTraceLimits";
import { humanTracePathLayout } from "./humanTracePathLayout";
import { humanTracePathTime } from "./humanTracePathTime";
import { humanTraceRatioTimes } from "./humanTraceRatioTimes";
import { prepareHumanTraceDefaulted } from "../trace-placement/prepareHumanTraceDefaulted";
import { prepareHumanTraceScaled } from "../trace-placement/prepareHumanTraceScaled";
import { quantity as humanSkillQuantity } from "../striking-timing/human-skill/quantity";

/**
 * A path laid out (`humanTracePathLayout`), timed under the hand's rate
 * limits and stretched uniformly over the window from `start` to `end`, its
 * pass's size drawn, with the uses of the defaults read. Refuses as the layout
 * does, and with `parameter` (axis `axis`) when the
 * window does not move forward or is shorter than the path's time-optimal
 * timing, with `feasible` the shortest window.
 */
export function prepareHumanTraceTimed(
  context: IAutoMovieMotionHumanActionContext,
  props: {
    path: IAutoMovieMotionHumanTrace.IPath;
    frame: IAutoMovieMotionFrameTarget;
    start: number;
    end: number;
    axis: string;
    label: string;
    ratios?: readonly number[];
  },
): IHumanTraceTimed {
  const { start, end } = props;
  if (!(end > start))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: props.axis,
      value: props.label,
      reason: `the path's window ends at ${end.toFixed(3)} s, not after its start at ${start.toFixed(3)} s`,
      fix: "name a closing instant after the opening one",
    });
  if (props.ratios !== undefined && props.path.type !== "polyline")
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "ratios",
      value: props.ratios,
      reason: "authored beats time the points of a polyline",
      fix: "give a polyline or omit ratios to time the circle by the hand's limits",
    });
  const points: IAutoMovieVector3[] = humanTracePathLayout(
    context,
    props.path,
    props.frame,
  );
  const pivot: IAutoMovieVector3 =
    props.path.type === "polyline" ? points[0]! : { x: 0, y: 0, z: 0 };
  const { limit, uses }: IHumanTraceLimits = humanTraceLimits(context);
  const touch: IHumanTraceDefaulted =
    prepareHumanTraceDefaulted(context)("contact.touch");
  const length: number = end - start;
  if (props.ratios !== undefined) {
    const times: readonly number[] = humanTraceRatioTimes(
      props.ratios,
      points.length,
      start,
      end,
      "a hand trace",
    );
    const keyed: IHumanTraceKeyedResult = humanTraceKeyed(
      points,
      times,
      limit,
      touch.value,
    );
    if (!(keyed.stretch <= 1)) {
      const minimum: number = length * keyed.stretch;
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: props.axis,
        value: length,
        feasible: { kind: "range", minimum, maximum: null, unit: "s" },
        reason: `the authored beats need at least ${minimum.toFixed(3)} s at the hand's rate limits, and their window is ${length.toFixed(3)} s`,
        fix: "lengthen the phase, give the fast segments more time, or shorten the path",
      });
    }
    const size: IHumanTraceSize = sized(context, props.path, keyed.room);
    const scaled: (point: IAutoMovieVector3) => IAutoMovieVector3 =
      prepareHumanTraceScaled(pivot, size.scale);
    return {
      points,
      pivot,
      beats: { times, stops: keyed.stops, surfaces: keyed.surfaces },
      size,
      uses: [...uses, touch.use],
      local: (time: number): IAutoMovieVector3 => scaled(keyed.at(time)),
    };
  }
  const timing: IHumanTracePathTimed = humanTracePathTime(
    points,
    limit,
    touch.value,
  );
  if (timing.end > length)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: props.axis,
      value: length,
      feasible: {
        kind: "range",
        minimum: timing.end,
        maximum: null,
        unit: "s",
      },
      reason: `the path needs at least ${timing.end.toFixed(3)} s at the hand's rate limits, and its window is ${length.toFixed(3)} s`,
      fix: "lengthen the phase the path runs over, or shorten the path",
    });
  // The time-optimal timing stretched uniformly over the window.
  const stretch: number = timing.end / length;
  const size: IHumanTraceSize = sized(context, props.path, length / timing.end);
  const scaled: (point: IAutoMovieVector3) => IAutoMovieVector3 =
    prepareHumanTraceScaled(pivot, size.scale);
  return {
    points,
    pivot,
    timed: timing,
    size,
    uses: [...uses, touch.use],
    local: (t: number): IAutoMovieVector3 =>
      scaled(timing.at((Math.min(end, Math.max(start, t)) - start) * stretch)),
  };
}

/**
 * The pass's size: a draw of `AMPLITUDE`, its spread shrunk until the largest
 * scale the truncated draw can give fits the window. A path scaled by `s`
 * keeps the window's stretched timing within the rate limits while
 * `s <= room`, since each coordinate's rate scales by `s` and its acceleration
 * by `s` over the square of the stretch.
 */
function sized(
  context: IAutoMovieMotionHumanActionContext,
  path: IAutoMovieMotionHumanTrace.IPath,
  room: number,
): IHumanTraceSize {
  if (path.type === "circle" && typeof path.radius !== "number")
    return { scale: 1, extremes: [1] };
  // Read when a pass is sized, never at module load: the owner's module imports
  // this one, so its constant exists only once both have loaded.
  const range: IAutoMovieMotionHumanVariation.IRange =
    AutoMovieMotionHumanTrace.AMPLITUDE;
  const [novice, elite] = range.scatter ?? [0, 0];
  const share: number = range.style ?? AutoMovieMotionHumanVariation.STYLE;
  const envelope: number =
    humanSkillQuantity(context.skill, range.axis ?? "path", novice, elite) *
    HUMAN_VARIATION_DRAW_TRUNCATE *
    (Math.sqrt(share) + Math.sqrt(1 - share));
  const fit: number =
    envelope === 0 ? 0 : Math.min(1, (room - 1) / envelope);
  const drawn: IAutoMovieMotionHumanVariation.IQuantified =
    AutoMovieMotionHumanVariation.quantity(context, { range });
  const scale: number = 1 + fit * (drawn.value - 1);
  return {
    scale,
    extremes: [1 - fit * envelope, 1 + fit * envelope],
    use: { ...drawn.use, value: scale },
  };
}
