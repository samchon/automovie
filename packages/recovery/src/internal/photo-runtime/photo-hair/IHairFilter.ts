import type { IHairInputs } from "./IHairInputs";

export interface IHairFilter extends IHairInputs {
  type: "conv" | "depthwise";
  stride: number;
  dilation: number;
  padding: "same" | "valid";
}
