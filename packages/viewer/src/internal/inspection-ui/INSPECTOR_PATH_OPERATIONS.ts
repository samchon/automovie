import type { IInspectorPathOperation } from "./IInspectorPathOperation";

/** The operations on a path, in column order. */
export const INSPECTOR_PATH_OPERATIONS: readonly IInspectorPathOperation[] = [
  {
    ...{ label: "Select", state: "selected" },
    kind: "switch",
    field: "inspection.parts",
  },
  {
    ...{ label: "Hide", state: "hidden" },
    kind: "switch",
    field: "inspection.hide",
  },
  {
    ...{ label: "Label", state: "labelled" },
    kind: "switch",
    field: "inspection.label",
  },
  {
    ...{ label: "Trail", state: "trailed" },
    kind: "switch",
    field: "inspection.trail",
  },
  {
    ...{ label: "Colour", state: "coloured" },
    kind: "color",
    field: "inspection.color",
  },
];
