import type {
  IAutoMoviePlacedContact,
  IAutoMoviePlacedContactGripProps,
  IAutoMoviePlacedContactSupportProps,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { Vector3, type Matrix4, type Object3D } from "three";

import type { IAutoMovieRenderObservePlacedSceneNativeGrip } from "../../scene/assembly/IAutoMovieRenderObservePlacedSceneNativeGrip";
import type { IAutoMovieRenderObservePlacedSceneNativeSupport } from "../../scene/assembly/IAutoMovieRenderObservePlacedSceneNativeSupport";
import { PLACED_FRAME_TOLERANCE } from "./PLACED_FRAME_TOLERANCE";
import { readNativeRigidFrame } from "./readNativeRigidFrame";
import { readObservedPlacedMatrix } from "./readObservedPlacedMatrix";

/**
 * The canonical contact request of a native support or grip, with its sample
 * only when every referenced node has a displayed rigid placement.
 */
export function nativeContact(
  scene: Object3D,
  matrices: Map<Object3D, Matrix4 | undefined>,
  input:
    | IAutoMovieRenderObservePlacedSceneNativeSupport
    | IAutoMovieRenderObservePlacedSceneNativeGrip,
): IAutoMoviePlacedContact.IProps {
  if (input.kind === "scene-support") {
    const { sample, path, maxGap, maxSlip } = input;
    const request: IAutoMoviePlacedContactSupportProps = {
      kind: "support",
      path,
      maxGap,
      maxSlip,
    };
    if (sample === undefined) return request;
    const socket: Matrix4 | undefined = readObservedPlacedMatrix(
      scene,
      matrices,
      sample.socket,
    );
    const frame: IAutoMovieRigidTransform | undefined = readNativeRigidFrame(
      readObservedPlacedMatrix(scene, matrices, sample.support),
      PLACED_FRAME_TOLERANCE,
    );
    return socket === undefined || frame === undefined
      ? request
      : {
          ...request,
          sample: {
            point: new Vector3().setFromMatrixPosition(socket),
            frame,
            anchor: sample.anchor,
          },
        };
  }
  const { sample, path, maxDistance, maxAngle } = input;
  const request: IAutoMoviePlacedContactGripProps = {
    kind: "grip",
    path,
    maxDistance,
    maxAngle,
  };
  if (sample === undefined) return request;
  const hand: IAutoMovieRigidTransform | undefined = readNativeRigidFrame(
    readObservedPlacedMatrix(scene, matrices, sample.hand),
    PLACED_FRAME_TOLERANCE,
  );
  const prop: IAutoMovieRigidTransform | undefined = readNativeRigidFrame(
    readObservedPlacedMatrix(scene, matrices, sample.prop),
    PLACED_FRAME_TOLERANCE,
  );
  return hand === undefined || prop === undefined
    ? request
    : { ...request, sample: { hand, prop, expected: sample.expected } };
}
