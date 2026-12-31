import type {
  IAutoMoviePreparePhysicalGeometry,
  IAutoMovieSceneCollision,
} from "@automovie/interface";

import type { AutoMovieRenderInspection } from "../../scene/inspection/AutoMovieRenderInspection";
import type { AutoMovieRenderInspectionGeometry } from "../../scene/inspection/AutoMovieRenderInspectionGeometry";
import type { ICollectCollisionPartsBudget } from "../collision-inspection/ICollectCollisionPartsBudget";
import type { ICollisionMotionPose } from "../collision-inspection/ICollisionMotionPose";
import { collectCollisionParts } from "../collision-inspection/collectCollisionParts";
import { contactAllowancesAtLayer } from "../collision-inspection/contactAllowancesAtLayer";
import { indexContactAllowances } from "../collision-inspection/indexContactAllowances";
import { readCollisionMotion } from "../collision-inspection/readCollisionMotion";
import type { ICollisionMotionInstant } from "./ICollisionMotionInstant";
import type { ILayerState } from "./ILayerState";
import type { IObserveLayerSettled } from "./IObserveLayerSettled";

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
  settled?: ReadonlyMap<string, IObserveLayerSettled>,
  activeIds?: ReadonlySet<string>,
  previousInstant?: ICollisionMotionInstant,
): ICollisionMotionInstant {
  const states: Map<string, ILayerState> = new Map();
  for (const layer of layers) {
    const prior: IObserveLayerSettled | undefined = settled?.get(layer.id);
    const reuse: IObserveLayerSettled | undefined =
      prior !== undefined && prior.localSeconds === layer.localSeconds
        ? prior
        : undefined;
    const collected: AutoMovieRenderInspectionGeometry.IResult =
      reuse !== undefined ? reuse.collected : collect(layer, budget);
    const prevLayer: ILayerState | undefined = previousInstant?.layers.get(
      layer.id,
    );
    const parts: Map<string, IAutoMovieSceneCollision.IPart> = new Map();
    const motion: Map<string, ICollisionMotionPose> = new Map();
    for (const [index, part] of collected.parts.entries()) {
      parts.set(part.id, part);
      if (readMotion && (activeIds === undefined || activeIds.has(part.id))) {
        const prevPose: ICollisionMotionPose | undefined =
          prevLayer !== undefined && prevLayer.parts.get(part.id) === part
            ? prevLayer.motion.get(part.id)
            : undefined;
        const pose: ICollisionMotionPose | null =
          prevPose ?? readCollisionMotion(part, reuse?.placedBoxes?.[index]);
        if (pose !== null) motion.set(part.id, pose);
      }
    }
    states.set(layer.id, {
      seconds,
      layerId: layer.id,
      localSeconds: layer.localSeconds,
      ...(layer.required === undefined ? {} : { required: layer.required }),
      allowances: indexContactAllowances(reuse?.allowances ??
        contactAllowancesAtLayer(
          layer.allowances,
          layer.filmContactAllowances,
          layer.localSeconds - seconds,
          layer.localSeconds,
        )),
      geometry,
      posed: new Set(),
      collected,
      parts,
      motion,
      ...(reuse?.settledOutcomes === undefined
        ? {}
        : { settledOutcomes: reuse.settledOutcomes }),
    });
  }
  return { seconds, layers: states };
}
