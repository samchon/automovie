import { AutoMovieGeometryText } from "@automovie/geometry";
import type {
  IAutoMovieSceneCollision,
  IAutoMovieSubjectBox,
} from "@automovie/interface";
import { AutoMoviePhysicsBoxTree } from "@automovie/physics";

import type { ICollisionMotionPose } from "../collision-inspection/ICollisionMotionPose";
import type { ICandidatesSweptItem } from "./ICandidatesSweptItem";
import type { ILayerState } from "./ILayerState";
import type { StrayingReader } from "./StrayingReader";
import { boundPartSweep } from "./boundPartSweep";
import { doesPartStir } from "./doesPartStir";
import { measurePartDisplacement } from "./measurePartDisplacement";

/**
 * Find external motion pairs in path order for an unbounded comparison budget.
 *
 * Each mover looks before it goes into the tree, so it sees only earlier
 * movers. Stationary parts only query the finished tree, since every eligible
 * pair has a moving member. An empty tree needs no stationary bounds.
 *
 * @param strays How far each part strays. Absent, nothing is known of any.
 */
export function findMotionCandidatePairs(
  first: ILayerState,
  last: ILayerState,
  strays: StrayingReader = (): number => Infinity,
): readonly (readonly [string, string])[] {
  const moving: Omit<ICandidatesSweptItem, "box">[] = [];
  const stationary: (readonly [
    string,
    ICollisionMotionPose,
    ICollisionMotionPose,
    IAutoMovieSceneCollision.IGroup | undefined,
  ])[] = [];
  const tree: AutoMoviePhysicsBoxTree.ITree = AutoMoviePhysicsBoxTree.prepare();
  const partners: Map<string, string[]> = new Map();

  function visit(
    id: string,
    begin: ICollisionMotionPose,
    end: ICollisionMotionPose,
    moved: number,
    straying: number,
    owner: IAutoMovieSceneCollision.IGroup | undefined,
  ): void {
    const { min, max }: IAutoMovieSubjectBox = boundPartSweep(
      begin, end, moved, straying,
    );
    const bounds: readonly number[] = [min.x, min.y, min.z, max.x, max.y, max.z];
    const group: string | undefined =
      owner === undefined ? undefined : `${owner.kind}:${owner.id}`;
    const excluded: ReadonlySet<string> | undefined =
      last.collected.exclusions.get(id);
    tree.visit(bounds, (index: number): void => {
      const other: Omit<ICandidatesSweptItem, "box"> = moving[index]!;
      if (group !== undefined && group === other.group) return;
      if (excluded?.has(other.id) === true) return;
      const ordered: boolean = AutoMovieGeometryText.compareCodeUnits(id, other.id) < 0;
      const left: string = ordered ? id : other.id;
      const right: string = ordered ? other.id : id;
      const groupPartners: string[] | undefined = partners.get(left);
      if (groupPartners === undefined) partners.set(left, [right]);
      else groupPartners.push(right);
    });
    if (!doesPartStir(moved, straying)) return;
    tree.put(moving.length, bounds);
    moving.push({
      id,
      stirs: true,
      ...(group === undefined ? {} : { group }),
    });
  }

  for (const [id, end] of last.motion) {
    const begin: ICollisionMotionPose | undefined = first.motion.get(id);
    const moved: number | null = measurePartDisplacement(first, last, id);
    if (begin === undefined || moved === null) continue;
    const part: IAutoMovieSceneCollision.IPart | undefined = last.parts.get(id);
    const straying: number = strays(first, last, id);
    if (doesPartStir(moved, straying))
      visit(id, begin, end, moved, straying, part?.group);
    else stationary.push([id, begin, end, part?.group]);
  }
  if (moving.length === 0) return [];
  for (const [id, begin, end, owner] of stationary)
    visit(id, begin, end, 0, 0, owner);

  // Sort each distinct first path once, then only its own partners.
  const pairs: (readonly [string, string])[] = [];
  for (
    const left of
    [...partners.keys()].sort(AutoMovieGeometryText.compareCodeUnits)
  )
    for (
      const right of
      partners.get(left)!.sort(AutoMovieGeometryText.compareCodeUnits)
    )
      pairs.push([left, right]);
  return pairs;
}
