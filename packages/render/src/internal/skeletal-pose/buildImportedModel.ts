import type { IAutoMovieRenderImportedModelOptions } from "../../scene/IAutoMovieRenderImportedModelOptions";
import type { IAutoMovieRenderModelObject } from "../../scene/IAutoMovieRenderModelObject";
import { normalizeImportedBones } from "./normalizeImportedBones";
import { wrapImportedObject } from "./wrapImportedObject";

/**
 * Wrap an imported runtime object as an {@link IAutoMovieRenderModelObject}. The
 * loader remains with the host application. The viewer receives a root
 * wrapper, normalized humanoid bones, and optional expression/frame hooks so
 * imported assets use the same pose path as generated models.
 */
export function buildImportedModel(
  options: IAutoMovieRenderImportedModelOptions,
): IAutoMovieRenderModelObject {
  /*
   * Wrap an imported runtime object as an IAutoMovieRenderModelObject.
   * The wrapper isolates caller-owned root transforms, normalizes supported
   * humanoid bones, and carries expression targets and frame callbacks through.
   * Imported content remains one runtime object, without part-addressable
   * children.
   */
  return {
    // ALWAYS wrap (#1047): `applyPose` writes `pose.root` onto the model root's
    // local transform, and adopting a caller's Group directly (GLTFLoader's
    // `gltf.scene`, three-vrm's π-yawed VRM0 root) would stomp caller-owned
    // state, the same asset composed differently on an incidental instanceof.
    object: wrapImportedObject(options.object),
    bones: normalizeImportedBones(options.bones),
    // An imported appearance is one runtime object rather than the authored
    // parts a generated model is built from, so there is nothing here to address
    // by part id. A prop drawing imported bytes therefore cannot hang a joint on
    // a named piece of them; its articulation still turns, and what it turns is
    // whatever the joint's own subtree holds.
    parts: new Map(),
    expressionTargets: options.expressionTargets,
    afterAutoMovieFrame: options.afterAutoMovieFrame,
  };
}
