import type { ILoosePair } from "./ILoosePair";
import type { ILooseStop } from "./ILooseStop";

/** Where points go into solids first within a time. */
export interface ILooseInroad {
  /** Last second up to which it is proved that no point is deeper in a solid than it may be. */
  readonly second: number;

  /** The points that may be so behind it, each with the direction out of its solid there, in the axes of that solid. */
  readonly pairs: readonly { readonly pair: ILoosePair; readonly normal: ILooseStop["normal"] }[];
}
