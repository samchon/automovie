import { AutoMovieGeometrySkinning } from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieSkinRollHelper,
} from "@automovie/interface";
import type * as THREE from "three";

import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";

/**
 * Prepare the helpers of a skin that take a share of the roll of a bone, and return
 * what turns them once the bones have been written.
 *
 * They belong to the skin and not to the rig, so no sample contains them. The model
 * has to be at rest now.
 */
export function prepareStagedRolls(
  { bones, rollHelpers = [] }: Pick<IAutoMovieRenderModelObject, "bones" | "rollHelpers">,
): () => void {
  const rolls: readonly IRoll[] = rollHelpers.flatMap(
    ({ bone, helper }): readonly IRoll[] => {
      const source: THREE.Object3D | undefined = bones.get(helper.source);
      return source
        ? [{ bone, helper, source, rest: source.quaternion.clone() }]
        : [];
    },
  );
  return (): void => {
    for (const { bone, helper, source, rest } of rolls) {
      const { x, y, z, w }: IAutoMovieQuaternion = AutoMovieGeometrySkinning.resolveRollHelperRotation(
        rest,
        source.quaternion,
        helper,
      );
      bone.quaternion.set(x, y, z, w);
      if (!bone.matrixAutoUpdate) bone.updateMatrix();
    }
  };
}

/** A helper of a skin with the bone whose roll it shares. */
interface IRoll {
  readonly bone: THREE.Object3D;
  readonly helper: IAutoMovieSkinRollHelper;
  readonly source: THREE.Object3D;

  /** Attitude of the source at rest, in the bone above it. */
  readonly rest: IAutoMovieQuaternion;
}
