import type {
  IAutoMovieCapturePlanRequest,
  IAutoMovieInspectionColorAssignment,
} from "@automovie/interface";

import type { IAutoMovieViewerInspectorAction } from "../../inspector/IAutoMovieViewerInspectorAction";
import type { IAutoMovieViewerInspectorEdit } from "../../inspector/IAutoMovieViewerInspectorEdit";

/** Write a named action as the edits of the request it stands for. */
export function lowerInspectorAction(
  request: IAutoMovieCapturePlanRequest,
  action: Exclude<
    IAutoMovieViewerInspectorAction,
    | IAutoMovieViewerInspectorAction.IText
    | IAutoMovieViewerInspectorAction.IRestore
    | IAutoMovieViewerInspectorAction.IRefuse
  >,
): readonly IAutoMovieViewerInspectorEdit[] {
  switch (action.type) {
    case "edit":
      return action.edits;
    case "select":
    case "hide":
    case "label":
    case "marks":
      return [
        {
          type: action.on ? "add" : "remove",
          field:
            action.type === "select"
              ? "inspection.parts"
              : `inspection.${action.type}`,
          item: action.pattern,
        },
      ];
    case "color":
      return [
        {
          type: "set",
          field: "inspection.color",
          value: [
            ...request.inspection.color.filter(
              ({ pattern }: IAutoMovieInspectionColorAssignment): boolean =>
                pattern !== action.pattern,
            ),
            ...(action.color === null
              ? []
              : [{ pattern: action.pattern, color: action.color }]),
          ],
        },
      ];
    case "shade":
      return [{ type: "set", field: "inspection.shade", value: action.shade }];
    case "switch":
      return [
        { type: "set", field: `inspection.${action.key}`, value: action.on },
      ];
    case "view":
      return [{ type: "set", field: "views", value: [action.view] }];
    case "time":
      return [at(action.seconds)];
    case "locate":
      return [
        at(action.seconds),
        { type: "set", field: "inspection.label", value: action.label },
      ];
    case "subject":
      return [{ type: "set", field: "subject", value: action.name }];
  }
}

/** The edit that shows one second. */
function at(seconds: number): IAutoMovieViewerInspectorEdit {
  return {
    type: "set",
    field: "sampling",
    value: { kind: "at", seconds: [seconds] },
  };
}
