import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreKinematics,
  AutoMovieCoreMath,
  AutoMovieCorePhysics,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
  type AutoMovieCorePhysicsContactTypes,
  type AutoMovieCorePhysicsGjkTypes,
} from "@automovie/core";
import type {
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanColliders,
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeBounds,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareHumanColliderPlacement } from "../../collider-placement/prepareHumanColliderPlacement";
import { HUMAN_FOOT_BEARING } from "../../foot-support/HUMAN_FOOT_BEARING";
import { DOWN } from "../../reference-frames/DOWN";
import { LEFT } from "../../reference-frames/LEFT";
import type { IMountTreadCell } from "./IMountTreadCell";
import type { IPrepareMountTreadCandidate } from "./IPrepareMountTreadCandidate";
import type { IPrepareMountTreadInput } from "./IPrepareMountTreadInput";
import { MOUNT_FRAME_ROUNDOFF } from "./MOUNT_FRAME_ROUNDOFF";
import type { Span } from "./Span";
import { clearsMountTreadPlaced } from "./clearsMountTreadPlaced";
import { mountCastObstruction } from "./mountCastObstruction";
import { readMountFootTurn } from "./readMountFootTurn";
import { readMountTreadWitness } from "./readMountTreadWitness";

/**
 * Prepare supported placements of a posed foot within a named stirrup. Carry
 * its actual foot and toe shapes about its anatomical ball; their relative
 * articulation stays as displayed. Lay the foot's own axes on the tread's,
 * its long axis along the depth and its lateral axis across the width
 * (`readMountFootTurn`), whatever toe-out its pose gives its bone, so its
 * breadth spans the tread; then keep the requested rotation of those axes and
 * the fixed depth, and subtract each iron obstruction from the finite tread
 * width with `mountCastObstruction`'s continuous convex cast. Each surviving
 * interval supplies its midpoint, maximising the margin to its certified
 * boundaries. A supplied abscissa instead checks the exact placed foot once
 * against the finite metal. On both paths a heel below the plane, as a
 * heels-down foot's, clears when it is outside the plate: the interval search
 * casts each cell below the plane against the plate as one more obstruction.
 * Both paths require the actual plate and an actual foot or toe collider to
 * share a positive face patch within the existing `HUMAN_FOOT_BEARING` band.
 * Parameter input: The posed foot and the matched physical parts in tread axes.
 * Returns: The admitted ankle, anatomical ball, paired patch witness and
 * certified iron clearance range for each supported choice.
 */
export function prepareMountTread(
  input: IPrepareMountTreadInput,
): readonly IPrepareMountTreadCandidate[] {
  const { body, side, pose, plate, iron, rotation, depth } = input;
  const { bounds } = plate;
  // Bound only transform and projection roundoff in the local material.
  const precision: number =
    MOUNT_FRAME_ROUNDOFF *
    Math.max(
      1,
      AutoMovieCoreVector3.length(bounds.min),
      AutoMovieCoreVector3.length(bounds.max),
    );
  const top: IAutoMovieRigidTransform = AutoMovieCoreRigidTransform.prepareCompose(
    plate.pose,
  )(plate.shape.transform);
  const across: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
    top.rotation,
    LEFT,
  );
  if (
    Math.abs(bounds.max.y) > precision ||
    AutoMovieCoreVector3.distance(
      AutoMovieCoreQuaternion.rotateVector(top.rotation, DOWN),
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
    bones[AutoMovieCoreBoneIndex[socket.bone]]!;
  const placed: readonly IAutoMovieMotionHumanColliders.IPlaced[] =
    prepareHumanColliderPlacement(body)(bones);
  const ballAt: IAutoMovieVector3 =
    AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
      socket,
    )(foot);
  // The turn from the bone's axes to the foot's own.
  const turn: IAutoMovieQuaternion | undefined = readMountFootTurn(
    body.surfaces.sockets[side === "left" ? "heelLeft" : "heelRight"],
    socket,
  );
  // The foot's own frame at its ball, and the bone's turn in tread axes.
  const reference: IAutoMovieRigidTransform = {
    position: ballAt,
    rotation:
      turn === undefined
        ? foot.worldRotation
        : AutoMovieCoreQuaternion.multiply(
            foot.worldRotation,
            AutoMovieCoreQuaternion.inverse(turn),
          ),
  };
  const ankleRotation: IAutoMovieQuaternion =
    turn === undefined
      ? rotation
      : AutoMovieCoreQuaternion.multiply(rotation, turn);
  const x: number | undefined = input.x;
  if (x !== undefined && (x < bounds.min.x || x > bounds.max.x)) return [];
  const ball: IAutoMovieVector3 = {
    x: x ?? 0,
    y: x === undefined ? 0 : (input.y ?? 0),
    z: depth,
  };
  const proposed: IAutoMovieRigidTransform = { position: ball, rotation };
  const compose = AutoMovieCoreRigidTransform.prepareCompose(proposed);
  const relative = AutoMovieCoreRigidTransform.prepareRelative(reference);
  const actors: IMountTreadCell[] = placed.flatMap(
    (part: IAutoMovieMotionHumanColliders.IPlaced): IMountTreadCell[] => {
      const pose: IAutoMovieRigidTransform = compose(relative(part.pose));
      const owner: IAutoMovieRigidTransform = relative(
        AutoMovieCoreRigidTransform.bone(
          bones[AutoMovieCoreBoneIndex[part.bone]]!,
        ),
      );
      return part.shapes.map(
        (shape: IAutoMoviePhysicalShape): IMountTreadCell => ({
          bone: part.bone,
          pose,
          shape,
          owner,
          bounds: AutoMovieCorePhysics.preparePhysicalShapeBounds(shape)(pose),
          solid: AutoMovieCorePhysics.preparePhysicalShapeGjkSolid(shape)(pose),
          patch: AutoMovieCorePhysics.preparePhysicalShapeContactManifold(
            shape,
            plate.shape,
            HUMAN_FOOT_BEARING,
          ),
        }),
      );
    },
  );
  if (actors.length === 0) return [];
  const offset: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
    ankleRotation,
    socket.point,
  );
  function placement(
    ball: IAutoMovieVector3,
    range: Span,
    shift: number,
  ): IPrepareMountTreadCandidate[] {
    for (const actor of actors) {
      const witness: AutoMovieCorePhysicsContactTypes.IPoint | undefined =
        readMountTreadWitness(actor, plate, ball, shift, precision);
      if (witness === undefined) continue;

      const owner: IAutoMovieRigidTransform =
        AutoMovieCoreRigidTransform.prepareCompose(
          { position: ball, rotation },
        )(actor.owner);
      return [
        {
          ball,
          range,
          contact: socket.point,
          ankle: {
            position: AutoMovieCoreVector3.subtract(ball, offset),
            rotation: ankleRotation,
          },
          anchor: {
            bone: actor.bone,
            point: AutoMovieCoreQuaternion.rotateVector(
              AutoMovieCoreQuaternion.inverse(owner.rotation),
              AutoMovieCoreVector3.subtract(witness.pointA, owner.position),
            ),
            material: witness.pointB,
          },
        },
      ];
    }
    return [];
  }
  if (x !== undefined)
    return clearsMountTreadPlaced(actors, plate, iron, precision)
      ? placement(ball, [x, x], 0)
      : [];

  // A cell genuinely below the tread's plane, as a heels-down foot's heel
  // behind it, meets the plate itself only where it overlaps the plate; there
  // the plate is one more obstruction across the tread. A level sole whose
  // collider sits within sub-millimetre surface-fit noise (nanometres) of y=0
  // is resting on the plate, not penetrating it.
  const plateSlop: number = Math.max(precision, 1e-5);
  const below: boolean = actors.some(
    (actor: IMountTreadCell): boolean => actor.bounds.min.y < -plateSlop,
  );
  let open: Span[] = [[bounds.min.x, bounds.max.x]];
  for (const hardware of below ? [plate, ...iron] : iron) {
    let host: AutoMovieCorePhysicsGjkTypes.ISolid | undefined;
    const limits: IAutoMoviePhysicalShapeBounds.IResult =
      hardware === plate
        ? bounds
        : AutoMovieCorePhysics.preparePhysicalShapeBounds(hardware.shape)(
            hardware.pose,
          );
    for (const actor of actors) {
      if (
        (hardware === plate && actor.bounds.min.y >= -plateSlop) ||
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
      // Place the solid only if a cell's sweep reaches it in a still-open
      // interval. Every such cell uses the same hardware in tread axes.
      host ??= AutoMovieCorePhysics.preparePhysicalShapeGjkSolid(hardware.shape)(
        hardware.pose,
      );
      const blocked: Span | undefined = mountCastObstruction(
        actor.solid,
        host,
        LEFT,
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

  return open.flatMap((range: Span): IPrepareMountTreadCandidate[] => {
    const x: number = AutoMovieCoreMath.midpoint(range[0], range[1]);
    return range[0] < x && x < range[1]
      ? placement({ x, y: 0, z: depth }, range, x)
      : [];
  });
}
