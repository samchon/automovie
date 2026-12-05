import type { IHumanContactGripSource } from "./IHumanContactGripSource";
import type { IHumanHoldGripSource } from "./IHumanHoldGripSource";
import type { IHumanMountGripSource } from "./IHumanMountGripSource";
import type { IHumanWearGripSource } from "./IHumanWearGripSource";

/** A declaration that can carry a prop. */
export type IHumanGripSource =
  | IHumanWearGripSource
  | IHumanMountGripSource
  | IHumanHoldGripSource
  | IHumanContactGripSource;
