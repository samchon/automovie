import type { IAutoMovieConstraintError } from "@automovie/interface";

/** Tell that the focus of a view frames nothing, so that the view frames all that is drawn. */
export function describeMissedFocus(view: string): IAutoMovieConstraintError {
  return {
    domain: "constraint",
    kind: "coverage",
    severity: "error",
    path: "$input.view",
    value: view,
    expected: "A focus on something drawn or on a flagged mark",
    reason: `The focus of the view "${view}" matches nothing drawn, so the view frames all that is drawn.`,
    fix: "Name the path of a drawn object or mark, or leave the focus out.",
  };
}
