import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieResolvedBones,
} from "@automovie/interface";
import { humanColliderPlacementMinima } from "./humanColliderPlacementMinima";
import type { IHumanColliderPlacementMinimaSelection } from "./IHumanColliderPlacementMinimaSelection";

/*
 * Bind ordered floor minima for fixed bone-name groups. Omission requests one
 * whole-profile minimum. Each group result starts at Infinity; an actual
 * shape can update several groups in their original group order.
 */
export function prepareHumanColliderMinima(
  body: IAutoMovieMotionHumanBody,
  groups?: readonly (readonly AutoMovieHumanoidBone[])[],
): (
  bones: IAutoMovieResolvedBones,
) => number[] {
  if (groups === undefined) return bindMinima(body.colliders.segments);
  const membership: Map<string, number[]> = new Map();
  let count: number = 0;
  for (const group of groups) {
    const index: number = count++;
    const names: AutoMovieHumanoidBone[] = [...group];
    for (const name of names) {
      let entries: number[] | undefined = membership.get(name);
      if (entries === undefined) {
        entries = [];
        membership.set(name, entries);
      }
      entries.push(index);
    }
  }
  const selected: IAutoMovieMotionHumanColliders.ISegment[] =
    body.colliders.segments.filter(
      (segment: IAutoMovieMotionHumanColliders.ISegment): boolean =>
        membership.has(segment.bone),
    );
  return bindMinima(selected, { count, membership });
}

/*
 * Keep the returned reader outside any source-body or caller-set lexical scope.
 */
function bindMinima(
  segments: readonly IAutoMovieMotionHumanColliders.ISegment[],
  selection?: IHumanColliderPlacementMinimaSelection,
): (
  bones: IAutoMovieResolvedBones,
) => number[] {
  return (
    bones: IAutoMovieResolvedBones,
  ): number[] => humanColliderPlacementMinima(segments, bones, selection);
}
