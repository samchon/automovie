import assert from "node:assert/strict";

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
    assert(!files.has(name) && !contents.includes("touchProbe"), "Duplicate contact source " + file);
    files.add(name);
    let source = contents.replaceAll("\r\n", "\n");
    const tick = (key: string) => 'touchProbe.publish({ name: "touch.' + key + '" })';
    function mark(text: string, replacement: string): void {
      assert.equal(source.split(text).length, 2, "Missing or repeated contact site " + text);
      source = source.replace(text, () => replacement);
    }
    const tally = (text: string, key: string): void => mark(text, tick(key) + ";\n" + text);
    if (name === "surfaceInterval.ts") tally("const a: IAutoMovieRigidTransform = first.place(time);", "gaps");
    else if (name === "clearSurfaceSpan.ts") tally("const dt: number = up(to - from);", "sweptProofs");
    else if (source.includes("if (missesPace(")) {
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
    return source + '\nimport { channel as touchChannel } from "node:diagnostics_channel";\n' +
      'const touchProbe = touchChannel("automovie.benchmark.owner");\n';
  }
  return {
    instrument,
    finish() {
      for (const name of ["firstTouch.ts", ...(isSplit ? ["surfaceInterval.ts", "clearSurfaceSpan.ts"] : [])])
        assert(files.has(name), "Missing contact source " + name);
      return { touch: true };
    },
  };
}
