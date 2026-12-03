import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineMath,
  AutoMovieEnginePhysicalPlanarPolygon,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
  type AutoMovieEnginePhysicsContactTypes,
  type AutoMovieEnginePhysicsGjkTypes,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeBounds,
  IAutoMoviePhysicalShapeBox,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_FOOT_BEARING } from "../../posture/internal/HUMAN_FOOT_BEARING";
import { prepareHumanColliderPlacement } from "../../posture/internal/prepareHumanColliderPlacement";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { mountCastObstruction } from "./mountCastObstruction";
import type { prepareMountSeat } from "./prepareMountSeat";

/*
 * Prepare supported placements of a posed foot within a named stirrup. Carry
 * its actual foot and toe shapes about its anatomical ball; their relative
 * articulation stays as displayed. Keep the requested rotation and fixed
 * depth, and subtract each iron obstruction from the finite tread width with
 * `mountCastObstruction`'s continuous convex cast. Each surviving interval
 * supplies its midpoint, maximising the margin to its certified boundaries.
 * A supplied abscissa instead checks the exact placed foot once against the
 * finite metal. On both paths a heel below the plane, as a heels-down foot's,
 * clears when it is outside the plate: the interval search casts each cell
 * below the plane against the plate as one more obstruction. Both paths
 * require the actual plate and an actual foot or toe collider to share a
 * positive face patch within the existing `HUMAN_FOOT_BEARING` band.
 * Parameter input: The posed foot and the matched physical parts in tread axes.
 * Returns: The admitted ankle, anatomical ball, paired patch witness and
 * certified iron clearance range for each supported choice.
 */
export function prepareMountTread(
  input: prepareMountTread.IInput,
): readonly prepareMountTread.ICandidate[] {
  const { body, side, pose, plate, iron, rotation, depth } = input;
  const bounds: IAutoMoviePhysicalShapeBounds.IResult =
    AutoMovieEnginePhysics.preparePhysicalShapeBounds(plate.shape)(plate.pose);
  // Bound only transform and projection roundoff in the local material.
  const precision: number =
    64 *
    Number.EPSILON *
    Math.max(
      1,
      AutoMovieEngineVector3.length(bounds.min),
      AutoMovieEngineVector3.length(bounds.max),
    );
  const top: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.prepareCompose(
    plate.pose,
  )(plate.shape.transform);
  const across: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    top.rotation,
    ACROSS,
  );
  if (
    Math.abs(bounds.max.y) > precision ||
    AutoMovieEngineVector3.distance(
      AutoMovieEngineQuaternion.rotateVector(top.rotation, DOWN),
      DOWN,
    ) > precision ||
    Math.min(Math.abs(across.x), Math.abs(across.z)) > precision ||
    depth < bounds.min.z ||
    depth > bounds.max.z
  )
    return [];

  const socket: IAutoMovieHumanoidSurfaces.IFrame =
    body.surfaces.sockets[side === "left" ? "ballLeft" : "ballRight"];
  const bones: IAutoMovieResolvedBones = preparePoseBones(body, [
    socket.bone,
    side === "left" ? "leftToes" : "rightToes",
  ])(pose);
  const foot: IAutoMovieResolvedBone =
    bones[AutoMovieEngineBoneIndex[socket.bone]]!;
  const reference: IAutoMovieRigidTransform = {
    position: AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
      socket,
    )(foot),
    rotation: foot.worldRotation,
  };
  const x: number | undefined = input.x;
  if (x !== undefined && (x < bounds.min.x || x > bounds.max.x)) return [];
  const ball: IAutoMovieVector3 = {
    x: x ?? 0,
    y: x === undefined ? 0 : (input.y ?? 0),
    z: depth,
  };
  const proposed: IAutoMovieRigidTransform = { position: ball, rotation };
  const compose = AutoMovieEngineRigidTransform.prepareCompose(proposed);
  const relative = AutoMovieEngineRigidTransform.prepareRelative(reference);
  const actors: ICell[] = prepareHumanColliderPlacement(body)(bones).flatMap(
    (part: IAutoMovieMotionHumanColliders.IPlaced): ICell[] => {
      const pose: IAutoMovieRigidTransform = compose(relative(part.pose));
      const owner: IAutoMovieRigidTransform = relative(
        AutoMovieEngineRigidTransform.bone(
          bones[AutoMovieEngineBoneIndex[part.bone]]!,
        ),
      );
      return part.shapes.map(
        (shape: IAutoMoviePhysicalShape): ICell => ({
          bone: part.bone,
          pose,
          shape,
          owner,
          bounds: AutoMovieEnginePhysics.preparePhysicalShapeBounds(shape)(pose),
          solid: AutoMovieEnginePhysics.preparePhysicalShapeGjkSolid(shape)(
            pose,
          ),
          patch: AutoMovieEnginePhysics.preparePhysicalShapeContactManifold(
            shape,
            plate.shape,
            HUMAN_FOOT_BEARING,
          ),
        }),
      );
    },
  );
  if (actors.length === 0) return [];
  const offset: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    rotation,
    socket.point,
  );
  function placement(
    ball: IAutoMovieVector3,
    range: Span,
    shift: number,
  ): prepareMountTread.ICandidate[] {
    for (const actor of actors) {
      const witness: AutoMovieEnginePhysicsContactTypes.IPoint | undefined =
        onPlate(actor, plate, ball, shift, precision);
      if (witness === undefined) continue;

      const owner: IAutoMovieRigidTransform =
        AutoMovieEngineRigidTransform.prepareCompose(
          { position: ball, rotation },
        )(actor.owner);
      return [
        {
          ball,
          range,
          contact: socket.point,
          ankle: {
            position: AutoMovieEngineVector3.subtract(ball, offset),
            rotation,
          },
          anchor: {
            bone: actor.bone,
            point: AutoMovieEngineQuaternion.rotateVector(
              AutoMovieEngineQuaternion.inverse(owner.rotation),
              AutoMovieEngineVector3.subtract(witness.pointA, owner.position),
            ),
            material: witness.pointB,
          },
        },
      ];
    }
    return [];
  }
  if (x !== undefined)
    return clearsPlaced(actors, plate, iron, precision)
      ? placement(ball, [x, x], 0)
      : [];

  // A cell below the tread's plane, as a heels-down foot's heel behind it,
  // meets the plate itself only where it overlaps the plate; there the plate
  // is one more obstruction across the tread.
  const below: boolean = actors.some(
    (actor: ICell): boolean => actor.bounds.min.y < -precision,
  );
  let open: Span[] = [[bounds.min.x, bounds.max.x]];
  for (const hardware of below ? [plate, ...iron] : iron) {
    const host: AutoMovieEnginePhysicsGjkTypes.ISolid =
      AutoMovieEnginePhysics.preparePhysicalShapeGjkSolid(hardware.shape)(
        hardware.pose,
      );
    const limits: IAutoMoviePhysicalShapeBounds.IResult =
      AutoMovieEnginePhysics.preparePhysicalShapeBounds(hardware.shape)(
        hardware.pose,
      );
    for (const actor of actors) {
      if (
        (hardware === plate && actor.bounds.min.y >= -precision) ||
        actor.bounds.max.y <= limits.min.y ||
        actor.bounds.min.y >= limits.max.y ||
        actor.bounds.max.z <= limits.min.z ||
        actor.bounds.min.z >= limits.max.z
      )
        continue;
      const from: number = Math.max(
        bounds.min.x,
        limits.min.x - actor.bounds.max.x,
      );
      const to: number = Math.min(
        bounds.max.x,
        limits.max.x - actor.bounds.min.x,
      );
      if (
        from >= to ||
        !open.some((range: Span): boolean => range[0] < to && range[1] > from)
      )
        continue;
      const blocked: Span | undefined = mountCastObstruction(
        actor.solid,
        host,
        ACROSS,
        [from, to],
        precision,
      );
      if (blocked === undefined) continue;
      open = open.flatMap((range: Span): Span[] => {
        if (blocked[0] >= range[1] || blocked[1] <= range[0]) return [range];
        const rest: Span[] = [];
        if (blocked[0] > range[0]) rest.push([range[0], blocked[0]]);
        if (blocked[1] < range[1]) rest.push([blocked[1], range[1]]);
        return rest;
      });
      if (open.length === 0) return [];
    }
  }

  return open.flatMap((range: Span): prepareMountTread.ICandidate[] => {
    const x: number = AutoMovieEngineMath.midpoint(range[0], range[1]);
    return range[0] < x && x < range[1]
      ? placement({ x, y: 0, z: depth }, range, x)
      : [];
  });
}

/*
 * Material, source pose and the retained local placement.
 */
export namespace prepareMountTread {
  /*
   * The actual plate, already associated with its named contact.
   */
  export interface IPlate extends prepareMountSeat.ISolid {
    /*
     * The finite box in the named tread's axes.
     */
    shape: PlateShape;
  }

  /*
   * The footprint and hardware observed once during preparation.
   */
  export interface IInput {
    /*
     * The rider's canonical profile.
     */
    body: IAutoMovieMotionHumanBody;

    /*
     * The side that will bear.
     */
    side: AutoMovieHumanSide;

    /*
     * The displayed key supplying the foot and toes' relative geometry.
     */
    pose: IAutoMoviePose;

    /*
     * The physical plate in the named tread's local axes.
     */
    plate: IPlate;

    /*
     * All other iron pieces in those same axes, excluding the tread.
     */
    iron: readonly prepareMountSeat.ISolid[];

    /*
     * The exact desired ankle rotation in the named tread's axes.
     */
    rotation: IAutoMovieQuaternion;

    /*
     * The ball's authored fore/aft coordinate in the named tread, metres.
     */
    depth: number;

    /*
     * Test this exact lateral abscissa in the legal interval when given.
     */
    x?: number;

    /*
     * Actual local height of the verified ball, zero when omitted.
     */
    y?: number;
  }

  /*
   * One physically supported local ankle placement.
   */
  export interface ICandidate {
    /*
     * The anatomical ball on the finite tread, local metres.
     */
    ball: IAutoMovieVector3;

    /*
     * The ankle pose in the same material axes.
     */
    ankle: IAutoMovieRigidTransform;

    /*
     * The ball as carried by the ankle, bone-local metres.
     */
    contact: IAutoMovieVector3;

    /*
     * The corresponding actor and material points of the bearing patch.
     */
    anchor: IAnchor;

    /*
     * Clear lateral interval, or the singleton for a verified placed foot.
     */
    range: Span;
  }

  /*
   * One paired witness on the cell that bears the foot.
   */
  export interface IAnchor {
    /*
     * The foot or toe bone owning the actor witness.
     */
    bone: AutoMovieHumanoidBone;

    /*
     * The actor witness in its owner's bone-local axes, metres.
     */
    point: IAutoMovieVector3;

    /*
     * The other witness on the named tread's top, tread-local metres.
     */
    material: IAutoMovieVector3;
  }
}

/*
 * Translation across the named tread.
 */
const ACROSS: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };

/*
 * From the riding foot towards the plate.
 */
const DOWN: IAutoMovieVector3 = { x: 0, y: -1, z: 0 };

/*
 * Exact placed pairs, with native GJK separating the easy ones first.
 */
function clearsPlaced(
  actors: readonly ICell[],
  plate: prepareMountTread.IPlate,
  iron: readonly prepareMountSeat.ISolid[],
  precision: number,
): boolean {
  const gjk = AutoMovieEnginePhysics.preparePhysicalShapeGjk(precision);
  for (const obstacle of [plate, ...iron]) {
    const other: IAutoMoviePhysicalShapeBounds.IResult =
      AutoMovieEnginePhysics.preparePhysicalShapeBounds(obstacle.shape)(
        obstacle.pose,
      );
    const near: ICell[] = actors.filter(
      ({ bounds }: ICell): boolean =>
        bounds.max.x > other.min.x &&
        bounds.min.x < other.max.x &&
        bounds.max.y > other.min.y &&
        bounds.min.y < other.max.y &&
        bounds.max.z > other.min.z &&
        bounds.min.z < other.max.z,
    );
    if (near.length === 0) continue;
    const host: AutoMovieEnginePhysicsGjkTypes.ISolid =
      AutoMovieEnginePhysics.preparePhysicalShapeGjkSolid(obstacle.shape)(
        obstacle.pose,
      );
    for (const actor of near) {
      const gap: AutoMovieEnginePhysicsGjkTypes.IBound = gjk(actor.solid, host);
      if (gap.lower >= 0) continue;
      if (
        gap.upper < -precision ||
        AutoMovieEnginePhysics.preparePhysicalShapePairDistance(actor.shape, obstacle.shape)(actor.pose, obstacle.pose) < -precision
      )
        return false;
    }
  }
  return true;
}

/*
 * The paired witness nearest the ball in this cell's positive top patch.
 */
function onPlate(
  actor: ICell,
  plate: prepareMountTread.IPlate,
  ball: IAutoMovieVector3,
  shift: number,
  precision: number,
): AutoMovieEnginePhysicsContactTypes.IPoint | undefined {
  const pose: IAutoMovieRigidTransform = {
    ...actor.pose,
    position: { ...actor.pose.position, x: actor.pose.position.x + shift },
  };
  const patch: AutoMovieEnginePhysicalPlanarPolygon.IPoint[] = [];
  let selected: AutoMovieEnginePhysicsContactTypes.IPoint | undefined;
  let nearest: number = Infinity;
  for (const witness of actor.patch(pose, plate.pose, DOWN)) {
    const { pointA, pointB } = witness;
    if (
      Math.abs(pointB.y) > precision ||
      AutoMovieEngineVector3.distance(pointA, pointB) > HUMAN_FOOT_BEARING
    )
      continue;

    patch.push({ x: pointB.x, y: pointB.z });
    const delta: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      pointB,
      ball,
    );
    const squared: number = AutoMovieEngineVector3.dot(delta, delta);
    if (squared >= nearest) continue;
    nearest = squared;
    selected = witness;
  }
  return AutoMovieEnginePhysicalPlanarPolygon.area(
    AutoMovieEnginePhysicalPlanarPolygon.hull(patch),
  ) > 0
    ? selected
    : undefined;
}

/*
 * A lateral interval in tread-native metres.
 */
type Span = readonly [number, number];

/*
 * The physical box whose exposed upper face is the named tread.
 */
type PlateShape = IAutoMoviePhysicalShapeBox;

/*
 * A placed profile cell and its actual axis projections.
 */
interface ICell extends prepareMountSeat.ISolid {
  /*
   * The bone the actual cell follows.
   */
  bone: AutoMovieHumanoidBone;

  /*
   * Its bounds in the tread's own frame.
   */
  bounds: IAutoMoviePhysicalShapeBounds.IResult;

  owner: IAutoMovieRigidTransform;
  solid: AutoMovieEnginePhysicsGjkTypes.ISolid;
  patch: ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeContactManifold>;
}
