import type {
  IAutoMovieResult,
} from "@automovie/interface";
import type {
  AutoMovieRecoveryBudgetCallback,
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryInput,
  IAutoMovieRecoveryMeshSections,
  IAutoMovieRecoverySourceLineage,
} from "../internal/contracts";

import {
  extractRecoveryMeshSections,
} from "../internal/section-connectivity/extractRecoveryMeshSections";

/**
 * Automatic section extraction and source-independent cubic publication.
 *
 * @see [Every way and when it fits](https://github.com/samchon/automovie/blob/master/packages/recovery/README.md#choose-a-way)
 */
export namespace AutoMovieRecoveryMeshSections {
  /**
   * Extract automatically placed sections from one registered mesh in
   * millimetres. An optional station limit publishes a sorted prefix and
   * reports incomplete coverage. Progress reports completed work. An optional
   * source-lineage observer receives copied original face addresses even for
   * isolated or locally failed contours.
   */
  export function extract(
    input: IAutoMovieRecoveryInput,
    progress?: AutoMovieRecoveryBudgetCallback.Progress,
    sectionLimit?: number,
    onSourceLineage?: (
      observation: IAutoMovieRecoverySourceLineage,
    ) => AutoMovieRecoveryBudgetCallback.ICheckpointStatus,
  ): IAutoMovieResult<
    IAutoMovieRecoveryMeshSections,
    | IAutoMovieRecoveryError.ICancelled
    | IAutoMovieRecoveryError.IAdmission
    | IAutoMovieRecoveryError.IUndecided,
    IAutoMovieRecoveryMeshSections | null
  > {
    return extractRecoveryMeshSections(
      input,
      progress,
      sectionLimit,
      onSourceLineage,
    );
  }
}
