import type { IDrift } from "../free-flight/IDrift";
import type { ILooseSpan } from "./ILooseSpan";

/** State and uncertainty where independent motion first enters a coupled response. */
export interface ILooseResponse {
  /** First second of the response. */
  readonly second: number;

  /** Incoming centre states before any reaction. */
  readonly states: Float64Array;

  /** Active contact laws through the next known change. */
  readonly span: Pick<ILooseSpan, "end" | "meets">;

  /** The accepted flight excluded these same contacts through its last second. */
  readonly unloaded?: boolean;

  /** No cord, wall or hold can transmit a mesh reaction to a rigid body. */
  readonly independentMesh?: boolean;

  /** Accepted flight errors, indexed by rigid number. */
  readonly drift: ReadonlyMap<number, { readonly gap: IDrift }>;
}
