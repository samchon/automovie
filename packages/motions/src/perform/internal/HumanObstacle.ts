import {
  AutoMovieEnginePhysics,
  AutoMovieEnginePlanarHull,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanObject,
  IAutoMovieMotionHumanObstacle,
  IAutoMovieMotionObstacleAperture,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanObject } from "../AutoMovieMotionHumanObject";

/*
 * What stands in a person's way: a wall, a piece of furniture, a door frame,
 * each a solid of the scene with the openings a person may pass through.
 *
 * An obstacle is a convex footprint on the floor with the heights its solid
 * spans, and its apertures: an opening is a line across the footprint with a
 * clear width and a clear height (a doorway, a gap in a fence, the space under
 * a beam). A law that moves a body across the floor asks `blocking` whether a
 * straight stretch of its path meets a solid, and where: a path that meets none
 * is free, one that crosses an obstacle through an opening wide and tall enough
 * for the body is free too, and any other is blocked, with the reason a refusal
 * reports (a wall in the way, an opening too narrow, too little headroom).
 *
 * Nothing here plans a way round: a law refuses or steers, and the production's
 * own path gives the way.
 */
export namespace HumanObstacle {
  /*
   * Why a path is blocked, as data: a solid with no opening on the path, an
   * opening narrower than the body, or one lower than it.
   */
  export const CAUSES = [
    "solid",
    "narrow",
    "headroom",
  ] as const satisfies readonly NonNullable<
    IAutoMovieMotionHumanObstacle.IBlock["cause"]
  >[];

  /*
   * A straight wall as an obstacle.
   * Parameter subject: Its subject id.
   * Parameter from: One end of its centre line on the floor, world metres.
   * Parameter to: The other end.
   * Parameter thickness: Its thickness, metres.
   * Parameter height: Its height, metres.
   * Parameter apertures: Its openings.
   * Returns: The obstacle.
   * When the two ends coincide, or the thickness or the height
   * is not positive.
   */
  export function wall(
    subject: string,
    from: IAutoMovieVector3,
    to: IAutoMovieVector3,
    thickness: number,
    height: number,
    apertures: readonly IAutoMovieMotionObstacleAperture[] = [],
  ): IAutoMovieMotionHumanObstacle {
    const length: number = Math.hypot(to.x - from.x, to.z - from.z);
    if (length <= 0 || thickness <= 0 || height <= 0)
      throw new Error(
        `The wall ${subject} needs two different ends, a positive thickness and a positive height`,
      );
    const half: number = thickness / 2;
    const nx: number = (-(to.z - from.z) / length) * half;
    const nz: number = ((to.x - from.x) / length) * half;
    return {
      subject,
      footprint: [
        { x: from.x + nx, y: 0, z: from.z + nz },
        { x: to.x + nx, y: 0, z: to.z + nz },
        { x: to.x - nx, y: 0, z: to.z - nz },
        { x: from.x - nx, y: 0, z: from.z - nz },
      ],
      bottom: 0,
      top: height,
      ...(apertures.length === 0 ? {} : { apertures }),
    };
  }

  /*
   * How far the polygon that stands for a round collider's outline on the floor
   * may lie outside it, metres (provisional: a millimetre, under any clearance
   * a passage is judged by).
   */
  export const ROUND: number = 0.001;

  /*
   * A placed object as an obstacle, from its own colliders and openings.
   *
   * The footprint is the convex hull, on the floor plan, of the object's
   * colliders where the placement puts them: a box's corners and a hull's
   * vertices exactly, and a sphere's or a capsule's round outline (a capsule
   * projects to the hull of its two end spheres' discs) as the regular polygon
   * whose edges touch the disc, with enough sides that its corners stand within
   * `ROUND` of it, so the footprint never leaves out any of the solid. The
   * bottom and the top are the colliders' least and greatest heights, and the
   * openings are the object's `aperture` affordances (`apertures`).
   * Parameter subject: Its subject id.
   * Parameter model: The object, whose colliders (`shapes`) say where its solid
   * stands.
   * Returns: The reader of the obstacle where a placement puts it.
   * When the object has no colliders, or its colliders cover no
   * area of the floor plan.
   */
  export function prepareObject(
    subject: string,
    model: IAutoMovieMotionHumanObject.IModel,
  ): (
    placement: IAutoMovieMotionHumanObject.IPlacement,
  ) => IAutoMovieMotionHumanObstacle {
    const shapes: IAutoMoviePhysicalShape[] = model.shapes?.() ?? [];
    if (shapes.length === 0)
      throw new Error(
        `The object ${subject} has no colliders, so nothing says where its solid stands: give it shapes, or state it as a wall`,
      );
    const apertures: ReturnType<
      typeof AutoMovieMotionHumanObject.prepareApertures
    > = AutoMovieMotionHumanObject.prepareApertures(model);
    const frame: ReturnType<typeof AutoMovieMotionHumanObject.prepareFrame> =
      AutoMovieMotionHumanObject.prepareFrame();
    const vertices: ReturnType<typeof AutoMovieEnginePlanarHull.prepareVertices<"x", "z">> =
      AutoMovieEnginePlanarHull.prepareVertices("x", "z");
    const bounded: readonly {
      shape: IAutoMoviePhysicalShape;
      bounds: ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeBounds>;
    }[] = shapes.map(
      (
        shape: IAutoMoviePhysicalShape,
      ): {
        shape: IAutoMoviePhysicalShape;
        bounds: ReturnType<
          typeof AutoMovieEnginePhysics.preparePhysicalShapeBounds
        >;
      } => ({
        shape,
        bounds: AutoMovieEnginePhysics.preparePhysicalShapeBounds(shape),
      }),
    );
    return (
      placement: IAutoMovieMotionHumanObject.IPlacement,
    ): IAutoMovieMotionHumanObstacle => {
      const placed: IAutoMovieRigidTransform = frame(placement);
      const corners: IAutoMovieVector3[] = [];
      let bottom: number = Infinity;
      let top: number = -Infinity;
      for (const { shape, bounds: boundsOf } of bounded) {
        const bounds: IObjectBounds = boundsOf(placed);
        bottom = Math.min(bottom, bounds.min.y);
        top = Math.max(top, bounds.max.y);
        const solid: ReturnType<
          typeof AutoMovieEnginePhysics.physicalShapeGjkSolid
        > = AutoMovieEnginePhysics.preparePhysicalShapeGjkSolid(shape)(placed);
        for (const point of solid.points) {
          if (shape.kind === "sphere" || shape.kind === "capsule")
            disc(corners, point, solid.radius);
          else corners.push(point);
        }
      }
      const footprint: IAutoMovieVector3[] = hull(vertices, corners);
      if (footprint.length < 3)
        throw new Error(
          `The object ${subject}'s colliders cover no area of the floor plan, so they stand in no path's way`,
        );
      const openings: IAutoMovieMotionObstacleAperture[] =
        apertures(placement);
      return {
        subject,
        footprint,
        bottom,
        top,
        ...(openings.length === 0 ? {} : { apertures: openings }),
      };
    };
  }

  /*
   * The first obstacle a straight stretch of a path cannot pass, if any.
   * Parameter obstacles: The scene's obstacles.
   * Parameter need: What the body needs of a passage.
   * Returns: The reader of a stretch, from where it starts on the floor to where
   * it ends, world metres: the nearest block along it, or null when the stretch
   * is free.
   */
  export function prepareBlocking(
    obstacles: readonly IAutoMovieMotionHumanObstacle[],
    need: IAutoMovieMotionHumanObstacle.INeed,
  ): (
    from: IAutoMovieVector3,
    to: IAutoMovieVector3,
  ) => IAutoMovieMotionHumanObstacle.IBlock | null {
    const solids: readonly ISolid[] = obstacles
      .filter(
        (obstacle: IAutoMovieMotionHumanObstacle): boolean =>
          !(obstacle.bottom >= need.height || obstacle.top <= 0),
      )
      .map(
        (obstacle: IAutoMovieMotionHumanObstacle): ISolid => ({
          enters: prepareEnters(obstacle.footprint),
          // A solid that starts above the floor and below the body's height (a
          // beam, a lintel) leaves too little headroom under it.
          judged:
            obstacle.bottom > 0
              ? (
                  from: IAutoMovieVector3,
                ): IAutoMovieMotionHumanObstacle.IBlock => ({
                  subject: obstacle.subject,
                  at: from,
                  distance: 0,
                  cause: "headroom",
                  short: { has: obstacle.bottom, needs: need.height },
                })
              : prepareJudged(obstacle, need),
        }),
      );
    return (
      from: IAutoMovieVector3,
      to: IAutoMovieVector3,
    ): IAutoMovieMotionHumanObstacle.IBlock | null => {
      const dx: number = to.x - from.x;
      const dz: number = to.z - from.z;
      const length: number = Math.hypot(dx, dz);
      let nearest: IAutoMovieMotionHumanObstacle.IBlock | null = null;
      for (const { enters, judged } of solids) {
        const entered: number | null = enters(from, dx, dz);
        if (entered === null) continue;
        const block: IAutoMovieMotionHumanObstacle.IBlock | null = judged(
          from,
          dx,
          dz,
        );
        if (block === null) continue;
        const distance: number = entered * length;
        if (nearest === null || distance < nearest.distance)
          nearest = {
            ...block,
            at: { x: from.x + dx * entered, y: 0, z: from.z + dz * entered },
            distance,
          };
      }
      return nearest;
    };
  }

  /*
   * Adds the corners of the regular polygon whose edges touch a ball's disc on
   * the floor plan, with enough sides that they stand within `ROUND` of it.
   */
  function disc(
    out: IAutoMovieVector3[],
    centre: IAutoMovieVector3,
    radius: number,
  ): void {
    const sides: number = Math.max(
      3,
      Math.ceil(Math.PI / Math.acos(radius / (radius + ROUND))),
    );
    const reach: number = radius / Math.cos(Math.PI / sides);
    for (let k: number = 0; k < sides; k++) {
      const angle: number = (2 * Math.PI * k) / sides;
      out.push({
        x: centre.x + reach * Math.cos(angle),
        y: 0,
        z: centre.z + reach * Math.sin(angle),
      });
    }
  }

  /*
   * The convex hull of points on the floor plan, its corners in order with none
   * on a straight run (Andrew's monotone chain); `y` is 0.
   */
  function hull(
    vertices: ReturnType<typeof AutoMovieEnginePlanarHull.prepareVertices<"x", "z">>,
    points: readonly IAutoMovieVector3[],
  ): IAutoMovieVector3[] {
    if (points.length < 3) return [];
    return vertices(points).map(
      (point: IAutoMovieVector3): IAutoMovieVector3 => ({
        x: point.x,
        y: 0,
        z: point.z,
      }),
    );
  }

  /*
   * Why a path that enters an obstacle is blocked by it, or null when it goes
   * through an opening that clears the body.
   */
  function prepareJudged(
    obstacle: IAutoMovieMotionHumanObstacle,
    need: IAutoMovieMotionHumanObstacle.INeed,
  ): ISolid["judged"] {
    const apertures: readonly IAutoMovieMotionObstacleAperture[] =
      obstacle.apertures ?? [];
    return (
      from: IAutoMovieVector3,
      dx: number,
      dz: number,
    ): IAutoMovieMotionHumanObstacle.IBlock | null => {
      const solid: IAutoMovieMotionHumanObstacle.IBlock = {
        subject: obstacle.subject,
        at: from,
        distance: 0,
        cause: "solid",
      };
      for (const aperture of apertures) {
        // Where the path crosses the opening's line, as a ratio of the path
        // and as a signed distance from the opening's middle along its width.
        const cross: number = dx * aperture.across.z - dz * aperture.across.x;
        if (Math.abs(cross) < 1e-12) continue;
        const ax: number = aperture.at.x - from.x;
        const az: number = aperture.at.z - from.z;
        const ratio: number =
          (ax * aperture.across.z - az * aperture.across.x) / cross;
        if (ratio < 0 || ratio > 1) continue;
        const offset: number = (ax * dz - az * dx) / cross;
        if (Math.abs(offset) > aperture.width / 2) continue;
        const room: number = 2 * (aperture.width / 2 - Math.abs(offset));
        if (room < need.breadth)
          return {
            ...solid,
            cause: "narrow",
            aperture: aperture.id,
            short: { has: room, needs: need.breadth },
          };
        if (aperture.height < need.height)
          return {
            ...solid,
            cause: "headroom",
            aperture: aperture.id,
            short: { has: aperture.height, needs: need.height },
          };
        return null;
      }
      return solid;
    };
  }

  /*
   * The share of a path at which it enters a convex footprint, or null when it
   * misses it.
   */
  function prepareEnters(
    footprint: readonly IAutoMovieVector3[],
  ): ISolid["enters"] {
    // The polygon's turning sense, so the inward side of an edge is known
    // whichever way its corners are listed.
    let area: number = 0;
    for (let i: number = 0; i < footprint.length; i++) {
      const p: IAutoMovieVector3 = footprint[i]!;
      const q: IAutoMovieVector3 = footprint[(i + 1) % footprint.length]!;
      area += p.x * q.z - q.x * p.z;
    }
    const sense: number = area >= 0 ? 1 : -1;
    const edges: readonly IEdge[] = footprint.map(
      (p: IAutoMovieVector3, i: number): IEdge => {
        const q: IAutoMovieVector3 = footprint[(i + 1) % footprint.length]!;
        return { p, ex: q.x - p.x, ez: q.z - p.z };
      },
    );
    return (
      from: IAutoMovieVector3,
      dx: number,
      dz: number,
    ): number | null => {
      let enter: number = 0;
      let leave: number = 1;
      for (const { p, ex, ez } of edges) {
        // Inside is where this reads positive.
        const start: number =
          sense * (ex * (from.z - p.z) - ez * (from.x - p.x));
        const rate: number = sense * (ex * dz - ez * dx);
        if (Math.abs(rate) < 1e-12) {
          if (start < 0) return null;
          continue;
        }
        const ratio: number = -start / rate;
        if (rate > 0) enter = Math.max(enter, ratio);
        else leave = Math.min(leave, ratio);
        if (enter > leave) return null;
      }
      return enter;
    };
  }
}

/*
 * An obstacle low enough to meet the body.
 */
interface ISolid {
  /*
   * The share of a path at which it enters the footprint, from its start and
   * its run; null when it misses it.
   */
  enters: (
    from: IAutoMovieVector3,
    dx: number,
    dz: number,
  ) => number | null;

  /*
   * Why a path that enters it is blocked; null when it clears the body.
   */
  judged: (
    from: IAutoMovieVector3,
    dx: number,
    dz: number,
  ) => IAutoMovieMotionHumanObstacle.IBlock | null;
}

/*
 * An edge of a footprint: its corner and its run to the next.
 */
interface IEdge {
  /*
   * The corner.
   */
  p: IAutoMovieVector3;

  /*
   * The run along x, metres.
   */
  ex: number;

  /*
   * The run along z, metres.
   */
  ez: number;
}

/*
 * The record of `IObjectBounds`'s site.
 */
type IObjectBounds = { min: IAutoMovieVector3; max: IAutoMovieVector3 };
