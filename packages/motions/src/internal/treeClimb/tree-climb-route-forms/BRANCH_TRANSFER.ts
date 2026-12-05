import type { IAutoMovieMotionHumanLieDown } from "@automovie/interface";

import { HOOK as TREE_CLIMB_ROUTE_FORMS_HOOK } from "./HOOK";

/** Both legs draw up onto the branch before the hands let go of it. */
export const BRANCH_TRANSFER: IAutoMovieMotionHumanLieDown.IPose = {
  ...TREE_CLIMB_ROUTE_FORMS_HOOK,
  joints: {
    ...TREE_CLIMB_ROUTE_FORMS_HOOK.joints,
    rightUpperLeg: TREE_CLIMB_ROUTE_FORMS_HOOK.joints.leftUpperLeg!,
    rightLowerLeg: TREE_CLIMB_ROUTE_FORMS_HOOK.joints.leftLowerLeg!,
  },
};
