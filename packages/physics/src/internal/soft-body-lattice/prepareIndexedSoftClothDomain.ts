import type {
  IAutoMovieConstraintError,
  IAutoMovieConstraintValidation,
  IAutoMovieIndexedSoftCloth,
  IAutoMovieResult,
} from "@automovie/interface";

import type {
  AutoMoviePhysicsSoftBody,
} from "../../soft/AutoMoviePhysicsSoftBody";
import {
  prepareSoftBodyBoundaryIntegration,
} from "../soft-body-boundary/prepareSoftBodyBoundaryIntegration";
import type {
  IIndexedSoftClothTopology,
} from "../soft-body-topology/IIndexedSoftClothTopology";
import {
  prepareIndexedSoftCloth,
} from "../soft-body-topology/prepareIndexedSoftCloth";
import {
  inspectSoftBodyDomain,
} from "../soft-body-validation/inspectSoftBodyDomain";
import type { IStepHistory } from "../step-history/IStepHistory";

/**
 * Admit an indexed cloth and bind its topology for later boundary integration.
 *
 * Other admission checks can run before integration is prepared. Keep the
 * domain's geometry and material unchanged between admission and integration.
 * The prepared topology preserves the constraint order from admission.
 */
export function prepareIndexedSoftClothDomain(
  domain: IAutoMovieIndexedSoftCloth,
): IAutoMovieResult.ISuccess<AutoMoviePhysicsSoftBody.IIndexedSoftClothDomain, IAutoMovieConstraintError> | IAutoMovieResult.IFailure<null, IAutoMovieConstraintError> {
  let indexed: IIndexedSoftClothTopology | undefined;
  const validation: IAutoMovieConstraintValidation = inspectSoftBodyDomain(
    { domain },
    (cloth: IAutoMovieIndexedSoftCloth): number => {
      indexed = prepareIndexedSoftCloth(cloth);
      return indexed.shortest;
    },
  );
  if (!validation.success) return validation;
  if (indexed === undefined)
    throw new TypeError("Expected an indexed cloth domain");
  return {
    success: true,
    ...(validation.warnings === undefined ? {} : { warnings: validation.warnings }),
    value: {
      prepareStepWithBoundaries: (
        state: string | null = null,
        externalCapsules: readonly string[] = [],
        history?: IStepHistory,
      ): ReturnType<typeof prepareSoftBodyBoundaryIntegration> =>
        prepareSoftBodyBoundaryIntegration(
          domain,
          state,
          externalCapsules,
          history,
          indexed,
        ),
    },
  };
}
