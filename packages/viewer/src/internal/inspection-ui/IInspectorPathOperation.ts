/**
 * Something a person does to a path of the subject: the request field it edits
 * and its words. A further operation is a further row, not further code.
 */
export type IInspectorPathOperation = {
  /** The column's heading. */
  readonly label: string;

  /** What a path with the operation is, for the count over the tree. */
  readonly state: string;
} & (
  | {
      /** The path is in a pattern list or not. */
      readonly kind: "switch";

      /** The pattern list. */
      readonly field:
        | "inspection.parts"
        | "inspection.hide"
        | "inspection.label"
        | "inspection.trail";
    }
  | {
      /** The path has a colour of its own or not. */
      readonly kind: "color";

      /** The list of colour overrides. */
      readonly field: "inspection.color";
    }
);
