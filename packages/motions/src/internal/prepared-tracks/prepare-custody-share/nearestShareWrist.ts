import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/** The closest wrist on a cylindrical grip's orbit, keeping its material point. */
export function nearestShareWrist(
  wrist: IAutoMovieRigidTransform,
  contact: IAutoMovieVector3,
  axis: IAutoMovieVector3,
  shoulder: IAutoMovieVector3,
): IAutoMovieRigidTransform {
  const site: IAutoMovieVector3 = AutoMovieCoreVector3.add(
    wrist.position,
    AutoMovieCoreQuaternion.rotateVector(wrist.rotation, contact),
  );
  function radial(point: IAutoMovieVector3): IAutoMovieVector3 {
    const delta: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(point, site);
    return AutoMovieCoreVector3.addScaled(
      delta,
      axis,
      -AutoMovieCoreVector3.dot(delta, axis),
    );
  }
  const from: IAutoMovieVector3 = radial(wrist.position);
  const to: IAutoMovieVector3 = radial(shoulder);
  const sine: number = AutoMovieCoreVector3.dot(
    axis,
    AutoMovieCoreVector3.cross(from, to),
  );
  const cosine: number = AutoMovieCoreVector3.dot(from, to);
  if (sine === 0 && cosine >= 0) return wrist;
  const turn: IAutoMovieQuaternion = AutoMovieCoreQuaternion.prepareAxisAngle(axis)(
    Math.atan2(sine, cosine) * 180 / Math.PI,
  );
  const rotation: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(
    turn,
    wrist.rotation,
  );
  return {
    position: AutoMovieCoreVector3.subtract(
      site,
      AutoMovieCoreQuaternion.rotateVector(rotation, contact),
    ),
    rotation,
  };
}
