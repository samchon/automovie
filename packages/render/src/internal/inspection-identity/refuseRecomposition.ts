import type {
  IAutoMovieCaptureAdmissionError,
  IAutoMovieCapturePlanRequest,
  IAutoMovieCaptureSubject,
  IAutoMovieInspectionRequest,
} from "@automovie/interface";

import { AutoMovieRenderInspectionEffect } from "../../scene/inspection/AutoMovieRenderInspectionEffect";
import { INSPECTION_EFFECTS } from "./INSPECTION_EFFECTS";
import { readInspectionView } from "./readInspectionView";

/**
 * What a request asks of a subject that is drawn only as composed and does not
 * get, one finding for each view and each selection, or none.
 *
 * The one law of `asComposed` for every host: the capture plan, the preview, the
 * draw page and the inspector. A view text that cannot be read is left to its
 * reader.
 *
 * @param subject The subject, whose `views` are its own when it is drawn only as
 *   composed.
 * @param request The views and the inspection asked for, with the sweep and the
 *   stages of a capture.
 */
export function refuseRecomposition(
  subject: Pick<IAutoMovieCaptureSubject, "name" | "views" | "asComposed">,
  request: Pick<IAutoMovieCapturePlanRequest, "views" | "inspection"> &
    Partial<Pick<IAutoMovieCapturePlanRequest, "sweep" | "stages">>,
): IAutoMovieCaptureAdmissionError[] {
  if (subject.asComposed !== true) return [];
  const own: readonly string[] = ["film", ...subject.views.filter((view): boolean => view !== "film")];
  const errors: IAutoMovieCaptureAdmissionError[] = [];

  function refuse(path: string, value: unknown, what: string, expected: string, fix: string): void {
    errors.push({
      domain: "inspection",
      kind: "capture-admission",
      severity: "error",
      type: "selection",
      path,
      value,
      expected,
      reason: `${subject.name} is drawn only as composed: ${what}.`,
      fix,
    });
  }
  function refuseSelection(path: string, value: unknown): void {
    refuse(
      path,
      value,
      `${path.slice(path.lastIndexOf(".") + 1)} takes away or cuts something of it`,
      "The whole subject.",
      "Leave this selection out.",
    );
  }

  for (const [index, view] of request.views.entries())
    if (!isOwnView(view, own))
      refuse(
        `request.views[${index}]`,
        view,
        `it offers no view ${view}`,
        `One of its own views: ${own.join(", ")}.`,
        "Ask for one of its own views, without a lens or a target of another.",
      );
  for (const key of Object.keys(INSPECTION_EFFECTS) as (keyof IAutoMovieInspectionRequest)[])
    if (takesAway(request.inspection, key))
      refuseSelection(`request.inspection.${key}`, request.inspection[key]);
  if (request.sweep !== undefined && request.sweep !== null)
    refuseSelection("request.sweep", request.sweep);
  if (request.stages !== undefined && request.stages !== null)
    refuseSelection("request.stages", request.stages);
  return errors;
}

/** Whether a view is one the subject carries, as it carries it. */
function isOwnView(view: string, own: readonly string[]): boolean {
  const read: ReturnType<typeof readInspectionView> = readInspectionView(view);
  if (!read.success || read.value.type === "film") return true;
  return (
    read.value.type === "named" &&
    read.value.from !== "viewpoint" &&
    own.includes(read.value.name) &&
    !read.value.orthographic &&
    !read.value.follow &&
    read.value.focus === null
  );
}

/** Whether a member hides or cuts something, or draws through what hides it. */
function takesAway<Key extends keyof IAutoMovieInspectionRequest>(
  request: IAutoMovieInspectionRequest,
  key: Key,
): boolean {
  return (
    (key === "xray" && request.xray) ||
    (INSPECTION_EFFECTS[key](request[key]) &
      (AutoMovieRenderInspectionEffect.VISIBILITY |
        AutoMovieRenderInspectionEffect.GEOMETRY)) !==
      0
  );
}
