import {
  AutoMovieEngineMath,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
  type AutoMovieEnginePhysicsGjkTypes,
} from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  PREPARE_MOUNT_SEAT_DATA_FORWARD,
  PREPARE_MOUNT_SEAT_DATA_BOX_AXES,
} from "./PrepareMountSeatData";
import { mountCastObstruction } from "./mountCastObstruction";
import type { IPrepareMountSeatInput } from "./IPrepareMountSeatInput";
import type { IPrepareMountSeatSeat } from "./IPrepareMountSeatSeat";
import type { IPrepareMountSeatSolid } from "./IPrepareMountSeatSolid";
import { seatPrecision } from "./seatPrecision";
import type { Span } from "./Span";
import { prepareBearsPatch } from "./prepareBearsPatch";

/**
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
  input: IPrepareMountSeatInput,
): IPrepareMountSeatSeat | undefined {
  const { deck, pelvis, obstacles } = input;
  const support = AutoMovieEnginePhysics.preparePhysicalShapeBounds(deck.shape)(
    deck.pose,
  );
  if (pelvis.length === 0 || support.min.x > 0 || support.max.x < 0)
    return undefined;
  const bodies = pelvis.map((part: IPrepareMountSeatSolid) => ({
    part,
    bounds: AutoMovieEnginePhysics.preparePhysicalShapeBounds(part.shape)(
      part.pose,
    ),
  }));
  const rise: number =
    support.max.y - Math.min(...bodies.map(({ bounds }) => bounds.min.y));
  const tolerance: number = seatPrecision(support, rise);
  let clear: Span[] = [[support.min.z, support.max.z]];
  const surrounding = obstacles.map((part: IPrepareMountSeatSolid) => ({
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
        PREPARE_MOUNT_SEAT_DATA_FORWARD,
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

/**
 * A box's oriented feature axes, in the seat's material axes.
 */
function boxFaces(
  part: IPrepareMountSeatSolid,
): readonly IAutoMovieVector3[] | undefined {
  if (part.shape.kind !== "box") return undefined;
  const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    part.pose.rotation,
    part.shape.transform.rotation,
  );
  return PREPARE_MOUNT_SEAT_DATA_BOX_AXES.map(
    (axis: IAutoMovieVector3): IAutoMovieVector3 =>
      AutoMovieEngineQuaternion.rotateVector(turn, axis),
  );
}

/**
 * Remove the interior of the remaining obstructed interval.
 */
function without(range: Span, from: number, to: number): Span[] {
  if (from >= range[1] || to <= range[0]) return [range];
  const kept: Span[] = [];
  if (from > range[0]) kept.push([range[0], from]);
  if (to < range[1]) kept.push([to, range[1]]);
  return kept;
}

export { prepareMountSeatBears } from "./prepareMountSeatBears";

export type { IPrepareMountSeatSolid } from "./IPrepareMountSeatSolid";

export type { IPrepareMountSeatInput } from "./IPrepareMountSeatInput";

export type { IPrepareMountSeatSeat } from "./IPrepareMountSeatSeat";
