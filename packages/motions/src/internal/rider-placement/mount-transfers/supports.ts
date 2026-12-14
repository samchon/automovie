import {
  AutoMovieEngineMath,
  AutoMovieEnginePlanarGeometry,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanJacobian,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePhysicalShape,
  IAutoMoviePlanarPoint,
  IAutoMoviePose,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFitBalanceCentre } from "../../body-fit/balance/prepareHumanFitBalanceCentre";
import { prepareHumanBodyFitFit } from "../../body-fit/prepareHumanBodyFitFit";
import { HUMAN_FIT_VARIABLES_BODY } from "../../body-fit/variables/HUMAN_FIT_VARIABLES_BODY";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../body-kinematics/prepareResolveHumanPosture";
import { prepareArms } from "../../body-kinematics/seated-hands/prepareArms";
import type { IPrepareMountMaterialSeatContext } from "./IPrepareMountMaterialSeatContext";
import type { IPrepareMountSeatSolid } from "./IPrepareMountSeatSolid";
import { PREPARE_COUPLED_MOUNT_PRECISION } from "./PREPARE_COUPLED_MOUNT_PRECISION";
import { bearingPoints } from "./bearingPoints";
import { prepareMountSeatBears } from "./prepareMountSeatBears";

/**
 * Return a posture supported by the saddle and both irons.
 *
 * On a saddle edge the torso can bring the load over the bearing
 * polygon without disturbing the solved pelvis, knees or ankles.
 */
export function supports(
  body: IAutoMovieMotionHumanBody,
  pose: IAutoMoviePose,
  posture: IAutoMovieMotionHumanPosture,
  material: IPrepareMountMaterialSeatContext,
  placed: readonly IAutoMovieMotionHumanColliders.IPlaced[],
  pelvisFrame: IAutoMovieRigidTransform,
  socket: IAutoMovieVector3,
  footholds: readonly IAutoMovieVector3[],
): IAutoMovieMotionHumanPosture | undefined {
  const deck: Parameters<typeof prepareMountSeatBears>[0]["deck"] = {
    pose: AutoMovieEngineRigidTransform.prepareRelative(
      material.seat.frame,
    )(material.frame),
    shape: material.seat.deck,
  };
  const hips: IAutoMovieMotionHumanColliders.IPlaced[] = placed.filter(
    (part: IAutoMovieMotionHumanColliders.IPlaced): boolean => part.bone === body.surfaces.sockets.seat.bone,
  );
  const relative: ReturnType<typeof AutoMovieEngineRigidTransform.prepareRelative> =
    AutoMovieEngineRigidTransform.prepareRelative(pelvisFrame);
  const pelvis: IPrepareMountSeatSolid[] = hips.flatMap(
    (part: IAutoMovieMotionHumanColliders.IPlaced): IPrepareMountSeatSolid[] => {
      const pose: IAutoMovieRigidTransform = relative(part.pose);
      return part.shapes.map(
        (shape: IAutoMoviePhysicalShape): IPrepareMountSeatSolid => ({
          pose,
          shape,
        }),
      );
    },
  );
  if (prepareMountSeatBears({ deck, pelvis }, socket)) return posture;

  const seat: IAutoMovieVector3[] = bearingPoints(
    hips,
    material.seat.frame,
    material.frame,
    deck.shape,
    PREPARE_COUPLED_MOUNT_PRECISION,
  );
  if (seat.length === 0) return undefined;
  const hull: readonly IAutoMovieVector3[] =
    AutoMovieEngineMath.prepareConvexHull2D()([...seat, ...footholds]);
  if (hull.length < 3) return undefined;
  const outline: IAutoMoviePlanarPoint[] = hull.map(
    (p: IAutoMovieVector3): IAutoMoviePlanarPoint => ({ x: p.x, y: p.z }),
  );
  const centre: ReturnType<typeof prepareHumanFitBalanceCentre> =
    prepareHumanFitBalanceCentre(body);
  const read: ReturnType<typeof preparePoseBones> = preparePoseBones(body);
  function inside(mass: IAutoMovieVector3): boolean {
    return AutoMovieEnginePlanarGeometry.pointInPolygon(
      { x: mass.x, y: mass.z },
      outline,
    );
  }
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const rest: ReturnType<typeof prepareArms> = prepareArms(body);
  function loaded(at: IAutoMovieMotionHumanPosture): IAutoMovieVector3 {
    return centre(read(resolve(rest(at, 1)).pose));
  }
  const initial: IAutoMovieVector3 = centre(read(pose));
  const resting: IAutoMovieVector3 = loaded(posture);
  if (inside(initial) && inside(resting)) return posture;

  // Drake a09e1934, ComInPolyhedronConstraint: project the mass centre
  // onto the support plane. Aim for a convex combination of the actual
  // witnesses and verify the displayed pose against the original hull.
  const sum: IAutoMovieVector3 = hull.reduce(
    (a: IAutoMovieVector3, b: IAutoMovieVector3): IAutoMovieVector3 =>
      AutoMovieEngineVector3.add(a, b),
  );
  const fit: IAutoMovieMotionHumanBodyFitTypes.IResult = prepareHumanBodyFitFit({
    body,
    self: false,
    variables: HUMAN_FIT_VARIABLES_BODY.filter(
      (v: IAutoMovieMotionHumanJacobian.IVariable): boolean =>
        v.kind === "angle" && v.axis === 0 && (v.bone === "spine" || v.bone === "chest"),
    ),
  })({
    posture,
    centre: {
      // The legs and pelvis stay fixed while the hands come to rest.
      // Account for the resulting mass displacement before the fit.
      point: AutoMovieEngineVector3.subtract(
        AutoMovieEngineVector3.scale(sum, 1 / hull.length),
        AutoMovieEngineVector3.subtract(resting, initial),
      ),
      axes: [{ type: "axis", axis: "x" }, { type: "axis", axis: "z" }],
    },
  });
  return fit.feasible &&
    inside(centre(read(resolve(fit.posture).pose))) &&
    inside(loaded(fit.posture))
    ? fit.posture
    : undefined;
}
