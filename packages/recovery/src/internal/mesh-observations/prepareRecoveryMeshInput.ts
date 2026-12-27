import type {
  AutoMovieVector3Tuple,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryPreparedInput,
  IAutoMovieRecoveryRegisteredInput,
  IAutoMovieRecoveryRegistration,
  IAutoMovieRecoveryResult,
} from "../contracts";

import { completeRecovery } from "../operation-results/completeRecovery";
import { MILLIMETRES_PER_METRE } from "../units/MILLIMETRES_PER_METRE";
import { settleRecoveryRegistration } from "./settleRecoveryRegistration";

/**
 * Admit an already evaluated triangle mesh with its declared applied
 * registration and observation policy. The positions become the millimetres of
 * the observation here and nowhere else.
 */
export function prepareRecoveryMeshInput(
  input: IAutoMovieRecoveryRegisteredInput,
): IAutoMovieRecoveryResult<IAutoMovieRecoveryPreparedInput> {
  const operator: IAutoMovieRecoveryResult<never>["operator"] =
    "registered-triangles-v1";
  const found: IAutoMovieRecoveryError.IAdmission[] = [];
  const registration: IAutoMovieRecoveryRegistration =
    settleRecoveryRegistration(
      input.registration,
      "$input.registration",
      found,
    );
  const scale: number = registration.metresPerUnit * MILLIMETRES_PER_METRE;
  return completeRecovery<IAutoMovieRecoveryPreparedInput>(
    operator,
    "complete",
    {
      observation: {
        ...input.policy,
        verticesMm: scale === 1
          ? input.vertices
          : input.vertices.map(
            (
              [x, y, z]: Readonly<AutoMovieVector3Tuple>,
            ): AutoMovieVector3Tuple =>
              [x * scale, y * scale, z * scale],
          ),
        triangles: input.triangles,
      },
      registration,
    },
    registration.uncertainty.slice(),
    found,
  );
}
