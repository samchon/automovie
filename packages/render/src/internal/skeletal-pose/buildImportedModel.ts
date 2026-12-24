import type * as THREE from "three";

import type { IAutoMovieRenderImportedModelOptions } from "../../scene/mesh/IAutoMovieRenderImportedModelOptions";
import type { IAutoMovieRenderImportedNode } from "../../scene/mesh/IAutoMovieRenderImportedNode";
import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import { isMesh } from "../three-kinds/isMesh";
import { listFacialChannels } from "./listFacialChannels";
import { listImportedNodes } from "./listImportedNodes";
import { wrapImportedObject } from "./wrapImportedObject";

/**
 * Wrap an imported runtime object as an {@link IAutoMovieRenderModelObject}.
 *
 * The loader stays with the host application. The wrapper keeps the caller's
 * root transform apart and passes the bones, the expression targets and the frame
 * hook through, so imported assets take the pose path of generated models, a tail
 * or a boom as an arm does. Every node of the file is a part, addressed by its
 * path of names, so a joint can carry the lid of an imported box.
 *
 * @param options The loaded object, its bones and the optional
 *   expression targets and frame hook.
 * @returns The wrapped model object.
 */
export function buildImportedModel(
  options: IAutoMovieRenderImportedModelOptions,
): IAutoMovieRenderModelObject {
  const targets: string[] = [];
  options.object.traverse((object: THREE.Object3D): void => {
    if (isMesh(object))
      targets.push(...Object.keys(object.morphTargetDictionary ?? {}));
  });
  const nodes: Map<string, IAutoMovieRenderImportedNode> =
    listImportedNodes(options.object, options.nodeOf);
  return {
    // ALWAYS wrap (#1047): `applyPose` writes `pose.root` onto the model root's
    // local transform, and adopting a caller's Group directly (GLTFLoader's
    // `gltf.scene`, three-vrm's π-yawed VRM0 root) would stomp caller-owned
    // state, the same asset composed differently on an incidental instanceof.
    object: wrapImportedObject(options.object),
    bones: new Map(
      Object.entries(options.bones ?? {}).flatMap(([bone, node]) =>
        node ? [[bone, node] as const] : [],
      ),
    ),
    parts: new Map(
      Array.from(nodes, (
        [path, node]: [string, IAutoMovieRenderImportedNode],
      ): [string, THREE.Object3D] => [path, node.object]),
    ),
    importedNodes: nodes,
    expressionTargets: options.expressionTargets,
    facialChannels: listFacialChannels(targets),
    afterAutoMovieFrame: options.afterAutoMovieFrame,
  };
}
