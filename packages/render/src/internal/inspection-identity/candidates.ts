import { AutoMovieGeometryMeshInspectionOperations } from "@automovie/geometry";
import type { IAutoMovieSceneCollision } from "@automovie/interface";

import type { AutoMovieRenderInspection } from "../../scene/inspection/AutoMovieRenderInspection";
import type { ICollisionMotionPose } from "../collision-inspection/ICollisionMotionPose";
import { boundSweptCollision } from "../collision-inspection/boundSweptCollision";
import { measureCollisionDisplacement } from "../collision-inspection/measureCollisionDisplacement";
import { spendCollisionWork } from "../collision-inspection/spendCollisionWork";
import type { ICandidatesSweptItem } from "./ICandidatesSweptItem";
import type { ILayerState } from "./ILayerState";

/**
 * External pairs whose motion over the span can carry one through the other:
 * moving more than half the thinner part's thickness, with overlapping swept
 * bounds. A pair inside one managed group, or one a jointed body declares
 * never colliding (`collectCollisionParts`' `exclusions`), is not external.
 * Visit pairs in sorted X order and charge every attempted comparison before
 * testing it. Stop at the first unaffordable visit.
 */
export function* candidates(
  first: ILayerState,
  last: ILayerState,
  budget: AutoMovieRenderInspection.IPlacedSceneCollisionMotionLimits,
): Generator<readonly [string, string] | "budget", void> {
  const swept: ICandidatesSweptItem[] = [];
  for (const [id, end] of last.motion) {
    const begin: ICollisionMotionPose | undefined = first.motion.get(id);
    if (begin === undefined) continue;
    const group: IAutoMovieSceneCollision.IGroup | undefined = last.parts.get(
      id,
    )?.group;
    const moved: number = measureCollisionDisplacement(begin, end);
    swept.push({
      id,
      box: boundSweptCollision(begin, end, moved),
      moved,
      thickness: end.thickness,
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
      if (!AutoMovieGeometryMeshInspectionOperations.subjectBoxesOverlap(a.box, b.box)) continue;
      if (a.moved + b.moved < Math.min(a.thickness, b.thickness) / 2) continue;
      yield a.id < b.id ? [a.id, b.id] : [b.id, a.id];
    }
}
