import type {
  IAutoMovieRecoveryPreparedInput,
  IAutoMovieRecoveryRegisteredInput,
  IAutoMovieRecoveryRegistration,
  IAutoMovieRecoveryResult,
} from "@automovie/interface";

/**
 * Borrow an already evaluated triangle mesh with its declared applied
 * registration and observation policy.
 */
export function prepareRecoveryMeshInput(
  input: IAutoMovieRecoveryRegisteredInput,
): IAutoMovieRecoveryResult<IAutoMovieRecoveryPreparedInput> {
  const operator: IAutoMovieRecoveryResult<never>["operator"] =
    "registered-triangles-v1";
  const registration: IAutoMovieRecoveryRegistration = input.registration;
  return {
    operator,
    success: true,
    type: "complete",
    value: {
      observation: {
        ...input.policy,
        verticesMm: input.verticesMm,
        triangles: input.triangles,
      },
      registration,
    },
    diagnostics: registration.uncertainty.slice(),
  };
}
