import assert from "node:assert/strict";

import { markSites } from "./markSites.ts";

/**
 * Count the work of the search for a first contact, only in counted bundles.
 *
 * `touch.pairs` counts the pairs of solids, and `touch.gaps` the seconds at which the gap of a
 * pair is read. The version that takes spans apart first also tells its spans, those excluded
 * without a gap, those solved in closed form, those that it walks, and the swept proofs.
 */
export function markTouch() {
  const root = "packages/geometry/src/internal/solid-travel/";
  const files = new Set<string>();
  let isSplit = false;
  function instrument(file: string, contents: string): string {
    const name = file.slice(root.length);
    if (!file.startsWith(root) || !["firstTouch.ts", "surfaceInterval.ts", "clearSurfaceSpan.ts"].includes(name))
      return contents;
    const code = markSites(contents);
    assert(!files.has(name) && !code.has("touchProbe"), "Duplicate contact source " + file);
    const tick = (key: string) => 'touchProbe.publish({ name: "touch.' + key + '" })';
    function mark(text: string, replacement: string): void {
      code.replace(text, replacement, "Missing or repeated contact site " + text);
    }
    const tally = (text: string, key: string): void => mark(text, tick(key) + ";\n" + text);
    if (name === "surfaceInterval.ts") tally("const a: IAutoMovieRigidTransform = first.place(time);", "gaps");
    else if (name === "clearSurfaceSpan.ts") tally("const dt: number = up(to - from);", "sweptProofs");
    else if (code.has("if (missesPace(")) {
      assert(!code.has("let time: number = mover!.start;"), "Mixed contact searches");
      isSplit = true;
      tally("let start: number = mover.start;", "pairs");
      tally("const a: number = mover.passed(start);", "spans");
      tally("if (until === end) break;\n            start = until;\n            continue;", "excludedSpans");
      mark(": exact;", ": (" + tick("closedForms") + ", exact);");
      mark("? surfaceEntry(", "? (" + tick("walkedSpans") + ", surfaceEntry)(");
    } else {
      tally("let time: number = mover!.start;", "pairs");
      tally("let next: number = until;", "gaps");
    }
    files.add(name);
    return code.finish() + '\nimport { channel as touchChannel } from "node:diagnostics_channel";\n' +
      'const touchProbe = touchChannel("automovie.benchmark.owner");\n';
  }
  return {
    instrument,
    finish() {
      for (const name of ["firstTouch.ts", ...(isSplit ? ["surfaceInterval.ts", "clearSurfaceSpan.ts"] : [])])
        assert(files.has(name), "Missing contact source " + name);
      assert(isSplit || files.size === 1, "Mixed contact sources");
      return { touch: true };
    },
  };
}
