import { AutoMovieGeometryMeshInspectionOperations } from "@automovie/geometry";
import type { IAutoMovieSceneCollision } from "@automovie/interface";

import type { AutoMovieRenderInspection } from "../../scene/inspection/AutoMovieRenderInspection";
import type { ICollisionMotionPose } from "../collision-inspection/ICollisionMotionPose";
import { spendCollisionWork } from "../collision-inspection/spendCollisionWork";
import type { ICandidatesSweptItem } from "./ICandidatesSweptItem";
import type { ILayerState } from "./ILayerState";
import type { StrayingReader } from "./StrayingReader";
import { boundPartSweep } from "./boundPartSweep";
import { doesPartStir } from "./doesPartStir";
import { measurePartDisplacement } from "./measurePartDisplacement";

/**
 * External pairs whose motion over the span can carry one through the other:
 * at least one moves, and their swept bounds overlap. How thin a part is says
 * nothing safe: a sheet that lies diagonally in its box has a thick box. A pair
 * inside one managed group, or one a jointed body declares never colliding
 * (`collectCollisionParts`' `exclusions`), is not external.
 * Visit pairs in sorted X order and charge every attempted comparison before
 * testing it. Stop at the first unaffordable visit.
 */
export function* candidates(
  first: ILayerState,
  last: ILayerState,
  budget: AutoMovieRenderInspection.IPlacedSceneCollisionMotionLimits,
  strays: StrayingReader,
): Generator<readonly [string, string] | "budget", void> {
  const swept: ICandidatesSweptItem[] = [];
  for (const [id, end] of last.motion) {
    const begin: ICollisionMotionPose | undefined = first.motion.get(id);
    const moved: number | null = measurePartDisplacement(first, last, id);
    if (begin === undefined || moved === null) continue;
    const straying: number = strays(first, last, id);
    const group: IAutoMovieSceneCollision.IGroup | undefined = last.parts.get(
      id,
    )?.group;
    swept.push({
      id,
      box: boundPartSweep(begin, end, moved, straying),
      stirs: doesPartStir(moved, straying),
      ...(group === undefined ? {} : { group: `${group.kind}:${group.id}` }),
    });
  }
  swept.sort((x, y): number => x.box.min.x - y.box.min.x);
  for (let i: number = 0; i < swept.length; ++i)
    for (let j: number = i + 1; j < swept.length; ++j) {
      if (!spendCollisionWork(budget, "comparisons", 1)) {
        yield "budget";
        return;
      }
      const a = swept[i]!;
      const b = swept[j]!;
      if (b.box.min.x > a.box.max.x) break;
      if (a.group !== undefined && a.group === b.group) continue;
      if (last.collected.exclusions.get(a.id)?.has(b.id) === true) continue;
      if (
        !AutoMovieGeometryMeshInspectionOperations.subjectBoxesOverlap(a.box, b.box)
      )
        continue;
      if (!a.stirs && !b.stirs) continue;
      yield a.id < b.id ? [a.id, b.id] : [b.id, a.id];
    }
}
