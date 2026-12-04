import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanPoleVault,
} from "@automovie/interface";

import { poleVaultLean } from "./poleVaultLean";

/** Read the planted pole end and minimum lean from the vault parameters. */
export function readPoleVaultPlant(
  params: IAutoMovieMotionHumanPoleVault.IParams,
): IAutoMovieMotionHumanActionLaw.IPlant {
  return { prop: params.pole, end: params.end ?? "tip", lean: poleVaultLean };
}
