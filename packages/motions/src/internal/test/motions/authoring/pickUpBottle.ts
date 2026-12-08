import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineTransform,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanProp,
  IAutoMoviePhysicalShapeCapsule,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Place a single vertical bottle at 85 percent of the standing arm's reach. */
export function pickUpBottle(
  body: IAutoMovieMotionHumanBody,
  shoulder: IAutoMovieVector3,
  radius: number,
  subject: string,
  handle: string,
): IPickUpBottle {
  const reach: number = 0.85 * (body.measure.upperArm + body.measure.forearm);
  const height: number =
    body.measure.shoulderHeight - body.measure.upperArm - 0.15;
  const drop: number = shoulder.y - height - 0.095;
  const frame: IAutoMovieRigidTransform = {
    position: {
      x: shoulder.x,
      y: height,
      z: shoulder.z + Math.sqrt(reach * reach - drop * drop) + radius,
    },
    rotation: AutoMovieEngineQuaternion.identity(),
  };
  const center: IAutoMovieVector3 = { x: 0, y: 0.095, z: 0 };
  // The handle's frame makes its wrapping axis vertical on the bottle.
  const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(90),
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(-90),
  );
  const collider: IAutoMoviePhysicalShapeCapsule = {
    id: "glass",
    material: "glass",
    kind: "capsule",
    transform: {
      position: center,
      rotation: AutoMovieEngineQuaternion.identity(),
    },
    radius,
    halfLength: 0.06,
  };
  return {
    collider,
    bottle: {
      subject,
      frame,
      points: {},
      shapes: [collider],
      affordances: [
        {
          id: handle,
          kind: "handle",
          frame: AutoMovieEngineTransform.of(center, turn),
          extent: null,
          grip: "power",
          aperture: 2 * radius,
        },
      ],
    },
  };
}

/** The prop and its wrapping surface for an independent clearance read. */
interface IPickUpBottle {
  bottle: IAutoMovieMotionHumanProp;
  collider: IAutoMoviePhysicalShapeCapsule;
}
