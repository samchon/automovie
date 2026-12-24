import type { IAutoMovieCapturePlanRequest } from "@automovie/interface";
import {
  AutoMovieRenderInspectionPath,
  AutoMovieRenderInspectionRequest,
  type IAutoMovieRenderApplyInspectionProps,
} from "@automovie/render";

/**
 * The same request without its trails: every other setting stays, and so does
 * every mark pattern that still names a kind once the trails are gone.
 */
export function dropInspectorTrails(
  props: IDropInspectorTrailsProps,
): IAutoMovieCapturePlanRequest {
  const inspection: IAutoMovieCapturePlanRequest["inspection"] = {
    ...props.request.inspection,
    trail: [],
  };
  const kinds: string[] = [
    ...AutoMovieRenderInspectionRequest.listKindOptions(
      { request: inspection, marks: [...(props.marks ?? [])] },
      props.markKinds,
    ).keys(),
  ];
  return {
    ...props.request,
    inspection: {
      ...inspection,
      marks: inspection.marks.filter((pattern: string): boolean =>
        kinds.some((kind: string): boolean =>
          AutoMovieRenderInspectionPath.matches(kind, pattern),
        ),
      ),
    },
  };
}

interface IDropInspectorTrailsProps {
  /** The request whose trails are left out. */
  request: IAutoMovieCapturePlanRequest;

  /** The marks the subject supplies at the drawn second. */
  marks: IAutoMovieRenderApplyInspectionProps["marks"];

  /** The kinds the subject declares. */
  markKinds: IAutoMovieRenderApplyInspectionProps["markKinds"];
}
