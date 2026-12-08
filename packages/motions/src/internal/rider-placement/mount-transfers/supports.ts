import {
  AutoMovieEngineMath,
  AutoMovieEnginePlanarGeometry,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMoviePose,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFitBalanceCentre } from "../../body-fit/balance/prepareHumanFitBalanceCentre";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import type { IPrepareMountMaterialSeatContext } from "./IPrepareMountMaterialSeatContext";
import { PREPARE_COUPLED_MOUNT_PRECISION } from "./PREPARE_COUPLED_MOUNT_PRECISION";
import { bearingPoints } from "./bearingPoints";
import { prepareMountSeatBears } from "./prepareMountSeatBears";

/**
 * Verify the actual top contact and, for an edge support, the load footprint.
 */
export function supports(
  body: IAutoMovieMotionHumanBody,
  pose: IAutoMoviePose,
  material: IPrepareMountMaterialSeatContext,
  placed: readonly IAutoMovieMotionHumanColliders.IPlaced[],
  pelvisFrame: IAutoMovieRigidTransform,
  socket: IAutoMovieVector3,
  footholds: readonly IAutoMovieVector3[],
): boolean {
  const deck = {
    pose: AutoMovieEngineRigidTransform.prepareRelative(
      material.seat.frame,
    )(material.frame),
    shape: material.seat.deck,
  };
  const hips = placed.filter(
    (part) => part.bone === body.surfaces.sockets.seat.bone,
  );
  const relative = AutoMovieEngineRigidTransform.prepareRelative(pelvisFrame);
  const pelvis = hips.flatMap((part) => {
    const pose = relative(part.pose);
    return part.shapes.map((shape) => ({ pose, shape }));
  });
  if (prepareMountSeatBears({ deck, pelvis }, socket)) return true;

  const seat = bearingPoints(
    hips,
    material.seat.frame,
    material.frame,
    deck.shape,
    PREPARE_COUPLED_MOUNT_PRECISION,
  );
  if (seat.length === 0) return false;
  const centre = prepareHumanFitBalanceCentre(body)(
    preparePoseBones(body)(pose),
  );
  return AutoMovieEnginePlanarGeometry.pointInPolygon(
    { x: centre.x, y: centre.z },
    AutoMovieEngineMath.prepareConvexHull2D()([...seat, ...footholds]).map(
      (point) => ({
        x: point.x,
        y: point.z,
      }),
    ),
  );
}
