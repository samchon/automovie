import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEnginePhysics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanArmGeometry } from "./HumanArmGeometry";
import { HumanArmShapes } from "./HumanArmShapes";
import type { HumanArmTrajectoryModel } from "./HumanArmTrajectoryModel";
import { HumanArmTrajectoryTerms } from "./HumanArmTrajectoryTerms";
import type { IHumanArmTrajectoryWaypoint } from "./IHumanArmTrajectoryWaypoint";
import type { IHumanArmTrajectoryContextProblem } from "./IHumanArmTrajectoryContextProblem";

/*
 * A waypoint's record, built: the arm resting there placed (`resting`) and its
 * colliders, and each site's touched collider and outward normal, the collider
 * nearest the site's point when the point lies on it, among the riding arm's
 * own segment's for a site that rides an arm.
 * Parameter problem: The trajectory's problem.
 * Parameter setups: Each arm's setup.
 * Parameter resting: Each arm resting at the waypoint, coordinates: the rest arm,
 * or at a fixed last waypoint the arm the action leaves to.
 * Parameter frames: Each arm's frame there.
 * Parameter sites: Each arm's site there, on the hold.
 * Returns: The record.
 */
export function HumanArmTrajectoryWaypoint(
  problem: IHumanArmTrajectoryContextProblem,
  setups: readonly IAutoMovieMotionHumanArmGeometry.ISetup[],
  resting: readonly (readonly number[])[],
  frames: IAutoMovieMotionHumanArmGeometry.IFrame[],
  sites: (HumanArmTrajectoryModel.ISite | undefined)[],
): IHumanArmTrajectoryWaypoint {
  const placed: IAutoMovieMotionHumanArmGeometry.IPlaced[] = setups.map(
    (
      setup: IAutoMovieMotionHumanArmGeometry.ISetup,
      a: number,
    ): IAutoMovieMotionHumanArmGeometry.IPlaced =>
      HumanArmGeometry.placed(setup, frames[a]!, resting[a]!),
  );
  const colliders: IAutoMovieMotionHumanArmGeometry.IShape[][] = frames.map(
    (
      frame: IAutoMovieMotionHumanArmGeometry.IFrame,
      a: number,
    ): IAutoMovieMotionHumanArmGeometry.IShape[] =>
      HumanArmShapes.colliders(frame, placed[a]!),
  );
  const touched: number[] = sites.map((): number => -1);
  const heights: (number | undefined)[] = sites.map((): undefined => undefined);
  const normals: (IAutoMovieVector3 | undefined)[] = sites.map(
    (site: HumanArmTrajectoryModel.ISite | undefined, a: number): IAutoMovieVector3 | undefined => {
      // A grip on a held object touches no surface of the body: it is held to
      // its point on every axis, so it has no touched collider.
      if (site === undefined || problem.arms[a]!.grasp !== undefined)
        return undefined;
      const on: HumanArmTrajectoryModel.ISite["on"] = site.on;
      const candidates: IAutoMovieMotionHumanArmGeometry.IShape[] =
        on === undefined ? frames[a]!.shapes : colliders[on.arm]!;
      const owners: NormalsOwnersItem[] =
        on === undefined
          ? []
          : frames[on.arm]!.colliders.flatMap(
              (
                col: IAutoMovieMotionHumanArmGeometry.IFrame["colliders"][number],
              ): OwnersItemResult[] =>
                col.shapes.map((): NormalsOwnersResult => col.owner),
            );
      let best: number = -1;
      let least: number = Infinity;
      candidates.forEach(
        (shape: IAutoMovieMotionHumanArmGeometry.IShape, i: number): void => {
          if (on !== undefined && owners[i] !== on.owner) return;
          const d: number = AutoMovieEnginePhysics.physicalShapeSegmentDistance(
            shape.pose,
            shape.shape,
            site.point,
            site.point,
          );
          if (d < least) {
            least = d;
            best = i;
          }
        },
      );

      // A site touches the collider its point lies on, within the depth a
      // pressed skin gives (`AutoMovieEngineFilmTolerance.SELF`); a site
      // in free space, however near a collider, touches none.
      if (best < 0 || least > AutoMovieEngineFilmTolerance.SELF)
        return undefined;
      touched[a] = best;
      if (on === undefined) heights[a] = least;
      const s: IAutoMovieMotionHumanArmGeometry.IShape = candidates[best]!;
      return AutoMovieEnginePhysics.physicalShapeNormal(
        s.pose,
        s.shape,
        site.point,
        AutoMovieEngineVector3.normalize(AutoMovieEngineVector3.subtract(site.point, s.centre)),
      );
    },
  );
  return {
    frames,
    sites,
    placed,
    colliders,
    touched,
    heights,
    normals,
    reachable: frames.map(
      (frame: IAutoMovieMotionHumanArmGeometry.IFrame, a: number): number[] =>
        HumanArmShapes.reachable(frame, placed[a]!, HumanArmTrajectoryTerms.REACH),
    ),
  };
}

/*
 * The alternatives of `NormalsOwnersResult`'s site.
 */
type NormalsOwnersResult = "upper" | "lower" | "hand";

/*
 * The alternatives of `OwnersItemResult`'s site.
 */
type OwnersItemResult = "upper" | "lower" | "hand";

/*
 * The alternatives of `NormalsOwnersItem`'s site.
 */
type NormalsOwnersItem = "upper" | "lower" | "hand";
