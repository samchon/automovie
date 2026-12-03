import {
  AutoMovieEngineMath,
  AutoMovieEnginePhysics,
  AutoMovieEnginePlanarGeometry,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
  type AutoMovieEnginePhysicsGjkTypes,
} from "@automovie/engine";
import type {
  IAutoMoviePhysicalShape,
  IAutoMoviePlanarPoint,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { PrepareMountSeatData } from "./PrepareMountSeatData";
import { mountCastObstruction } from "./mountCastObstruction";

/*
 * A centred astride position supported on the actual seat deck. The pelvis
 * rests on its lowest feature and slides only along the deck's sagittal line.
 * A translated solid sweeps exactly its two-placement convex hull
 * (`AutoMovieEnginePhysics.physicalShapeGjkCast`, the cast hull of Bullet and Tesseract). Use its
 * whole-span separation and the disjoint projections of convex solids
 * (Gottschalk, Lin and Manocha 1996, §5) to bound each obstruction.
 * Tighten each obstruction by the exact prefix and suffix casts so an
 * angled ramp does not remove a clear interval. The centre of the widest such
 * interval gives a neutral bearing region (Elmeua González and Šarabon 2022,
 * Fig. 1C, https://doi.org/10.7717/peerj.14438).
 * Parameter input: The deck, the positioned pelvis at its socket and the solids
 * around it, all in the deck's material axes.
 * Returns: A clear region and its plane-bearing point, when found.
 */
export function prepareMountSeat(
  input: prepareMountSeat.IInput,
): prepareMountSeat.ISeat | undefined {
  const { deck, pelvis, obstacles } = input;
  const support = AutoMovieEnginePhysics.preparePhysicalShapeBounds(deck.shape)(
    deck.pose,
  );
  if (pelvis.length === 0 || support.min.x > 0 || support.max.x < 0)
    return undefined;
  const bodies = pelvis.map((part: prepareMountSeat.ISolid) => ({
    part,
    bounds: AutoMovieEnginePhysics.preparePhysicalShapeBounds(part.shape)(
      part.pose,
    ),
  }));
  const rise: number =
    support.max.y - Math.min(...bodies.map(({ bounds }) => bounds.min.y));
  const tolerance: number = seatPrecision(support, rise);
  let clear: Span[] = [[support.min.z, support.max.z]];
  const surrounding = obstacles.map((part: prepareMountSeat.ISolid) => ({
    bounds: AutoMovieEnginePhysics.preparePhysicalShapeBounds(part.shape)(
      part.pose,
    ),
    faces: boxFaces(part),
    solid: AutoMovieEnginePhysics.preparePhysicalShapeGjkSolid(part.shape)(
      part.pose,
    ),
  }));
  for (const { part: body, bounds } of bodies) {
    const raised: IAutoMovieRigidTransform = {
      ...body.pose,
      position: AutoMovieEngineVector3.add(body.pose.position, {
        x: 0,
        y: rise,
        z: 0,
      }),
    };
    const solid: AutoMovieEnginePhysicsGjkTypes.ISolid =
      AutoMovieEnginePhysics.preparePhysicalShapeGjkSolid(body.shape)(raised);
    for (const { solid: obstacle, bounds: limits, faces } of surrounding) {
      if (
        limits.max.x <= bounds.min.x ||
        limits.min.x >= bounds.max.x ||
        limits.max.y <= bounds.min.y + rise ||
        limits.min.y >= bounds.max.y + rise
      )
        continue;
      const from: number = Math.max(support.min.z, limits.min.z - bounds.max.z);
      const to: number = Math.min(support.max.z, limits.max.z - bounds.min.z);
      if (to <= from) continue;
      const blocked: Span | undefined = mountCastObstruction(
        solid,
        obstacle,
        PrepareMountSeatData.FORWARD,
        [from, to],
        tolerance,
        faces,
      );
      if (blocked === undefined) continue;
      clear = clear.flatMap((range: Span): Span[] =>
        without(range, ...blocked),
      );
      if (clear.length === 0) return undefined;
    }
  }

  // A projected deck can overstate support for a curved top. Verify the
  // actual common lower-pelvis and deck-top feature at the chosen point.
  clear.sort((a: Span, b: Span): number => b[1] - b[0] - (a[1] - a[0]));
  const bears = prepareBearsPatch(deck, pelvis, support.max.y, tolerance);
  for (const range of clear) {
    const z: number = AutoMovieEngineMath.midpoint(range[0], range[1]);
    const shift: IAutoMovieVector3 = { x: 0, y: rise, z };
    if (bears(shift)) return { point: shift, range };
  }
  return undefined;
}

/*
 * Inputs and the prepared seat-domain result.
 */
export namespace prepareMountSeat {
  /*
   * Check the deck bearing at one already selected pelvis socket. The
   * opposing features must coincide at the actual deck top and their planar
   * contact patch must contain the socket's projection.
   * Parameter input: The deck and the pelvis solids relative to the zero socket.
   * Parameter point: The selected socket in the deck's material axes, metres.
   * Returns: Whether the common contact patch supports that socket.
   */
  export function bears(
    input: Pick<IInput, "deck" | "pelvis">,
    point: IAutoMovieVector3,
  ): boolean {
    const { deck, pelvis } = input;
    const support: ReturnType<
      ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeBounds>
    > = AutoMovieEnginePhysics.preparePhysicalShapeBounds(deck.shape)(
      deck.pose,
    );
    return prepareBearsPatch(
      deck,
      pelvis,
      support.max.y,
      seatPrecision(support, point.y),
    )(point);
  }

  /*
   * An actual convex collider placed in the seat's material axes.
   */
  export interface ISolid {
    /*
     * The collider's parent frame in the seat's axes.
     */
    pose: IAutoMovieRigidTransform;

    /*
     * The independent shape in its parent's frame.
     */
    shape: IAutoMoviePhysicalShape;
  }

  /*
   * One fixed loading orientation over the material's sagittal line.
   */
  export interface IInput {
    /*
     * The finite seat deck whose exposed upper face bears the pelvis.
     */
    deck: ISolid;

    /*
     * The pelvis colliders at its zero socket in the loading orientation.
     */
    pelvis: readonly ISolid[];

    /*
     * The surrounding material, excluding the deck.
     */
    obstacles: readonly ISolid[];
  }

  /*
   * A neutral bearing and the connected interval certified around it.
   */
  export interface ISeat {
    /*
     * The anatomically posed socket in the seat's local frame, metres.
     */
    point: IAutoMovieVector3;

    /*
     * The sagittal nonpenetration interval at the same height, metres.
     */
    range: Span;
  }
}

/*
 * The roundoff shared by sagittal admission and a single support witness.
 */
function seatPrecision(
  support: ReturnType<ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeBounds>>,
  rise: number,
): number {
  return (
    PrepareMountSeatData.FRAME_ROUNDOFF *
    Math.max(
      1,
      Math.abs(support.min.z),
      Math.abs(support.max.z),
      Math.abs(support.max.y),
      Math.abs(rise),
    )
  );
}

/*
 * The real contact patch and its supported socket projection at one pose.
 */
function prepareBearsPatch(
  deck: prepareMountSeat.ISolid,
  pelvis: readonly prepareMountSeat.ISolid[],
  height: number,
  tolerance: number,
): (point: IAutoMovieVector3) => boolean {
  const patches = pelvis.map((body: prepareMountSeat.ISolid) => ({
    pose: body.pose,
    manifold: AutoMovieEnginePhysics.preparePhysicalShapeContactManifold(
      body.shape,
      deck.shape,
      tolerance,
    ),
  }));
  const hull = AutoMovieEngineMath.prepareConvexHull2D();
  return (point: IAutoMovieVector3): boolean => {
    const patch: IAutoMovieVector3[] = [];
    for (const { pose, manifold } of patches)
      for (const witness of manifold(
        { ...pose, position: AutoMovieEngineVector3.add(pose.position, point) },
        deck.pose,
        PrepareMountSeatData.DOWN,
      ))
        if (
          Math.abs(witness.pointA.y - height) <= tolerance &&
          AutoMovieEngineVector3.distance(witness.pointA, witness.pointB) <= tolerance
        )
          patch.push(witness.pointA);
    const polygon: IAutoMoviePlanarPoint[] = hull(patch).map(
      (p: IAutoMovieVector3): IAutoMoviePlanarPoint => ({ x: p.x, y: p.z }),
    );
    return (
      polygon.length >= 3 &&
      AutoMovieEnginePlanarGeometry.pointInPolygon({ x: point.x, y: point.z }, polygon)
    );
  };
}

/*
 * A box's oriented feature axes, in the seat's material axes.
 */
function boxFaces(
  part: prepareMountSeat.ISolid,
): readonly IAutoMovieVector3[] | undefined {
  if (part.shape.kind !== "box") return undefined;
  const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    part.pose.rotation,
    part.shape.transform.rotation,
  );
  return PrepareMountSeatData.BOX_AXES.map(
    (axis: IAutoMovieVector3): IAutoMovieVector3 =>
      AutoMovieEngineQuaternion.rotateVector(turn, axis),
  );
}

/*
 * Remove the interior of the remaining obstructed interval.
 */
function without(range: Span, from: number, to: number): Span[] {
  if (from >= range[1] || to <= range[0]) return [range];
  const kept: Span[] = [];
  if (from > range[0]) kept.push([range[0], from]);
  if (to < range[1]) kept.push([to, range[1]]);
  return kept;
}

/*
 * A range along the deck's forward axis, metres.
 */
type Span = readonly [number, number];
