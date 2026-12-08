import {
  AutoMovieEnginePhysics,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionHumanMeasureFailure,
  IAutoMovieMotionHumanPropReader,
  IAutoMoviePhysicalShapeBounds,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { prepareHumanFrame } from "../floor-support/crawl/prepareHumanFrame";
import type { IHumanFramePrepared } from "../stair-contact/IHumanFramePrepared";
import type { IExtent as ICrossingSurfaceExtent } from "../terrain/crossing-surface/IExtent";
import { HUMAN_FRAME_BEYOND_GAP } from "./HUMAN_FRAME_BEYOND_GAP";
import { HUMAN_FRAME_BEYOND_LANE_MARGIN } from "./HUMAN_FRAME_BEYOND_LANE_MARGIN";
import { badHumanFrameBeyondClearance } from "./badHumanFrameBeyondClearance";
import { humanFrameTurn } from "./humanFrameTurn";
import { missingHumanFrameBeyond } from "./missingHumanFrameBeyond";
import { readHumanFrameBeyondDeck } from "./readHumanFrameBeyondDeck";
import { readHumanFrameProp } from "./readHumanFrameProp";

/** Read a level heel placement beyond a solid or on a destination deck. */
export function readHumanFrameBeyond(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanFrame.IBeyondProps,
): IAutoMovieMotionHumanFrame.IPlaceResult {
  const { obstacle, landing } = props;
  const clearance: number = props.clearance ?? 0.1;
  const departure: IAutoMovieMotionHumanPropReader | undefined =
    readHumanFrameProp(context, obstacle);
  if (departure === undefined) return missingHumanFrameBeyond("obstacle", obstacle);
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
    if (clearance < 0) return badHumanFrameBeyondClearance(clearance, null);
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
  if (destination === undefined) return missingHumanFrameBeyond("landing", landing);
  const from: ICrossingSurfaceExtent | IAutoMovieMotionHumanMeasureFailure =
    readHumanFrameBeyondDeck(context, frame, departure, "obstacle");
  if ("success" in from) return from;
  const to: ICrossingSurfaceExtent | IAutoMovieMotionHumanMeasureFailure =
    readHumanFrameBeyondDeck(context, frame, destination, "landing");
  if ("success" in to) return to;
  if (from.far >= to.near - HUMAN_FRAME_BEYOND_GAP || to.near <= 0)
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
    return badHumanFrameBeyondClearance(clearance, maximum);
  const margin: number = HUMAN_FRAME_BEYOND_LANE_MARGIN * foot;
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
