import { AutoMovieMotionHumanGrammar } from "@automovie/motions";

import type { IMotionReference } from "../structures/IMotionReference";
import { MotionInventory } from "@automovie/gallery/compute";

/** The website's prepared action inventory and the package's grammar. */
export namespace MotionReference {
  export function read(): IMotionReference {
    const byFamily: Map<string, IMotionReference.IRow[]> = new Map();
    for (const { name, family, source } of MotionInventory.templates.values()) {
      const rows: IMotionReference.IRow[] = byFamily.get(family) ?? [];
      rows.push({
        name,
        expression: source.expression,
        namespace: source.public ? source.expression.split(".")[0]! : null,
      });
      byFamily.set(family, rows);
    }
    const actions: IMotionReference.IRow[] = byFamily.get("actions") ?? [];
    byFamily.delete("actions");
    return {
      actions,
      families: Array.from(byFamily, ([name, rows]) => ({ name, rows })),
      grammar: AutoMovieMotionHumanGrammar,
    };
  }
}
