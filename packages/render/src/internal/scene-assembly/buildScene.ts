import { AutoMovieFilmRenderShadow } from "@automovie/film";
import type {
  IAutoMovieRenderSoftPropFrame,
  IAutoMovieSceneDisplay,
  IAutoMovieSpace,
} from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderSceneObject } from "../../scene/assembly/IAutoMovieRenderSceneObject";
import type { IAutoMovieRenderSceneSoftProps } from "../../scene/assembly/IAutoMovieRenderSceneSoftProps";
import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import { SHADOW_FILTERS } from "../environment-lighting/SHADOW_FILTERS";
import { applySceneEnvironment } from "../environment-lighting/applySceneEnvironment";
import { applySceneFog } from "../environment-lighting/applySceneFog";
import { applyShadowParticipation } from "../environment-lighting/applyShadowParticipation";
import { buildLight } from "../environment-lighting/buildLight";
import { restoreRenderModeState } from "../render-modes/restoreRenderModeState";
import { applySceneObjectTransform } from "../skeletal-pose/applySceneObjectTransform";
import { buildSceneSoftProps } from "../soft-surface/buildSceneSoftProps";
import { SCENE_NODE_IDS } from "../semantic-mask/SCENE_NODE_IDS";
import { applySceneMedium } from "../volumetric-lighting/applySceneMedium";
import { buildCamera } from "./buildCamera";
import { buildSceneSpace } from "./buildSceneSpace";
import { freezeStaticSceneTransforms } from "./freezeStaticSceneTransforms";

/**
 * Build a `three.js` scene from a compiled display.
 *
 * `getModelObject` resolves a node's `model` id to a built
 * IAutoMovieRenderModelObject. If the same model id appears in multiple nodes
 * it should return a distinct object each call (a `three.js` object can live in
 * one place only). Each node is wrapped in a group placed at its world
 * transform, so node placement and a pose's own root transform compose
 * cleanly.
 *
 * Cameras and the four light kinds (point, area, directional and spot) map onto
 * their `three.js` equivalents.
 *
 * Each node's group is named and bound to its node, so a mask finds it in any
 * order of the scene's children (see `AutoMovieRenderSemanticMask.bindNode`).
 *
 * A scene carrying a `space` also gets its structural ground (#1173): the
 * standable surfaces become real meshes under one `AutoMovieRenderSpaceGroupName` group (see
 * AutoMovieRenderSceneSpace.buildObject), so guide passes describe a
 * world instead of actors floating in a void. Their ordinary material writes
 * no beauty colour or depth, because a semantic support declaration is not
 * evidence that physical floor geometry exists. The whole ground
 * reads as one mask colour rather than one per surface.
 *
 * An optional frame of soft props follows the designed scene objects. Its
 * returned handle updates plain surfaces at later times and releases the
 * meshes. Pass an empty frame to opt in before the first prop appears.
 *
 * The cited refusal contribution covers the supplied shadow profile and
 * unresolved node model. Complete hierarchy, material and numeric admission,
 * lowering receipts and structured safe-retry policy remain with their
 * corresponding owners.
 */
export function buildScene(
  scene: IAutoMovieSceneDisplay,
  getModelObject: (modelId: string) => IAutoMovieRenderModelObject | undefined,
  environmentTexture?: THREE.Texture,
  softFrame?: readonly IAutoMovieRenderSoftPropFrame[],
): IAutoMovieRenderSceneObject {
  const shadowProfile: ReturnType<
    typeof AutoMovieFilmRenderShadow.resolveAutoMovieShadowProfile
  > = AutoMovieFilmRenderShadow.resolveAutoMovieShadowProfile({
    lights: scene.lights,
    shadows: scene.environment?.shadows ?? null,
    filters: SHADOW_FILTERS,
  });
  if (!shadowProfile.success)
    throw new Error(
      "Unsupported shadow profile: " + JSON.stringify(shadowProfile.errors),
    );
  const root: THREE.Scene<THREE.Object3DEventMap> = new THREE.Scene();

  for (const node of scene.nodes) {
    const built: IAutoMovieRenderModelObject | undefined = getModelObject(
      node.model,
    );
    // Caller data that cannot resolve is an error, not a skip (#1051): the
    // picture would miss a designed node without saying so.
    if (built === undefined)
      throw new Error(
        `scene node "${node.id}" references model "${node.model}", which getModelObject could not resolve`,
      );
    const nodeGroup: THREE.Group<THREE.Object3DEventMap> = new THREE.Group();
    nodeGroup.name = node.id;
    SCENE_NODE_IDS.set(nodeGroup, node.id);
    applySceneObjectTransform(nodeGroup, node.transform);
    if (
      node.motion !== null ||
      node.pose !== null ||
      built.bones.size > 0 ||
      built.visemeTargets === true
    )
      nodeGroup.userData.automovieTransformTimeVarying = true;
    nodeGroup.add(built.object);
    // Static posing (node.pose) is done by the caller via `applyPose`, since it
    // needs the model's skeleton, which buildScene does not resolve here.
    root.add(nodeGroup);
  }

  // A shot's `lightMotions` finds a light by its id.
  const lights: Map<string, THREE.Light> = new Map<string, THREE.Light>();
  for (const light of scene.lights) {
    const object: THREE.Light = buildLight(light);
    root.add(object);
    lights.set(light.id, object);
  }

  const space: IAutoMovieSpace | null = scene.space ?? null;
  if (space !== null) {
    const spaceGroup: THREE.Group = buildSceneSpace(space);
    freezeStaticSceneTransforms(spaceGroup);
    root.add(spaceGroup);
  }

  // The atmosphere is a scene property, not an object.
  applySceneFog(root, scene.fog);
  applySceneMedium(root, scene.medium);
  applySceneEnvironment(root, scene.environment, environmentTexture);

  applyShadowParticipation(root);

  const cameras: THREE.PerspectiveCamera[] = scene.cameras.map(buildCamera);
  if (softFrame === undefined) return { scene: root, cameras, lights };
  const softProps: IAutoMovieRenderSceneSoftProps = buildSceneSoftProps(root);
  try {
    softProps.update(softFrame);
  } catch (error) {
    restoreRenderModeState([softProps.dispose], { error });
  }
  return { scene: root, cameras, lights, softProps };
}
