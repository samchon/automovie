import type { IWindowsEvent } from "./IWindowsEvent";
import type { IWindowsStance } from "./IWindowsStance";

export interface IWindowsResult {
  events: IWindowsEvent[];
  stances: IWindowsStance[];
}
