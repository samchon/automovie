import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionHumanObstacle,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IHumanTravelDoorWayWay } from "../door-traversal/IHumanTravelDoorWayWay";
import { prepareHumanTravelDoorWay } from "../door-traversal/prepareHumanTravelDoorWay";
import { humanValidationFailure } from "../human-refusal-diagnostics/humanValidationFailure";
import type { IHumanDoorwayOpeningCorner } from "./IHumanDoorwayOpeningCorner";
import { humanFrameTurn } from "./humanFrameTurn";
import { prepareHumanFramePoint } from "./prepareHumanFramePoint";

/** Read the sill on both sides of the opening through the obstacle footprint. */
export function readHumanFrameDoorway(
  context: Pick<IAutoMovieMotionHumanActionContext, "obstacles" | "offset"> & {
    entry: { posture: { root: IAutoMovieVector3 } };
  },
  props: IAutoMovieMotionHumanFrame.IDoorwayProps,
): IAutoMovieMotionHumanFrame.IDoorwayResult {
  const obstacles: readonly IAutoMovieMotionHumanObstacle[] = context.obstacles();
  const { obstacle, aperture } = props;
  try {
    // humanTravelDoorWay.ts owns selection and the direction away from entry.
    const way: IHumanTravelDoorWayWay = prepareHumanTravelDoorWay(obstacles, {
      through: obstacle,
      ...(aperture === undefined ? {} : { aperture }),
    })(context.entry.posture.root);
    const { at, across, width, height } = way.opening;
    const along: IAutoMovieVector3 = way.out;
    const footprint: readonly IAutoMovieVector3[] = way.obstacle.footprint;
    const placement: IAutoMovieMotionHumanObstacle.IMotionResult | undefined =
      way.obstacle.motion?.(context.offset);
    const placeCorner: ReturnType<typeof prepareHumanFramePoint> | undefined =
      placement === undefined
        ? undefined
        : prepareHumanFramePoint({
            origin: placement.position,
            yaw: placement.yaw,
          });
    const rotation: IAutoMovieQuaternion = humanFrameTurn(
      (Math.atan2(along.x, along.z) * 180) / Math.PI,
    );
    const corners: IHumanDoorwayOpeningCorner[] = footprint.map((corner): IHumanDoorwayOpeningCorner => {
      // Apertures are declared in world metres. Only a moving obstacle's
      // footprint uses its local coordinates.
      const world: IAutoMovieVector3 = placeCorner?.(corner) ?? corner;
      const fromSill: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(world, at);
      return {
        across: AutoMovieEngineVector3.dot(fromSill, across),
        along: AutoMovieEngineVector3.dot(fromSill, along),
      };
    });
    let near: number = Infinity;
    let far: number = -Infinity;
    // Intersect the centreline with each footprint edge in the opening's axes.
    // HumanObstacle.prepareJudged reads the same line intersection in reverse.
    for (let i: number = 0; i < corners.length; ++i) {
      const a: IHumanDoorwayOpeningCorner = corners[i]!;
      const b: IHumanDoorwayOpeningCorner = corners[(i + 1) % corners.length]!;
      if (a.across === 0) {
        near = Math.min(near, a.along);
        far = Math.max(far, a.along);
      }
      if ((a.across < 0 && b.across > 0) || (a.across > 0 && b.across < 0)) {
        const t: number = a.across / (a.across - b.across);
        const hit: number = a.along + t * (b.along - a.along);
        near = Math.min(near, hit);
        far = Math.max(far, hit);
      }
    }
    if (near > 0 || far < 0)
      return humanValidationFailure(context, [{
        kind: "affordance",
        axis: "aperture",
        value: way.opening.id,
        feasible: null,
        reason: `the sill of ${way.opening.id} lies outside ${obstacle}'s footprint`,
        fix: "place the opening within the obstacle footprint",
      }], 0, at);
    return {
      success: true,
      value: {
        near: {
          position: AutoMovieEngineVector3.addScaled(at, along, near),
          rotation,
        },
        far: {
          position: AutoMovieEngineVector3.addScaled(at, along, far),
          rotation: { ...rotation },
        },
        width,
        height,
      },
    };
  } catch (error) {
    if (!(error instanceof AutoMovieMotionHumanRefusal) || error.structural) throw error;
    return humanValidationFailure(context, [{
      kind: error.axis === "through" ? "participant" : error.kind,
      axis: error.axis === "through" ? "obstacle" : error.axis,
      value: error.value,
      feasible: error.feasible,
      reason: error.reason,
      fix: error.fix,
    }]);
  }
}
