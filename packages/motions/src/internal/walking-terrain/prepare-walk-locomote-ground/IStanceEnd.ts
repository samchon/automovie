import type { IWalkFootEnd } from "../../walk-foot-contacts/IWalkFootEnd";
import type { IStanceReading } from "./IStanceReading";

/**
 * A foot's settled stance at a second.
 */
export interface IStanceEnd extends IStanceReading {
  foot: IWalkFootEnd;
}
