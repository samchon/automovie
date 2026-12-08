import { AutoMovieEngineMath, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IFrame as IPrepareVaultArmFramesFrame } from "../prepare-vault-arm-frames/IFrame";
import { prepareAt } from "./prepareAt";

/**
 * One arm's frame from a prepared curve's sample.
 */
export function prepareArm(
  index: number,
): (sample: readonly number[]) => IPrepareVaultArmFramesFrame {
  const wrist: ReturnType<typeof prepareAt> = prepareAt(index);
  const elbow: ReturnType<typeof prepareAt> = prepareAt(index + 3);
  const first: ReturnType<typeof prepareAt> = prepareAt(index + 6);
  const second: ReturnType<typeof prepareAt> = prepareAt(index + 9);
  return (sample: readonly number[]): IPrepareVaultArmFramesFrame => {
    const x: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      first(sample),
    );
    const z: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.cross(x, second(sample)),
    );
    const y: IAutoMovieVector3 = AutoMovieEngineVector3.cross(z, x);
    return {
      wrist: wrist(sample),
      elbow: elbow(sample),
      rotation: AutoMovieEngineMath.quaternionFromBasis(x, y, z),
    };
  };
}
