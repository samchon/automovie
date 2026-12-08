import type { IAutoMovieMotionHumanFoot } from "@automovie/interface";

import { prepareHumanFootSockets } from "../../foot-support/prepareHumanFootSockets";

/** One incoming foot's carried material point and its displayed reader. */
export interface IAnchor {
  part: "leftFoot" | "rightFoot";
  sockets: ReturnType<typeof prepareHumanFootSockets>;
  contact: IAutoMovieMotionHumanFoot.ISocket;
}
