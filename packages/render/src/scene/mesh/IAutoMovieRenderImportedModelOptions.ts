import type { IAutoMovieSkinRig } from "@automovie/interface";
import type * as THREE from "three";

import type { IAutoMovieRenderExpressionTarget } from "../skeletal/IAutoMovieRenderExpressionTarget";

/**
 * Runtime adapter for an already-loaded `three.js`/VRM/glTF object.
 *
 * The loader stays with the host application. The viewer only needs a root
 * object, a map of its bones and optional rig and expression sinks to drive
 * imported assets through the same path as generated automovie models.
 */
export interface IAutoMovieRenderImportedModelOptions {
  /**
   * Loaded scene or avatar root. Always wrapped in a viewer-owned group, so
   * pose roots never overwrite caller state (a GLTFLoader `gltf.scene`, a VRM0
   * root with three-vrm's baked π yaw).
   */
  object: THREE.Object3D;

  /** Its bones by the ids of the joints that move them, for pose playback. */
  bones?: BoneMapInput;

  /**
   * The rig that the imported object's bones and rest pose follow, so staged
   * bodies whose rest pose differs (for example, A-pose on T-pose) retarget
   * cleanly through `bindStagedBody`.
   */
  rig?: IAutoMovieSkinRig;

  /**
   * Returns a loaded object's node index in its file, for the record of its
   * nodes. Three.js `GLTFLoader` keeps it as
   * `gltf.parser.associations.get(object)?.nodes`.
   */
  nodeOf?: (object: THREE.Object3D) => number | undefined;

  /** Optional expression sinks such as a VRM expression manager. */
  expressionTargets?: readonly IAutoMovieRenderExpressionTarget[];
}

/**
 * Host-owned bones by id; null and missing nodes are left out.
 */
type BoneMapInput = Partial<
  Record<string, THREE.Object3D | null | undefined>
>;
