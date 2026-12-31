import type { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import type { IClearancePart } from "./IClearancePart";
import type { IClearanceWorkspace } from "./IClearanceWorkspace";

/** What all proofs over the same solids have in common. */
export interface IClearanceGrounds {
  readonly bodies: AutoMoviePhysicsClearancePreparing.IPrepared;

  /** Parent link index for each link in `bodies`, prepared once per collection. */
  readonly parents: Int32Array;

  /** The solids of one link in the form that a proof with this slack reads, made once. */
  readonly partOf: (link: number, slack: number) => IClearancePart;

  /** Buffers that are wide enough for every part that was asked for so far. */
  readonly workspace: () => IClearanceWorkspace;
}
