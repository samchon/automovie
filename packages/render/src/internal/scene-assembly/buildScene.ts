import type {
  IAutoMovieRenderSoftPropFrame,
  IAutoMovieSceneDisplay,
  IAutoMovieSpace,
} from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderSceneObject } from "../../scene/assembly/IAutoMovieRenderSceneObject";
import type { IAutoMovieRenderSceneSoftProps } from "../../scene/assembly/IAutoMovieRenderSceneSoftProps";
import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import { setDrawFault } from "../draw-faults/setDrawFault";
import { applySceneEnvironment } from "../environment-lighting/applySceneEnvironment";
import { applySceneFog } from "../environment-lighting/applySceneFog";
import { applyShadowParticipation } from "../environment-lighting/applyShadowParticipation";
import { buildLight } from "../environment-lighting/buildLight";
import { nameUndrawnShadows } from "../environment-lighting/nameUndrawnShadows";
import type { ILightPatternStore } from "../light-kinds/ILightPatternStore";
import { attachSceneLightPatterns } from "../light-kinds/attachSceneLightPatterns";
import { createLightPatternStore } from "../light-kinds/createLightPatternStore";
import { listPatternedLights } from "../light-kinds/listPatternedLights";
import { syncSceneLightPatterns } from "../light-kinds/syncSceneLightPatterns";
import { restoreRenderModeState } from "../render-modes/restoreRenderModeState";
import { SCENE_NODE_IDS } from "../semantic-mask/SCENE_NODE_IDS";
import { applySceneObjectTransform } from "../skeletal-pose/applySceneObjectTransform";
import { buildSceneSoftProps } from "../soft-surface/buildSceneSoftProps";
import { applySceneMedia } from "../volumetric-lighting/applySceneMedia";
import { buildCamera } from "./buildCamera";
import { buildSceneSpace } from "./buildSceneSpace";
import { freezeStaticSceneTransforms } from "./freezeStaticSceneTransforms";
import type { IEnvironmentDrawGroups } from "./IEnvironmentDrawGroups";
import { prepareEnvironmentDrawGroups } from "./prepareEnvironmentDrawGroups";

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
 * A node whose model nobody resolves keeps its empty group, and a light whose
 * shadow three.js does not draw stands without it. Both carry a fault that every
 * inspection of the placed scene lists.
 */
export function buildScene(
  scene: IAutoMovieSceneDisplay,
  getModelObject: (modelId: string) => IAutoMovieRenderModelObject | undefined,
  environmentTexture?: THREE.Texture,
  softFrame?: readonly IAutoMovieRenderSoftPropFrame[],
  environmentDrawGroupInput?: Parameters<typeof prepareEnvironmentDrawGroups>[0],
): IAutoMovieRenderSceneObject {
  const root: THREE.Scene<THREE.Object3DEventMap> = new THREE.Scene();

  for (const node of scene.nodes) {
    const built: IAutoMovieRenderModelObject | undefined = getModelObject(
      node.model,
    );
    const nodeGroup: THREE.Group<THREE.Object3DEventMap> = new THREE.Group();
    nodeGroup.name = node.id;
    SCENE_NODE_IDS.set(nodeGroup, node.id);
    applySceneObjectTransform(nodeGroup, node.transform);
    if (built !== undefined) nodeGroup.add(built.object);
    else setDrawFault(nodeGroup, {
      code: "model-missing",
      message: `The scene node "${node.id}" is drawn empty: nobody resolves its model "${node.model}".`,
    });
    // Static posing (node.pose) is done by the caller via `applyPose`, since it
    // needs the model's skeleton, which buildScene does not resolve here.
    root.add(nodeGroup);
  }

  // One owned light-pattern store serves both scene lights and model-mounted lights.
  const lightPatternStore: ILightPatternStore = createLightPatternStore();
  attachSceneLightPatterns(root, lightPatternStore);
  const lightPatterns: { readonly dispose: () => void } = {
    dispose: (): void => {
      attachSceneLightPatterns(root, undefined);
      lightPatternStore.dispose();
    },
  };
  const lights: Map<string, THREE.Light> = new Map<string, THREE.Light>();
  for (const light of scene.lights) {
    const object: THREE.Light = buildLight(light);
    root.add(object);
    lights.set(light.id, object);
  }
  // Bind all patterned lights (model-mounted and scene) in one deterministic
  // traversal order so original and cloned scenes admit the exact same slots.
  syncSceneLightPatterns(listPatternedLights(root), lightPatternStore);
  nameUndrawnShadows(root, scene.environment?.shadows ?? null);

  const space: IAutoMovieSpace | null = scene.space ?? null;
  if (space !== null) {
    const spaceGroup: THREE.Group = buildSceneSpace(space);
    freezeStaticSceneTransforms(spaceGroup);
    root.add(spaceGroup);
  }

  let environmentDrawGroups: IEnvironmentDrawGroups | undefined;
  if (environmentDrawGroupInput !== undefined) {
    environmentDrawGroups = prepareEnvironmentDrawGroups(
      environmentDrawGroupInput,
    );
    root.add(environmentDrawGroups.root);
  }

  // The atmosphere is a scene property, not an object.
  applySceneFog(root, scene.fog);
  applySceneMedia(root, scene.media);
  applySceneEnvironment(root, scene.environment, environmentTexture);

  applyShadowParticipation(root);

  const cameras: THREE.Camera[] = scene.cameras.map(buildCamera);
  const extras =
    environmentDrawGroups === undefined ? {} : { environmentDrawGroups };
  if (softFrame === undefined)
    return { scene: root, cameras, lights, lightPatterns, ...extras };
  const softProps: IAutoMovieRenderSceneSoftProps = buildSceneSoftProps(root);
  try {
    softProps.update(softFrame);
  } catch (error) {
    restoreRenderModeState(
      [
        softProps.dispose,
        lightPatterns.dispose,
        ...(environmentDrawGroups === undefined
          ? []
          : [environmentDrawGroups.dispose]),
      ],
      { error },
    );
  }
  return { scene: root, cameras, lights, softProps, lightPatterns, ...extras };
}
