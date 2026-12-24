import type { IAutoMovieAssertProductionVideoProfileProps } from "@automovie/interface";

import { compareProductionVideoProfile } from "./compareProductionVideoProfile";
import { refuseProfileFinding } from "./refuseProfileFinding";

/** Refuse a probed video by its first difference of {@link compareProductionVideoProfile}. */
export function assertProductionVideoProfile(
  props: IAutoMovieAssertProductionVideoProfileProps,
): void {
  refuseProfileFinding(compareProductionVideoProfile(props));
}
