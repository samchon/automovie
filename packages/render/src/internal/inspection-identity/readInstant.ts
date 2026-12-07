import type { IAutoMoviePreparePhysicalGeometry, IAutoMovieSceneCollision } from "@automovie/interface";
import type { AutoMovieRenderInspectionGeometry } from "../../scene/AutoMovieRenderInspectionGeometry";
import { collectCollisionParts } from "../collision-inspection/collectCollisionParts";
import { prepareCollisionSolidLookup } from "../collision-inspection/prepareCollisionSolidLookup";
import { readCollisionMotion } from "../collision-inspection/readCollisionMotion";
import type { ICollisionMotionPose } from "../collision-inspection/ICollisionMotionPose";
import type { AutoMovieRenderInspection } from "../../scene/AutoMovieRenderInspection";
import type { ICollisionMotionInstant } from "./ICollisionMotionInstant";
import type { ILayerState } from "./ILayerState";
import type { ICollectCollisionPartsBudget } from "../collision-inspection/ICollectCollisionPartsBudget";

/**
 * Collect every layer at this placement and record feature poses for a swept
 * search.
 */
export function readInstant(
  seconds: number,
  layers: readonly AutoMovieRenderInspection.IPlacedSceneCollisionMotionLayer[],
  budget: ICollectCollisionPartsBudget,
  geometry: Pick<IAutoMoviePreparePhysicalGeometry.IQueries, "contact">,
  readMotion: boolean,
  collect: typeof AutoMovieRenderInspectionGeometry.collectCollisionParts =
    collectCollisionParts,
): ICollisionMotionInstant {
  const states: Map<string, ILayerState> = new Map();
  for (const layer of layers) {
    const collected: AutoMovieRenderInspectionGeometry.IResult =
      collect(layer, budget);
    const parts: Map<string, IAutoMovieSceneCollision.IPart> = new Map();
    const motion: Map<string, ICollisionMotionPose> = new Map();
    for (const part of collected.parts) {
      parts.set(part.id, part);
      if (readMotion) {
        const pose: ICollisionMotionPose | null = readCollisionMotion(
          part,
        );
        if (pose !== null) motion.set(part.id, pose);
      }
    }
    states.set(layer.id, {
      seconds,
      layerId: layer.id,
      localSeconds: layer.localSeconds,
      allowances: layer.allowances,
      geometry,
      collected,
      parts,
      motion,
      solidOf: prepareCollisionSolidLookup(
        parts,
        collected.surfaces,
      ),
    });
  }
  return { seconds, layers: states };
}
