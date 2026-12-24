import type { IAutoMovieCapturePlanRequest } from "@automovie/interface";

import type { IAutoMovieViewerInspectorEdit } from "../../inspector/IAutoMovieViewerInspectorEdit";

/** The value of a request's field by the field's name. */
export function readInspectorField<
  Field extends IAutoMovieViewerInspectorEdit.Field,
>(
  request: IAutoMovieCapturePlanRequest,
  field: Field,
): IAutoMovieViewerInspectorEdit.IFields[Field] {
  let value: unknown = request;
  for (const key of field.split("."))
    value = (value as Readonly<Record<string, unknown>>)[key];
  return value as IAutoMovieViewerInspectorEdit.IFields[Field];
}
