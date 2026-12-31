import assert from "node:assert/strict";
import { channel } from "node:diagnostics_channel";

import { markSites } from "./markSites.ts";

/** Expose the fixture only to this in-memory bundle. Count actual blends and loft reuse only with stacks. */
export function constructionSources(profile: boolean) {
  const root = "packages/geometry/src/internal/loft-solid/";
  const arrange = root + "arrangeLoftNodes.ts";
  const create = root + "createLoftSolids.ts";
  const marked = new Set<string>();
  const name = "automovie.benchmark.lofts";
  function instrument(file: string, source: string): string {
    if (file === "packages/human/src/index.ts")
      return source + '\nexport { profileHumanConstruction } from "./executable/profileHumanConstruction";\n'
        + 'export { inspectHumanStageMesh } from "./internal/test/stage-witness/inspectHumanStageMesh";\n';
    if (!profile || (file !== arrange && file !== create)) return source;
    const code = markSites(source);
    assert(!marked.has(file) && !code.has("loftProbe"), "Repeated loft source " + file);
    const error = "Missing or ambiguous loft site in " + file;
    if (file === arrange) {
      const blend = "assertLoftBlendDetail(detail);";
      code.replace(blend, blend + "\nloftProbe.publish(type);", error);
      const part = "return stands.map(";
      code.replace(part, "loftProbe.publish(stands.length);\n" + part, error);
    } else {
      const insert = "solids.set(sketch, solid);";
      code.replace(insert, insert + '\nloftProbe.publish("built");', error);
    }
    marked.add(file);
    return code.finish() + '\nimport * as loftChannel from "node:diagnostics_channel";\n' +
      'const loftProbe = loftChannel.channel("' + name + '");\n';
  }

  // Arrangement and lazy realization may happen in different readers. Count
  // the actual insertions over one synchronous construction, including reuse.
  function measure<T>(build: () => T) {
    assert(marked.has(arrange) && marked.has(create), "Missing loft sources");
    const counts = { union: 0, difference: 0, parts: 0, placements: 0, built: 0 };
    const events = channel(name);
    function count(event: unknown): void {
      if (typeof event === "number") {
        ++counts.parts;
        counts.placements += event;
      } else if (event === "union" || event === "difference" || event === "built")
        ++counts[event];
    }
    events.subscribe(count);
    try {
      return { value: build(), counts };
    } finally {
      events.unsubscribe(count);
    }
  }
  return Object.assign(instrument, { measure });
}
