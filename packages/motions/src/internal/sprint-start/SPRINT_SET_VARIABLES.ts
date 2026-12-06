import { HUMAN_FIT_VARIABLES_BODY } from "../body-fit/variables/HUMAN_FIT_VARIABLES_BODY";

// Keep the unused neck, roll and frontal hip axes out of the sagittal fit.
export const SPRINT_SET_VARIABLES: typeof HUMAN_FIT_VARIABLES_BODY =
  HUMAN_FIT_VARIABLES_BODY.filter((variable): boolean => {
    if (variable.kind === "place") return true;
    if (variable.kind === "heading") return variable.axis === "pitch";
    if (/^(neck|head)$/.test(variable.bone)) return false;
    if (/^(spine|chest)$/.test(variable.bone)) return variable.axis === 0;
    if (/(UpperLeg|LowerLeg)$/.test(variable.bone)) return variable.axis === 0;
    return true;
  });
