import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
} from "@automovie/geometry";
import type {
  IAutoMovieRigMass,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * State the mass of a child link in the frame of its parent.
 *
 * The centre moves with the frame and the tensor about it turns as `R I Rᵀ`.
 */
export function placeRigidMass(
  frame: IAutoMovieRigidTransform,
  { mass, centre, moments, products }: IAutoMovieRigMass,
): IAutoMovieRigMass {
  const { rotation } = frame;
  const placed: IAutoMovieVector3 = AutoMovieGeometryRigidTransform.preparePoint(frame)(centre);
  if (rotation.x === 0 && rotation.y === 0 && rotation.z === 0)
    return { mass, centre: placed, moments, products };
  const turn = (x: number, y: number, z: number): IAutoMovieVector3 =>
    AutoMovieGeometryQuaternion.rotateVector(rotation, { x, y, z });
  // The columns of `R I`, then the columns of `R (R I)ᵀ`.
  const a: IAutoMovieVector3 = turn(moments.x, products.z, products.y);
  const b: IAutoMovieVector3 = turn(products.z, moments.y, products.x);
  const c: IAutoMovieVector3 = turn(products.y, products.x, moments.z);
  const x: IAutoMovieVector3 = turn(a.x, b.x, c.x);
  const y: IAutoMovieVector3 = turn(a.y, b.y, c.y);
  const z: IAutoMovieVector3 = turn(a.z, b.z, c.z);
  return {
    mass,
    centre: placed,
    moments: { x: x.x, y: y.y, z: z.z },
    products: { x: y.z, y: z.x, z: x.y },
  };
}
