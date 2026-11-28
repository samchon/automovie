import {
  AutoMovieEngineHumanoidSurfaceRays,
  AutoMovieEngineKinematics,
  AutoMovieEngineMath,
  AutoMovieEnginePhysics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanBody,
  IAutoMoviePhysicalSegment,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * A foot's outline on its sole: the corners of the outline of the foot's
 * colliders, and the toes' when the profile jointed them, seen from below at
 * rest and laid on the sole's plane, each riding its bone. A foot flat on the
 * floor stands on this outline; one turned about its heel or its ball lifts the
 * part of it away from the pivot. `HumanFoot` reads it for the base of support
 * and a placed foot's sole.
 *
 * At rest each collider gives its points: a hull its vertices, a box its
 * corners, a sphere or a capsule the points of its horizontal circles every
 * 22.5 degrees, all on the shape, so the outline never reaches past it. Each
 * bone's points are dropped to the height of the sole sockets and reduced to
 * the corners of their convex hull in the horizontal plane.
 *
 * The outline reads only the body's rig, colliders and sockets, constants of
 * the body record, so it is made once per body and side and the same read-only
 * frames are returned to every later caller.
 * Parameter body: The body.
 * Parameter side: The foot.
 * Returns: The outline's corners as frames on the foot's bones, shared.
 */
export function HumanFootOutline(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): readonly IAutoMovieHumanoidSurfaces.IFrame[] {
  let sides:
    | Partial<
        Record<AutoMovieHumanSide, readonly IAutoMovieHumanoidSurfaces.IFrame[]>
      >
    | undefined = OUTLINES.get(body);
  if (sides === undefined) {
    sides = {};
    OUTLINES.set(body, sides);
  }
  return (sides[side] ??= outline(body, side));
}

/*
 * Each body's outlines by side. A body record is immutable, so its identity
 * keys what its rig and colliders give.
 */
const OUTLINES: WeakMap<
  IAutoMovieMotionHumanBody,
  Partial<
    Record<AutoMovieHumanSide, readonly IAutoMovieHumanoidSurfaces.IFrame[]>
  >
> = new WeakMap();

function outline(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): IAutoMovieHumanoidSurfaces.IFrame[] {
  const tools: ReturnType<typeof AutoMovieEngineHumanoidSurfaceRays.tools> =
    AutoMovieEngineHumanoidSurfaceRays.tools(body.skeleton, body.profile);
  const Side: OfReadSide = side === "left" ? "Left" : "Right";
  const heel: IAutoMovieHumanoidSurfaces.IFrame =
    body.surfaces.sockets[`heel${Side}`];
  const floor: number =
    AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfacePoint(
      heel,
      tools.at(heel.bone),
    ).y;
  const out: IAutoMovieHumanoidSurfaces.IFrame[] = [];
  for (const bone of [`${side}Foot`, `${side}Toes`] as const) {
    const segment: IAutoMoviePhysicalSegment | undefined =
      body.profile.segments.find(
        (x: IAutoMoviePhysicalSegment): boolean => x.bone === bone,
      );
    if (segment === undefined) continue;
    const points: IAutoMovieVector3[] = segment.shapes.flatMap(
      (shape: IAutoMoviePhysicalShape): IAutoMovieVector3[] =>
        shapePoints(segment.neutral, shape).map(
          (p: IAutoMovieVector3): IAutoMovieVector3 => ({
            ...p,
            y: floor,
          }),
        ),
    );
    for (const corner of AutoMovieEngineMath.convexHull2D(points))
      out.push(
        tools.local(bone, corner, { x: 0, y: -1, z: 0 }, { x: 0, y: 0, z: 1 }),
      );
  }
  return out;
}

/*
 * The alternatives of `OfReadSide`'s site.
 */
type OfReadSide = "Left" | "Right";

/*
 * The horizontal directions a round collider's outline is read along, every
 * 22.5 degrees.
 */
const ROUND: readonly IAutoMovieVector3[] = Array.from(
  { length: 16 },
  (_: unknown, k: number): IAutoMovieVector3 => ({
    x: Math.cos((k * Math.PI) / 8),
    y: 0,
    z: Math.sin((k * Math.PI) / 8),
  }),
);

/*
 * Points on a collider placed by its segment's neutral pose, world metres: a
 * hull's vertices, a box's corners, and the horizontal circles of a sphere or a
 * capsule's two end spheres.
 */
function shapePoints(
  pose: IAutoMovieRigidTransform,
  shape: IAutoMoviePhysicalShape,
): readonly IAutoMovieVector3[] {
  const solid: ReturnType<typeof AutoMovieEnginePhysics.physicalShapeGjkSolid> =
    AutoMovieEnginePhysics.physicalShapeGjkSolid(pose, shape);
  if (shape.kind === "box" || shape.kind === "hull") return solid.points;

  const first: IAutoMovieVector3 = solid.points[0]!;
  return shape.kind === "sphere"
    ? round(first, solid.radius)
    : [...round(solid.points[1]!, solid.radius), ...round(first, solid.radius)];
}

function round(middle: IAutoMovieVector3, radius: number): IAutoMovieVector3[] {
  return ROUND.map(
    (axis: IAutoMovieVector3): IAutoMovieVector3 =>
      AutoMovieEngineVector3.add(
        middle,
        AutoMovieEngineVector3.scale(axis, radius),
      ),
  );
}
