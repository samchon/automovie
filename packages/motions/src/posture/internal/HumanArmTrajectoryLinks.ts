import {
  type AutoMovieEnginePhysicsGjkTypes,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieMotionHumanAuditTangleModel,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanArmGeometry } from "./HumanArmGeometry";
import { HumanArmShapes } from "./HumanArmShapes";
import { HumanArmTrajectoryHalfStep } from "./HumanArmTrajectoryHalfStep";
import type { HumanArmTrajectoryModel } from "./HumanArmTrajectoryModel";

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
): HumanArmTrajectoryLinks.ILink[] {
  const frame: IAutoMovieMotionHumanArmGeometry.IFrame = c.frames[a]![k]!;
  const cached: HumanArmTrajectoryLinks.IPlacement | undefined =
    c.linkPlacements?.get(placed);
  if (cached?.frame === frame) return cached.links;

  const solids: Map<number, AutoMovieEnginePhysicsGjkTypes.ISolid[]> =
    HumanArmTrajectoryLinks.shapes(frame, placed);
  // Each part's probes, segment and offset belong to the frame, grouped once
  // (`grouped`); a placement reads only the sphere about its probes. A
  // placement without its collider probes has no parts.
  const result: HumanArmTrajectoryLinks.ILink[] = (
    placed.probes.length > HumanArmGeometry.SURFACE
      ? grouped(frame, c.setups[a]!.body.tangle)
      : []
  ).map((group: IGroup): HumanArmTrajectoryLinks.ILink => {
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
      solids: solids.get(group.part) ?? [],
    };
  });
  c.linkPlacements?.set(placed, { frame, links: result });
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
  owner: HumanArmTrajectoryLinks.Owner;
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
  const known: readonly IGroup[] | undefined = GROUPS.get(frame);
  if (known !== undefined) return known;
  const groups: Map<number, IGroup> = new Map();
  frame.segments.forEach((part: number, i: number): void => {
    let group: IGroup | undefined = groups.get(part);
    if (group === undefined) {
      group = {
        part,
        owner: frame.owners[i]!,
        probes: [],
        offset: model.parts[part]!.offset,
      };
      groups.set(part, group);
    }
    group.probes.push(HumanArmGeometry.SURFACE + i);
  });
  const out: readonly IGroup[] = [...groups.values()];
  GROUPS.set(frame, out);
  return out;
}

/*
 * Each frame's grouping, made once.
 */
const GROUPS: WeakMap<
  IAutoMovieMotionHumanArmGeometry.IFrame,
  readonly IGroup[]
> = new WeakMap();

/*
 * An arm's audit parts as link pairs read them (`HumanAuditModel.certify`):
 * each part's probes, the sphere about them, its own collider shapes as convex
 * solids, and how far its probes lie outside them. A pair of a part and a shape
 * is read first as one GJK between the part's solids and the shape, at the
 * waypoint and as casts over the intervals to its neighbouring read waypoints
 * (trajopt's link pairs and cast hulls), and only a pair that reading leaves is
 * read probe by probe.
 */
export namespace HumanArmTrajectoryLinks {
  /* One placement's link geometry in its original frame. */
  export interface IPlacement {
    frame: IAutoMovieMotionHumanArmGeometry.IFrame;
    links: ILink[];
  }

  /*
   * An arm segment a collider rides on.
   */
  export type Owner = IAutoMovieMotionHumanArmGeometry.IFrame["owners"][number];

  /*
   * One audit part of an arm, placed.
   */
  export interface ILink {
    /*
     * The part, by its index in the body's tangle model.
     */
    part: number;

    /*
     * The arm segment it rides on.
     */
    owner: Owner;

    /*
     * Its collider probes, by index among the placed arm's probes.
     */
    probes: number[];

    /*
     * The centre of the sphere about its probes, world metres.
     */
    centre: IAutoMovieVector3;

    /*
     * That sphere's radius, metres.
     */
    radius: number;

    /*
     * How far its probes lie outside its own shapes, at most, metres
     * (`IAutoMovieMotionHumanAuditTangleModel.IPart.offset`).
     */
    offset: number;

    /*
     * Its own collider shapes placed, as convex solids.
     */
    solids: AutoMovieEnginePhysicsGjkTypes.ISolid[];
  }

  /*
   * An arm's own collider shapes placed, as convex solids, by the audit part
   * each belongs to.
   * Parameter frame: The frame.
   * Parameter placed: The arm placed in it.
   * Returns: The solids by part, in the frame's collider order.
   */
  export function shapes(
    frame: IAutoMovieMotionHumanArmGeometry.IFrame,
    placed: IAutoMovieMotionHumanArmGeometry.IPlaced,
  ): Map<number, AutoMovieEnginePhysicsGjkTypes.ISolid[]> {
    // The placement's own solids (`HumanArmShapes.placedColliders`), in the
    // same collider and shape order, built once for every reader.
    const placedColliders: HumanArmShapes.IPlacedColliders = HumanArmShapes.placedColliders(
      frame,
      placed,
    );
    const out: Map<number, AutoMovieEnginePhysicsGjkTypes.ISolid[]> = new Map();
    let index: number = 0;
    for (const collider of frame.colliders) {
      let list: AutoMovieEnginePhysicsGjkTypes.ISolid[] | undefined = out.get(
        collider.part,
      );
      for (let s: number = 0; s < collider.shapes.length; ++s) {
        if (list === undefined) out.set(collider.part, (list = []));
        list.push(placedColliders.solid(index++));
      }
    }
    return out;
  }

  /*
   * An arm's solids at one frame of an interval.
   */
  export interface IStep {
    /*
     * The frame's waypoint.
     */
    at: number;

    /*
     * The arm's solids there, by part (`shapes`).
     */
    solids: Map<number, AutoMovieEnginePhysicsGjkTypes.ISolid[]>;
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
  export function cast(
    c: HumanArmTrajectoryModel.IContext,
    a: number,
    k: number,
    part: number,
    steps: readonly IStep[],
    shape: number,
  ): AutoMovieEnginePhysicsGjkTypes.ISolid[] {
    const first: readonly AutoMovieEnginePhysicsGjkTypes.ISolid[] =
      steps[0]?.solids.get(part) ?? [];
    return first.map(
      (
        _: AutoMovieEnginePhysicsGjkTypes.ISolid,
        i: number,
      ): AutoMovieEnginePhysicsGjkTypes.ISolid => {
        const points: IAutoMovieVector3[] = [];
        let radius: number = 0;
        for (const step of steps) {
          const at: AutoMovieEnginePhysicsGjkTypes.ISolid | undefined =
            step.solids.get(part)?.[i];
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
}
