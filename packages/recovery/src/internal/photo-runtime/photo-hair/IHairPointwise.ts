import type { IHairInputs } from "./IHairInputs";

export interface IHairPointwise extends IHairInputs {
  type: "prelu" | "add" | "concat" | "pool";
}
