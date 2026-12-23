import type { IAutoMovieCapturePlanRequest } from "@automovie/interface";

/**
 * One change of the typed request: a field set, or an item of a list field
 * added or removed.
 *
 * `add` puts an item at the end unless an equal one is there, and `remove`
 * drops every equal item. Items are equal when their values are, member by
 * member. A chosen time replaces a named cue, a chosen shade the passes, and
 * chosen passes the shade by their first.
 */
export type IAutoMovieViewerInspectorEdit =
  | IAutoMovieViewerInspectorEdit.ISet
  | IAutoMovieViewerInspectorEdit.IItem;

/** The request's fields and the edits each takes. */
export namespace IAutoMovieViewerInspectorEdit {
  /** Every field of the request by its name, and its type. */
  export type IFields = Omit<
    IAutoMovieCapturePlanRequest,
    "inspection" | "budget"
  > & {
    [Key in keyof IInspection as `inspection.${Key}`]: IInspection[Key];
  } & {
    [Key in keyof IBudget as `budget.${Key}`]: IBudget[Key];
  };

  /** Name of a field, such as `subject` or `inspection.hide`. */
  export type Field = keyof IFields;

  /** Name of a field that holds a list. */
  export type ListField = {
    [Name in Field]-?: NonNullable<IFields[Name]> extends readonly unknown[]
      ? Name
      : never;
  }[Field];

  /** Set one field to a value of its type. */
  export type ISet = {
    [Name in Field]-?: {
      /** Discriminates a set field. */
      type: "set";

      /** The field. */
      field: Name;

      /** Its new value. */
      value: IFields[Name];
    };
  }[Field];

  /** Add an item to a list field, or remove it. */
  export type IItem = {
    [Name in ListField]-?: {
      /** What happens to the item. */
      type: "add" | "remove";

      /** The list field. */
      field: Name;

      /** The item. */
      item: IFields[Name] extends readonly (infer Item)[] ? Item : never;
    };
  }[ListField];

  type IInspection = IAutoMovieCapturePlanRequest["inspection"];
  type IBudget = IAutoMovieCapturePlanRequest["budget"];
}
