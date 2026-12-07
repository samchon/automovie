import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanLimbKey } from "../IHumanLimbKey";

/**
 * A key as the rotation, the swivel and the twist pass through it.
 */
export interface IFitted {
  /** The position key, with its fitted wrist when it holds a material point. */
  key: IHumanLimbKey;

  /** Whether they rest there or pass through. */
  type: "stop" | "pass";

  /** Action seconds. */
  time: number;

  /** The hand's or foot's rotation. */
  rotation: IHumanLimbKey["goal"]["rotation"];

  /** The fit's swivel, degrees. */
  swivel: number;

  /** The fit's twist, degrees. */
  twist: number;

  /** Fitted clinical wrist angles, degrees. */
  wristAngles?: IAutoMovieVector3;
}
