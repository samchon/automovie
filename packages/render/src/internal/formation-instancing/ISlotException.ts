import type { AutoMovieGeometryPopulationFormation } from "@automovie/geometry";
import type { IAutoMovieFormationSlotState } from "@automovie/interface";

import type { IPopulationBatch } from "./IPopulationBatch";
import type { IPopulationChunk } from "./IPopulationChunk";
import type { IPopulationMember } from "./IPopulationMember";
import type { ISlotExceptionPlacement } from "./ISlotExceptionPlacement";

/**
 * One member that a cue names by its slot, found once when the batches are built.
 * A slot without an instance, as a hero or a hidden member, has no exception.
 */
export interface ISlotException {
  /** The chunk that is culled with this member. */
  readonly chunk: IPopulationChunk;

  /** The batch that draws it. */
  readonly batch: IPopulationBatch;

  /** Its instance in the batch. */
  readonly index: number;

  /** The member at rest. */
  readonly member: IPopulationMember;

  /** The authored motion of this member at shot-local seconds. */
  readonly sample: (t: number) => IAutoMovieFormationSlotState;

  /**
   * The most that `sample` changes over a span of seconds, or null where it holds one
   * state. A hero that takes or leaves the slot switches the member.
   */
  readonly variation: AutoMovieGeometryPopulationFormation.IFormationSlotReader["variation"];

  /** The last placement written to every level for this arrangement. */
  placement: ISlotExceptionPlacement | null;

  /** Where this matrix last queued a partial upload in the shared buffer. */
  pending?: number;
}
