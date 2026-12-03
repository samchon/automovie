import type { IAutoMovieVector3 } from "@automovie/interface";
import {
  AutoMovieRenderSceneMotion,
  type IAutoMovieRenderModelObject,
} from "@automovie/render";
import { TestValidator } from "@nestia/e2e";
import {
  BoxGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Scene,
} from "three";

/**
 * A signed exchange's actor and shot are checked for the channels and points
 * the performance needs before it is offered as legible.
 *
 * Scenarios:
 *
 * 1. A face mesh with a brow morph carries `browInnerUp` by case-insensitive name
 *    and reports the missing eye-squint channel, in the order asked.
 * 2. The same model with an expression sink also carries an ARKit name it has no
 *    morph for.
 * 3. A camera frames a hand point in front of it and not one behind it or outside
 *    its field.
 * 4. A hand pad on its own palm's surface is visible, the same pad behind the
 *    signer's other forearm is hidden, and a hidden forearm hides nothing.
 */
export function test_render_scene_expression_readiness(): void {
  const geometry: BoxGeometry = new BoxGeometry(0.2, 0.2, 0.2);
  geometry.morphAttributes.position = [geometry.attributes.position!.clone()];
  const face: Mesh = new Mesh(geometry, new MeshBasicMaterial());
  face.updateMorphTargets();
  face.morphTargetDictionary = { BrowInnerUp: 0 };
  const object: Group = new Group();
  object.add(face);
  const model: IAutoMovieRenderModelObject = {
    object,
    bones: new Map(),
    parts: new Map(),
  };
  TestValidator.equals(
    "a morph-only face reports its missing marker",
    AutoMovieRenderSceneMotion.expressionChannels(model, [
      "browInnerUp",
      "eyeSquintLeft",
    ]),
    { carried: ["browInnerUp"], missing: ["eyeSquintLeft"] },
  );
  const sunk: IAutoMovieRenderModelObject = {
    ...model,
    expressionTargets: [{ setExpressionValue: (): void => undefined }],
  };
  TestValidator.equals(
    "an expression sink receives ARKit names",
    AutoMovieRenderSceneMotion.expressionChannels(sunk, [
      "eyeSquintLeft",
      "signerOnlyMarker",
    ]),
    { carried: ["eyeSquintLeft"], missing: ["signerOnlyMarker"] },
  );

  const camera: PerspectiveCamera = new PerspectiveCamera(40, 16 / 9, 0.1, 10);
  camera.position.set(0, 1.5, 3);
  camera.lookAt(0, 1.5, 0);
  camera.updateMatrixWorld(true);
  const points: IAutoMovieVector3[] = [
    { x: 0, y: 1.5, z: 0 },
    { x: 0, y: 1.5, z: 5 },
    { x: 4, y: 1.5, z: 0 },
  ];
  TestValidator.equals(
    "only the hand in front of the lens is framed",
    AutoMovieRenderSceneMotion.framed(camera, points),
    [true, false, false],
  );

  // A palm faces the camera; the other forearm crosses in front of its lower
  // half. Each pad lies on the palm's front face, 0.05 m toward the lens.
  const stage: Scene = new Scene();
  const palm: Mesh = new Mesh(
    new BoxGeometry(0.1, 0.2, 0.1),
    new MeshBasicMaterial(),
  );
  palm.position.set(0, 1.5, 0);
  const forearm: Mesh = new Mesh(
    new BoxGeometry(0.3, 0.06, 0.06),
    new MeshBasicMaterial(),
  );
  forearm.position.set(0, 1.45, 0.4);
  stage.add(palm, forearm);
  stage.updateMatrixWorld(true);
  const pads: IAutoMovieVector3[] = [
    { x: 0, y: 1.55, z: 0.05 },
    { x: 0, y: 1.45, z: 0.05 },
  ];
  TestValidator.equals(
    "the forearm hides only the pad behind it",
    AutoMovieRenderSceneMotion.occluded(stage, camera, pads),
    [false, true],
  );
  forearm.visible = false;
  TestValidator.equals(
    "hidden geometry hides nothing",
    AutoMovieRenderSceneMotion.occluded(stage, camera, pads),
    [false, false],
  );
}
