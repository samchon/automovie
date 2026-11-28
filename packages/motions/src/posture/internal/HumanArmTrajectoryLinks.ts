import {
  AutoMovieEnginePhysics,
  type AutoMovieEnginePhysicsGjkTypes,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieMotionHumanAuditTangleModel,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanArmGeometry as G } from "./HumanArmGeometry";
import { HumanArmShapes as S } from "./HumanArmShapes";
import { HumanArmTrajectoryHalfStep } from "./HumanArmTrajectoryHalfStep";
import type { HumanArmTrajectoryModel as M } from "./HumanArmTrajectoryModel";

/*
 * An arm's parts at a placement with its collider probes.
 * Parameter c: The context.
 * Parameter a: The arm.
 * Parameter k: The waypoint.
 * Parameter placed: The arm placed there, with its collider probes.
 * Returns: The parts, in the order their probes first appear.
 */
export function HumanArmTrajectoryLinks(
  c: M.IContext,
  a: number,
  k: number,
  placed: IAutoMovieMotionHumanArmGeometry.IPlaced,
): HumanArmTrajectoryLinks.ILink[] {
  const frame: IAutoMovieMotionHumanArmGeometry.IFrame = c.frames[a]![k]!;
  const model: IAutoMovieMotionHumanAuditTangleModel.IModel =
    c.setups[a]!.body.tangle;
  const solids: Map<number, AutoMovieEnginePhysicsGjkTypes.ISolid[]> =
    HumanArmTrajectoryLinks.shapes(frame, placed);
  const links: Map<number, HumanArmTrajectoryLinks.ILink> = new Map();
  for (let probe: number = G.SURFACE; probe < placed.probes.length; ++probe) {
    const part: number = frame.segments[probe - G.SURFACE]!;
    let link: HumanArmTrajectoryLinks.ILink | undefined = links.get(part);
    if (link === undefined) {
      link = {
        part,
        owner: frame.owners[probe - G.SURFACE]!,
        probes: [],
        centre: { x: 0, y: 0, z: 0 },
        radius: 0,
        reach: 0,
        offset: model.parts[part]!.offset,
        solids: solids.get(part) ?? [],
      };
      links.set(part, link);
    }
    link.probes.push(probe);
  }
  for (const link of links.values()) {
    let x: number = 0;
    let y: number = 0;
    let z: number = 0;
    for (const probe of link.probes) {
      const p: IAutoMovieVector3 = placed.probes[probe]![0];
      x += p.x;
      y += p.y;
      z += p.z;
    }
    const count: number = link.probes.length;
    link.centre = { x: x / count, y: y / count, z: z / count };
    const origin: IAutoMovieVector3 =
      HumanArmTrajectoryLinks.origins(placed)[link.owner];
    for (const probe of link.probes) {
      const p: IAutoMovieVector3 = placed.probes[probe]![0];
      link.radius = Math.max(
        link.radius,
        AutoMovieEngineVector3.distance(p, link.centre),
      );
      link.reach = Math.max(
        link.reach,
        AutoMovieEngineVector3.distance(p, origin),
      );
    }
    for (const solid of link.solids)
      for (const p of solid.points)
        link.reach = Math.max(
          link.reach,
          AutoMovieEngineVector3.distance(p, origin) + solid.radius,
        );
  }
  return [...links.values()];
}

/*
 * An arm's audit parts as link pairs read them (`HumanAuditModel.certify`):
 * each part's probes, the sphere about them, its own collider shapes as convex
 * solids, how far its probes lie outside them, and how far any point of it lies
 * from its arm segment's origin, the lever its segment's turn moves it by. A
 * pair of a part and a shape is read first as one GJK between the part's solids
 * and the shape, at the waypoint and as casts over the intervals to its
 * neighbouring read waypoints (trajopt's link pairs and cast hulls), and only a
 * pair that reading leaves is read probe by probe.
 */
export namespace HumanArmTrajectoryLinks {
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
     * How far any of its probes, or any point of its shapes, lies from its arm
     * segment's origin, metres.
     */
    reach: number;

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
    const out: Map<number, AutoMovieEnginePhysicsGjkTypes.ISolid[]> = new Map();
    for (const shape of S.colliders(frame, placed)) {
      let list: AutoMovieEnginePhysicsGjkTypes.ISolid[] | undefined = out.get(
        shape.part,
      );
      if (list === undefined) out.set(shape.part, (list = []));
      list.push(
        AutoMovieEnginePhysics.physicalShapeGjkSolid(shape.pose, shape.shape),
      );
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
    c: M.IContext,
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
  /*
   * Certify the real solids over one relative rigid frame step. The pivot
   * translates affinely and the part follows its shortest endpoint rotation.
   * A point at radius `r` from that pivot strays from its synchronous chord
   * by at most `r angle² / 8` (Schulman et al. 2014, §4.2 equation 21).
   * Widen each solid's endpoint hull by its own bound and set aside the audit
   * probe offset. The signed lower bound requires separated GJK cores. A
   * margin already met by the initial zero core bound cannot stop the search
   * before that separation is established (`physicalShapeGjk`).
   * Parameter start: The original solids at the first frame.
   * Parameter swept: The corresponding endpoint hulls in the encounter frame.
   * Parameter pivot: The first frame's pivot, in the original solids' frame.
   * Parameter angle: The part's rotation relative to the obstacle, radians.
   * Parameter obstacle: The stationary obstacle in the encounter frame.
   * Parameter offset: The audit's maximum probe distance beyond the solids.
   * Parameter floor: The strongest existing signed allowance of the part.
   * Returns: Whether all of the part's widened solids keep that allowance.
   * ://doi.org/10.1177/0278364914528132
   * @see https://doi.org/10.1177/0278364914528132
   */
  export function certifiesTurn(
    start: readonly AutoMovieEnginePhysicsGjkTypes.ISolid[],
    swept: readonly AutoMovieEnginePhysicsGjkTypes.ISolid[],
    pivot: IAutoMovieVector3,
    angle: number,
    obstacle: AutoMovieEnginePhysicsGjkTypes.ISolid,
    offset: number,
    floor: number,
  ): boolean {
    if (start.length === 0 || start.length !== swept.length) return false;
    const margin: number = floor + offset;
    for (let i: number = 0; i < swept.length; ++i) {
      const solid: AutoMovieEnginePhysicsGjkTypes.ISolid = swept[i]!;
      const first: AutoMovieEnginePhysicsGjkTypes.ISolid = start[i]!;
      let reach: number = 0;
      for (const point of first.points)
        reach = Math.max(reach, AutoMovieEngineVector3.distance(point, pivot));
      const radius: number =
        solid.radius + ((reach + first.radius) * angle * angle) / 8;
      const bound: AutoMovieEnginePhysicsGjkTypes.IBound =
        AutoMovieEnginePhysics.physicalShapeGjk(
          { points: solid.points, radius },
          obstacle,
          margin > -(radius + obstacle.radius) ? margin : undefined,
        );
      if (bound.lower < margin) return false;
    }
    return true;
  }

  /*
   * An arm's segments' origins at a placement.
   * Parameter placed: The arm placed.
   * Returns: Each segment's origin.
   */
  export function origins(
    placed: IAutoMovieMotionHumanArmGeometry.IPlaced,
  ): Record<Owner, IAutoMovieVector3> {
    return { upper: placed.shoulder, lower: placed.elbow, hand: placed.wrist };
  }
}
