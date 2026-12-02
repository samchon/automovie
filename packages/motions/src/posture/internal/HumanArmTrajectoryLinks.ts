import {
  type AutoMovieEnginePhysicsGjkTypes,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieMotionHumanAuditTangleModel,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_ARM_SURFACE_PROBE } from "./HUMAN_ARM_SURFACE_PROBE";
import { HumanArmShapes } from "./HumanArmShapes";
import { HumanArmTrajectoryHalfStep } from "./HumanArmTrajectoryHalfStep";
import type { HumanArmTrajectoryModel } from "./HumanArmTrajectoryModel";
import type { HumanArmTrajectoryLinksOwner } from "./HumanArmTrajectoryLinksOwner";
import type { IHumanArmTrajectoryLinksLink } from "./IHumanArmTrajectoryLinksLink";
import type { IHumanArmTrajectoryLinksStep } from "./IHumanArmTrajectoryLinksStep";

/*
 * An arm's parts at a placement with its collider probes.
 * Parameter c: The context.
 * Parameter a: The arm.
 * Parameter k: The waypoint.
 * Returns: The reader of the parts, in the order their probes first appear, at
 * the arm placed there, with its collider probes.
 */
export function prepareHumanArmTrajectoryLinks(
  c: HumanArmTrajectoryModel.IContext,
  a: number,
  k: number,
): (
  placed: IAutoMovieMotionHumanArmGeometry.IPlaced,
) => IHumanArmTrajectoryLinksLink[] {
  const frame: IAutoMovieMotionHumanArmGeometry.IFrame = c.frames[a]![k]!;
  const shapes: ReturnType<typeof prepareHumanArmLinkShapes> =
    prepareHumanArmLinkShapes(frame);
  // Each part's probes, segment and offset belong to the frame, grouped once
  // (`grouped`); a placement reads only the sphere about its probes.
  const groups: readonly IGroup[] = grouped(frame, c.setups[a]!.body.tangle);
  return (
    placed: IAutoMovieMotionHumanArmGeometry.IPlaced,
  ): IHumanArmTrajectoryLinksLink[] => {
    // A placement without its collider probes has no parts.
    if (placed.probes.length <= HUMAN_ARM_SURFACE_PROBE) return [];
    const solids: readonly (
      | AutoMovieEnginePhysicsGjkTypes.ISolid[]
      | undefined
    )[] = shapes(placed);
    return groups.map((group: IGroup): IHumanArmTrajectoryLinksLink => {
      let x: number = 0;
      let y: number = 0;
      let z: number = 0;
      for (const probe of group.probes) {
        const p: IAutoMovieVector3 = placed.probes[probe]![0];
        x += p.x;
        y += p.y;
        z += p.z;
      }
      const count: number = group.probes.length;
      const centre: IAutoMovieVector3 = {
        x: x / count,
        y: y / count,
        z: z / count,
      };
      let radius: number = 0;
      for (const probe of group.probes)
        radius = Math.max(
          radius,
          AutoMovieEngineVector3.distance(placed.probes[probe]![0], centre),
        );
      return {
        part: group.part,
        owner: group.owner,
        probes: group.probes,
        centre,
        radius,
        offset: group.offset,
        solids: solids[group.part] ?? [],
      };
    });
  };
}

/*
 * An audit part's collider probes in a frame, as every placement there groups
 * them: its probes in order, the segment they ride and how far they lie outside
 * the part's shapes. A frame's structure is fixed once it is built, so the
 * grouping is made once per frame and every placement reads it, as Godot keeps
 * a skeleton's process order until its structure changes and walks it on every
 * pose update (`Skeleton3D::_update_process_order`, godotengine/godot
 * scene/3d/skeleton_3d.cpp lines 251-293 at commit
 * 7c97c297793ce4711679491d34693a5719a79ebe, MIT).
 */
interface IGroup {
  part: number;
  owner: HumanArmTrajectoryLinksOwner;
  probes: number[];
  offset: number;
}

/*
 * A frame's parts, in the order their probes first appear.
 */
function grouped(
  frame: IAutoMovieMotionHumanArmGeometry.IFrame,
  model: IAutoMovieMotionHumanAuditTangleModel.IModel,
): readonly IGroup[] {
  // The frame lists a part's probes together, so a part starts where the one
  // before it ends.
  const starts: number[] = [];
  frame.surface.forEach(
    ({ segment }: IAutoMovieMotionHumanArmGeometry.IFrameProbe, i: number): void => {
      if (i === 0 || frame.surface[i - 1]!.segment !== segment) starts.push(i);
    },
  );
  return starts.map((start: number, g: number): IGroup => {
    const { segment: part, owner }: IAutoMovieMotionHumanArmGeometry.IFrameProbe =
      frame.surface[start]!;
    return {
      part,
      owner,
      probes: Array.from(
        { length: (starts[g + 1] ?? frame.surface.length) - start },
        (_: unknown, i: number): number => HUMAN_ARM_SURFACE_PROBE + start + i,
      ),
      offset: model.parts[part]!.offset,
    };
  });
}

/*
 * An arm's own collider shapes placed, as convex solids, by the audit part
 * each belongs to.
 * Parameter frame: The frame.
 * Returns: The reader of the solids by part, in the frame's collider order, at
 * the arm placed in it.
 */
export function prepareHumanArmLinkShapes(
  frame: IAutoMovieMotionHumanArmGeometry.IFrame,
): (
  placed: IAutoMovieMotionHumanArmGeometry.IPlaced,
) => (AutoMovieEnginePhysicsGjkTypes.ISolid[] | undefined)[] {
  // The placement's own solids (`HumanArmShapes.preparePlacedColliders`), in
  // the same collider and shape order.
  const colliders: ReturnType<typeof HumanArmShapes.preparePlacedColliders> =
    HumanArmShapes.preparePlacedColliders(frame);
  // Each part's solids by their places in that order.
  const places: (readonly number[] | undefined)[] = [];
  let count: number = 0;
  for (const collider of frame.colliders) {
    const start: number = count;
    count += collider.shapes.length;
    if (collider.shapes.length !== 0)
      places[collider.part] = [
        ...(places[collider.part] ?? []),
        ...collider.shapes.map((_: unknown, s: number): number => start + s),
      ];
  }
  return (
    placed: IAutoMovieMotionHumanArmGeometry.IPlaced,
  ): (AutoMovieEnginePhysicsGjkTypes.ISolid[] | undefined)[] => {
    const { solid }: HumanArmShapes.IPlacedColliders = colliders(placed);
    return places.map(
      (
        list: readonly number[] | undefined,
      ): AutoMovieEnginePhysicsGjkTypes.ISolid[] | undefined =>
        list?.map(
          (index: number): AutoMovieEnginePhysicsGjkTypes.ISolid =>
            solid(index),
        ),
    );
  };
}

/*
 * Each of a part's solids cast over frames of an interval: the convex hull of
 * its places at those frames, each carried into a shape's frame at the
 * interval's first waypoint (`HumanArmTrajectoryHalfStep.prepareCarry`): the cast
 * hull of trajopt, the convex hull of consecutive poses (Schulman et al.
 * 2014, section IV-B), over the whole interval or over one frame step of it.
 * Parameter c: The context.
 * Parameter a: The arm.
 * Parameter k: The interval's first waypoint, whose frame of the shape the places
 * are carried into.
 * Parameter part: The part.
 * Parameter frames: The waypoints of the frames cast over, in order.
 * Parameter shape: The shape, by its index in the frame at `k`.
 * Returns: The reader of the casts, one per solid the part has at the first
 * frame, at the arm's solids at those frames, in order.
 */
export function prepareCastHumanArmLink(
  c: HumanArmTrajectoryModel.IContext,
  a: number,
  k: number,
  part: number,
  frames: readonly number[],
  shape: number,
): (
  steps: readonly IHumanArmTrajectoryLinksStep[],
) => AutoMovieEnginePhysicsGjkTypes.ISolid[] {
  const carries: readonly ReturnType<
    typeof HumanArmTrajectoryHalfStep.prepareCarry
  >[] = frames.map(
    (
      g: number,
    ): ReturnType<typeof HumanArmTrajectoryHalfStep.prepareCarry> =>
      HumanArmTrajectoryHalfStep.prepareCarry(c, a, k, g, shape),
  );
  return (
    steps: readonly IHumanArmTrajectoryLinksStep[],
  ): AutoMovieEnginePhysicsGjkTypes.ISolid[] => {
    const first: readonly AutoMovieEnginePhysicsGjkTypes.ISolid[] =
      steps[0]?.solids[part] ?? [];
    return first.map(
      (
        _: AutoMovieEnginePhysicsGjkTypes.ISolid,
        i: number,
      ): AutoMovieEnginePhysicsGjkTypes.ISolid => {
        const points: IAutoMovieVector3[] = [];
        let radius: number = 0;
        steps.forEach(
          (step: IHumanArmTrajectoryLinksStep, s: number): void => {
            const at: AutoMovieEnginePhysicsGjkTypes.ISolid | undefined =
              step.solids[part]?.[i];
            if (at === undefined) return;
            radius = Math.max(radius, at.radius);
            for (const p of at.points) points.push(carries[s]!(p).point);
          },
        );
        return { points, radius };
      },
    );
  };
}
