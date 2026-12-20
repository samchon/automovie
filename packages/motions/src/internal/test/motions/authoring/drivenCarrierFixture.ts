import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanProp,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/** A steel bar presents a separate handle to each shoulder. */
export function drivenCarrierFixture(body: IAutoMovieMotionHumanBody): IAutoMovieMotionHumanProp {
  const rotation: IAutoMovieRigidTransform["rotation"] =
    AutoMovieGeometryQuaternion.identity();
  const aperture: number = 0.036;
  const affordances: IAutoMovieAffordance[] = (["left", "right"] as const).map(
    (side: AutoMovieHumanSide): IAutoMovieAffordance => ({
      id: side,
      kind: "bar",
      aperture,
      symmetry: "round",
      extent: null,
      frame: {
        translation: {
          x: (side === "left" ? 1 : -1) * body.measure.shoulderHalfWidth,
          y: 0,
          z: 0,
        },
        // The opposite thumb directions share the same inward palm approach.
        rotation: side === "left" ? { x: 0, y: 1, z: 0, w: 0 } : rotation,
        scale: { x: 1, y: 1, z: 1 },
      },
    }),
  );
  return {
    subject: "carrier",
    frame: {
      position: {
        x: 0,
        y: (body.measure.waistHeight + body.measure.shoulderHeight) / 2,
        z: 0.36,
      },
      rotation,
    },
    body: { mass: 20, centerOfMass: null },
    affordances,
    points: {},
    shapes: [
      {
        id: "bar",
        kind: "capsule",
        material: "steel",
        radius: aperture / 2,
        halfLength: body.measure.shoulderHalfWidth + 0.12,
        transform: {
          position: { x: 0, y: 0, z: 0 },
          rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(
            90,
          ),
        },
      },
    ],
  };
}
