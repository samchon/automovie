import type { HumanPropLaunchRead } from "./HumanPropLaunchRead";

/** An ownership snapshot and its bounded physical admission. */
export interface IHumanPropFlightOwnership {
  launchAt: HumanPropLaunchRead;
  admit(through: number): HumanPropLaunchRead;
}
