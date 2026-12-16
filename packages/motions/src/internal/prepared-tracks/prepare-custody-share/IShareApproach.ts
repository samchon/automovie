import type { IAutoMovieMotionHumanPreparedInput } from "@automovie/interface";

import { prepareHumanHelmetApproach } from "../../apparel/overhead/prepareHumanHelmetApproach";

export interface IShareApproach extends ReturnType<typeof prepareHumanHelmetApproach> {
  input: IAutoMovieMotionHumanPreparedInput;
}
