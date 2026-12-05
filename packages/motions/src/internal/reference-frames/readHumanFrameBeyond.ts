import {
  AutoMovieEnginePhysics,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionHumanMeasureFailure,
  IAutoMovieMotionHumanPropReader,
  IAutoMoviePhysicalShapeBounds,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IHumanFramePrepared } from "../stair-contact/IHumanFramePrepared";
import { humanFrameTurn } from "./humanFrameTurn";
import { prepareHumanFrame } from "../floor-support/crawl/prepareHumanFrame";
import { readHumanFrameProp } from "./readHumanFrameProp";
import type { IExtent as ICrossingSurfaceExtent } from "../terrain/crossing-surface/IExtent";
import { prepareRead as crossingSurfacePrepareRead } from "../terrain/crossing-surface/prepareRead";

/** Read a level heel placement beyond a solid or on a destination deck. */
export function readHumanFrameBeyond(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanFrame.IBeyondProps,
): IAutoMovieMotionHumanFrame.IPlaceResult {
  const { obstacle, landing } = props;
  const clearance: number = props.clearance ?? 0.1;
  const departure: IAutoMovieMotionHumanPropReader | undefined =
    readHumanFrameProp(context, obstacle);
  if (departure === undefined) return missing("obstacle", obstacle);
  const { root, yaw } = context.entry.posture;
  const frame: IHumanFramePrepared = prepareHumanFrame({
    origin: { ...root, y: 0 },
    yaw,
  });
  const rotation = humanFrameTurn(yaw);
  if (landing === undefined) {
    const placed: IAutoMovieRigidTransform = departure.frame(context.offset);
    const local: IAutoMovieRigidTransform =
      AutoMovieEngineRigidTransform.prepareRelative({
        position: { ...root, y: 0 },
        rotation,
      })(placed);
    // planNamedCrossing.prepareObstacleLanding bounds all solid colliders in
    // entry axes before requiring them to straddle the path ahead.
    let near: number = Infinity;
    let far: number = -Infinity;
    let left: number = Infinity;
    let right: number = -Infinity;
    for (const shape of departure.prop.shapes ?? []) {
      const extent: IAutoMoviePhysicalShapeBounds.IResult =
        AutoMovieEnginePhysics.preparePhysicalShapeBounds(shape)(local);
      near = Math.min(near, extent.min.z);
      far = Math.max(far, extent.max.z);
      left = Math.min(left, extent.min.x);
      right = Math.max(right, extent.max.x);
    }
    if (near <= 0 || far <= near || left >= 0 || right <= 0)
      return {
        success: false,
        kind: "affordance",
        axis: "obstacle",
        value: obstacle,
        feasible: null,
        reason: "the obstacle's solid bounds must span the path ahead",
        fix: "name an obstacle with colliders that straddle the approach",
      };
    if (clearance < 0) return badClearance(clearance, null);
    return {
      success: true,
      frame: {
        position: frame.point({ x: 0, y: 0, z: far + clearance }),
        rotation,
      },
    };
  }

  const destination: IAutoMovieMotionHumanPropReader | undefined =
    readHumanFrameProp(context, landing);
  if (destination === undefined) return missing("landing", landing);
  const from: ICrossingSurfaceExtent | IAutoMovieMotionHumanMeasureFailure =
    readDeck(context, frame, departure, "obstacle");
  if ("success" in from) return from;
  const to: ICrossingSurfaceExtent | IAutoMovieMotionHumanMeasureFailure =
    readDeck(context, frame, destination, "landing");
  if ("success" in to) return to;
  if (from.far >= to.near - GAP || to.near <= 0)
    return {
      success: false,
      kind: "reach",
      axis: "landing",
      value: landing,
      feasible: null,
      reason: "the landing must begin ahead with more than 0.02 m of clear gap",
      fix: "place the landing deck ahead and clear of the departure deck",
    };
  const foot: number = context.body.measure.footLength;
  const maximum: number = to.far - to.near - foot;
  if (clearance < 0 || clearance > maximum)
    return badClearance(clearance, maximum);
  const margin: number = LANE_MARGIN * foot;
  if (to.right - to.left < 2 * margin)
    return {
      success: false,
      kind: "reach",
      axis: "landing",
      value: landing,
      feasible: null,
      reason: `the landing is narrower than the ${2 * margin} m stance margin`,
      fix: "use a wider landing deck",
    };
  const lane: number = Math.max(
    to.left + margin,
    Math.min(0, to.right - margin),
  );
  return {
    success: true,
    frame: {
      position: frame.point({ x: lane, y: to.height, z: to.near + clearance }),
      rotation,
    },
  };
}
// planNamedCrossing requires a 2 cm gap and keeps a foot's lateral margin.
const GAP: number = 0.02;

const LANE_MARGIN: number = 0.65;

/** Resolve a subject-only crossing deck when its top is unambiguous. */
function readDeck(
  context: IAutoMovieMotionHumanActionContext,
  frame: IHumanFramePrepared,
  reader: IAutoMovieMotionHumanPropReader,
  axis: "obstacle" | "landing",
): ICrossingSurfaceExtent | IAutoMovieMotionHumanMeasureFailure {
  const subject: string = reader.prop.subject;
  const sites: IAutoMovieAffordance[] = (reader.prop.affordances ?? []).filter(
    (site: IAutoMovieAffordance): boolean =>
      site.kind === "surface" && site.width !== undefined && site.depth !== undefined,
  );
  if (sites.length !== 1)
    return {
      success: false,
      kind: "affordance",
      axis,
      value: subject,
      feasible: null,
      reason: `${subject} declares ${sites.length} dimensioned surfaces`,
      fix: "name a deck with one fixed level top surface",
    };
  try {
    return crossingSurfacePrepareRead({ ...context, prop: () => reader }, frame)(
      {
        prop: subject,
        point: sites[0]!.id,
      },
    );
  } catch (error) {
    if (!(error instanceof AutoMovieMotionHumanRefusal)) throw error;
    return {
      success: false,
      kind: error.kind,
      axis,
      value: subject,
      feasible: error.feasible,
      reason: error.reason,
      fix: error.fix,
    };
  }
}

/** Report which crossing participant is absent. */
function missing(
  axis: "obstacle" | "landing",
  subject: string,
): IAutoMovieMotionHumanMeasureFailure {
  return {
    success: false,
    kind: "participant",
    axis,
    value: subject,
    feasible: null,
    reason: `the performance has no prop named ${subject}`,
    fix: "name a staged crossing prop",
  };
}

/** Report how far a heel can be placed past the near landing edge. */
function badClearance(
  clearance: number,
  maximum: number | null,
): IAutoMovieMotionHumanMeasureFailure {
  return {
    success: false,
    kind: "reach",
    axis: "clearance",
    value: clearance,
    feasible: maximum !== null && maximum < 0
      ? null
      : { kind: "range", minimum: 0, maximum, unit: "m" },
    reason: maximum === null
      ? "the heel must land at or beyond the obstacle's far edge"
      : `the landing leaves ${maximum} m for clearance after reserving one foot length`,
    fix: maximum !== null && maximum < 0
      ? "stage a deeper landing deck"
      : "choose a clearance within the available landing room",
  };
}
