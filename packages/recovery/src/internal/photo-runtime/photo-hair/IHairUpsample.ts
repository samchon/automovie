import type { IHairInputs } from "./IHairInputs";

export interface IHairUpsample extends IHairInputs {
  type: "transpose" | "unpool";
  shape: [number, number, number, number];
}
