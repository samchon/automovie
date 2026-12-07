import type { ITimeTravel } from "./ITimeTravel";

export interface IStop extends ITimeTravel {
  type: "stop";
}
