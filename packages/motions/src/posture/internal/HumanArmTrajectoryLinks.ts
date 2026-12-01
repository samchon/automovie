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
 * Parameter placed: The arm placed there, with its collider probes.
 * Returns: The parts, in the order their probes first appear.
 */
export function HumanArmTrajectoryLinks(
  c: HumanArmTrajectoryModel.IContext,
  a: number,
  k: number,
  placed: IAutoMovieMotionHumanArmGeometry.IPlaced,
): IHumanArmTrajectoryLinksLink[] {
  const frame: IAutoMovieMotionHumanArmGeometry.IFrame = c.frames[a]![k]!;
  const solids: readonly (
    | AutoMovieEnginePhysicsGjkTypes.ISolid[]
    | undefined
  )[] = humanArmLinkShapes(frame, placed);
  // Each part's probes, segment and offset belong to the frame, grouped once
  // (`grouped`); a placement reads only the sphere about its probes. A
  // placement without its collider probes has no parts.
  const result: IHumanArmTrajectoryLinksLink[] = (
    placed.probes.length > HUMAN_ARM_SURFACE_PROBE
      ? grouped(frame, c.setups[a]!.body.tangle)
      : []
  ).map((group: IGroup): IHumanArmTrajectoryLinksLink => {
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
  return result;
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
  const groups: IGroup[] = [];
  frame.segments.forEach((part: number, i: number): void => {
    // The frame lists a part's probes together.
    let group: IGroup | undefined = groups[groups.length - 1];
    if (group?.part !== part) {
      group = {
        part,
        owner: frame.owners[i]!,
        probes: [],
        offset: model.parts[part]!.offset,
      };
      groups.push(group);
    }
    group.probes.push(HUMAN_ARM_SURFACE_PROBE + i);
  });
  return groups;
}

/*
 * An arm's own collider shapes placed, as convex solids, by the audit part
 * each belongs to.
 * Parameter frame: The frame.
 * Parameter placed: The arm placed in it.
 * Returns: The solids by part, in the frame's collider order.
 */
export function humanArmLinkShapes(
  frame: IAutoMovieMotionHumanArmGeometry.IFrame,
  placed: IAutoMovieMotionHumanArmGeometry.IPlaced,
): (AutoMovieEnginePhysicsGjkTypes.ISolid[] | undefined)[] {
  // The placement's own solids (`HumanArmShapes.placedColliders`), in the
  // same collider and shape order, built once for every reader.
  const placedColliders: HumanArmShapes.IPlacedColliders = HumanArmShapes.placedColliders(
    frame,
    placed,
  );
  const out: (AutoMovieEnginePhysicsGjkTypes.ISolid[] | undefined)[] = [];
  let index: number = 0;
  for (const collider of frame.colliders) {
    let list: AutoMovieEnginePhysicsGjkTypes.ISolid[] | undefined =
      out[collider.part];
    for (let s: number = 0; s < collider.shapes.length; ++s) {
      if (list === undefined) out[collider.part] = list = [];
      list.push(placedColliders.solid(index++));
    }
  }
  return out;
}

/*
 * Each of a part's solids cast over frames of an interval: the convex hull of
 * its places at those frames, each carried into a shape's frame at the
 * interval's first waypoint (`HumanArmTrajectoryHalfStep.carry`): the cast
 * hull of trajopt, the convex hull of consecutive poses (Schulman et al.
 * 2014, section IV-B), over the whole interval or over one frame step of it.
 * Parameter c: The context.
 * Parameter a: The arm.
 * Parameter k: The interval's first waypoint, whose frame of the shape the places
 * are carried into.
 * Parameter part: The part.
 * Parameter steps: The arm's solids at the frames cast over, in order.
 * Parameter shape: The shape, by its index in the frame at `k`.
 * Returns: The casts, one per solid the part has at the first frame.
 */
export function castHumanArmLink(
  c: HumanArmTrajectoryModel.IContext,
  a: number,
  k: number,
  part: number,
  steps: readonly IHumanArmTrajectoryLinksStep[],
  shape: number,
): AutoMovieEnginePhysicsGjkTypes.ISolid[] {
  const first: readonly AutoMovieEnginePhysicsGjkTypes.ISolid[] =
    steps[0]?.solids[part] ?? [];
  return first.map(
    (
      _: AutoMovieEnginePhysicsGjkTypes.ISolid,
      i: number,
    ): AutoMovieEnginePhysicsGjkTypes.ISolid => {
      const points: IAutoMovieVector3[] = [];
      let radius: number = 0;
      for (const step of steps) {
        const at: AutoMovieEnginePhysicsGjkTypes.ISolid | undefined =
          step.solids[part]?.[i];
        if (at === undefined) continue;
        radius = Math.max(radius, at.radius);
        for (const p of at.points)
          points.push(
            HumanArmTrajectoryHalfStep.carry(c, a, k, step.at, shape, p)
              .point,
          );
      }
      return { points, radius };
    },
  );
}
