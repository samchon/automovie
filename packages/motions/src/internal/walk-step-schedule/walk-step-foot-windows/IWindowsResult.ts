import type { IWindowsStance } from "./IWindowsStance";
import type { IWindowsEvent } from "./IWindowsEvent";

export interface IWindowsResult {
  events: IWindowsEvent[];
  stances: IWindowsStance[];
}
