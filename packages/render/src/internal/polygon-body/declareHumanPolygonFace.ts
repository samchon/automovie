import type * as THREE from "three";

import type { AutoMovieRenderCollisionSource } from "../../scene/AutoMovieRenderCollisionSource";
import { bindCollisionJointedBody } from "../collision-inspection/bindCollisionJointedBody";

/** Declare the fitted shell and eye joins of the face being mounted. */
export function declareHumanPolygonFace(
  root: THREE.Object3D,
  head: THREE.Mesh,
  face: THREE.Group,
  body: AutoMovieRenderCollisionSource.IJointedBody | undefined,
): void {
  // The cartoon generator fits the eyes and nose into the head front and
  // layers each pupil into the corresponding eye.
  const nose: THREE.Object3D = face.getObjectByName("human.cartoon.nose")!;
  const leftEye: THREE.Object3D =
    face.getObjectByName("human.cartoon.eye.left")!;
  const rightEye: THREE.Object3D =
    face.getObjectByName("human.cartoon.eye.right")!;
  const leftPupil: THREE.Object3D =
    face.getObjectByName("human.cartoon.pupil.left")!;
  const rightPupil: THREE.Object3D =
    face.getObjectByName("human.cartoon.pupil.right")!;
  bindCollisionJointedBody(root, {
    parts: [
      ...(body?.parts ?? [head]),
      nose,
      leftEye,
      rightEye,
      leftPupil,
      rightPupil,
    ],
    exclusions: [
      ...(body?.exclusions ?? []),
      [head, nose],
      [head, leftEye],
      [head, rightEye],
      [leftEye, leftPupil],
      [rightEye, rightPupil],
    ],
    give: body?.give ?? 0,
  });
}
