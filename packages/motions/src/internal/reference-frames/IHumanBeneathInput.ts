import type { IHumanFrameReader } from "./IHumanFrameReader";

/** An input's frame and how many seconds behind it is read. */
export interface IHumanBeneathInput {
  sample: IHumanFrameReader["sample"];
  delay: number;
}
