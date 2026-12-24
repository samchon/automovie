import type { ILooseRule } from "./ILooseRule";

/** A sheet or a volume with a solid that it does not pass freely. */
export interface ILooseWall {
  /** Number of the matter. */
  readonly matter: number;

  /** Number of the solid. */
  readonly solid: number;

  /** Number of the material of the matter among its own. */
  readonly kind: number;

  /** What both do. */
  readonly rule: ILooseRule;

  /** The same for each material of the matter where it has several. Without them this stands for all. */
  readonly runs?: readonly ILooseWall[];
}
