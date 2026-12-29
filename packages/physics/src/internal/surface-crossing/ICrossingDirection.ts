import type { ICrossedEdge } from "./ICrossedEdge";
import type { ICrossingBudget } from "./ICrossingBudget";
import type { ICrossingLaw } from "./ICrossingLaw";
import type { ICrossingPart } from "./ICrossingPart";
import type { ICrossingRecord } from "./ICrossingRecord";

/** One surface of a pair, measured against the other one. */
export interface ICrossingDirection {
  /** The surface whose places are measured. */
  readonly mover: ICrossingPart;

  /** The surface from which they are measured. */
  readonly holder: ICrossingPart;

  /** The mover's vertex labels for this judgment alone. */
  readonly labels: ArrayLike<number> | null;

  /** The holder's vertex labels for this judgment alone. */
  readonly heldLabels: ArrayLike<number> | null;

  /** Whether `mover` is the second part of the pair. */
  readonly swapped: boolean;

  /** The edges of `mover` that go through `holder`. */
  readonly crossed: ReadonlyMap<number, ICrossedEdge>;

  /** The regions of `mover` that never change the side of `holder`. */
  readonly regions: readonly ArrayLike<number>[];

  /** What the pair admits. */
  readonly law: ICrossingLaw;

  /** What is known of the pair. */
  readonly record: ICrossingRecord;

  /** Tests that may still be spent. */
  readonly budget: ICrossingBudget;
}
