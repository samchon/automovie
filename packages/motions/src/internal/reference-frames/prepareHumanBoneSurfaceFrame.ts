import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreSweepRotation,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieHumanoidSurfaces,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Place an authored local surface at the posed bone and keep the outward normal. */
export function prepareHumanBoneSurfaceFrame(
  surface: IAutoMovieHumanoidSurfaces.IFrame,
): (
  bone: Pick<IAutoMovieResolvedBone, "worldRotation" | "worldPosition">,
) => IAutoMovieRigidTransform {
  const forward: IAutoMovieVector3 = surface.forward ?? { x: 1, y: 0, z: 0 };
  return (
    bone: Pick<IAutoMovieResolvedBone, "worldRotation" | "worldPosition">,
  ): IAutoMovieRigidTransform => {
    const turn: IAutoMovieQuaternion = bone.worldRotation;
    const position: IAutoMovieVector3 = AutoMovieCoreVector3.add(
      bone.worldPosition,
      AutoMovieCoreQuaternion.rotateVector(turn, surface.point),
    );
    const y: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(
      AutoMovieCoreQuaternion.rotateVector(turn, surface.normal),
    );
    function across(axis: IAutoMovieVector3): IAutoMovieVector3 {
      const world: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
        turn,
        axis,
      );
      return AutoMovieCoreVector3.subtract(
        world,
        AutoMovieCoreVector3.scale(y, AutoMovieCoreVector3.dot(world, y)),
      );
    }
    const first: IAutoMovieVector3 = across(forward);
    const x: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(
      AutoMovieCoreVector3.length(first) < 1e-6
        ? across({ x: 0, y: 0, z: 1 })
        : first,
    );
    const z: IAutoMovieVector3 = AutoMovieCoreVector3.cross(x, y);
    const columns: number[] = [x.x, x.y, x.z, y.x, y.y, y.z, z.x, z.y, z.z];
    const out: number[] = [0, 0, 0, 1];
    AutoMovieCoreSweepRotation.fromBasis(columns, 0, 3, 6, out, 0);
    return {
      position,
      rotation: { x: out[0]!, y: out[1]!, z: out[2]!, w: out[3]! },
    };
  };
}
