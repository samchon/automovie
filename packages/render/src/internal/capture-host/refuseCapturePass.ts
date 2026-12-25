import type {
  IAutoMovieCapturePlanRequest,
  IAutoMovieCaptureSubject,
  IAutoMovieInspectionPass,
} from "@automovie/interface";

import { readPassSettings } from "../render-passes/readPassSettings";
import { refuseCaptureAdmission } from "./refuseCaptureAdmission";

/**
 * The refusal of the first pass of a request that the subject does not have or
 * whose settings it does not take, or null when it can draw them all.
 */
export function refuseCapturePass(
  request: IAutoMovieCapturePlanRequest,
  subject: Pick<IAutoMovieCaptureSubject, "name">,
  passes: readonly IAutoMovieInspectionPass[],
): ReturnType<typeof refuseCaptureAdmission> | null {
  for (const [index, id] of request.passes.entries()) {
    const pass: IAutoMovieInspectionPass | undefined = passes.find(
      (offered: IAutoMovieInspectionPass): boolean => offered.id === id,
    );
    if (pass === undefined)
      return refuseCaptureAdmission(
        "selection", `request.passes[${index}]`, id,
        "A pass the subject can be drawn in.",
        `Subject ${subject.name} has no pass "${id}"; it offers ${passes.map((offered: IAutoMovieInspectionPass): string => offered.id).join(", ")}`,
        "Choose an offered pass.",
      );
    const text: string | undefined = request.inspection.settings[id];
    try {
      readPassSettings(pass, text);
    } catch (error: unknown) {
      return refuseCaptureAdmission(
        "selection",
        `request.inspection.settings.${id}`,
        text,
        "Settings the pass takes.",
        error instanceof Error ? error.message : String(error),
        "State each setting within its range or leave it out.",
      );
    }
  }
  return null;
}
