import type { ILooseCase } from "./ILooseCase";
import type { ILooseGrowth } from "./ILooseGrowth";
import type { ILooseSevering } from "./ILooseSevering";
import type { ILooseState } from "./ILooseState";
import type { IMeshChange } from "./IMeshChange";

/** A request some of whose parts were cut or torn. */
export interface ILooseSevered {
  /** The request with the meshes from there on. */
  readonly one: ILooseCase;

  /** Its state. */
  readonly state: ILooseState;

  /** Where its points and pieces come from. */
  readonly growth: ILooseGrowth;

  /** The change of each matter, or `null`. */
  readonly changes: readonly (IMeshChange | null)[];

  /** What came apart. */
  readonly cuts: readonly ILooseSevering[];
}
