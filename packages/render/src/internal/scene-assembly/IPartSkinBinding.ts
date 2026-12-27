import type { IAutoMovieMeshSkin } from "@automovie/interface";

import type { PosedSkinnedMesh } from "../skeletal-pose/PosedSkinnedMesh";

/** A part-skinned mesh a model builder made, waiting for its joint parts. */
export interface IPartSkinBinding {
  /** Id of the part the mesh draws. */
  part: string;

  /** The mesh, built and placed under the model's group. */
  mesh: PosedSkinnedMesh;

  /** Its skin, whose joints are parts of the model. */
  skin: IAutoMovieMeshSkin & Required<Pick<IAutoMovieMeshSkin, "binds">>;
}
