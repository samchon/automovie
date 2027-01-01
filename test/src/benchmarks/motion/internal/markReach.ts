import assert from "node:assert/strict";

import { REACH_CHANNEL } from "./REACH_CHANNEL.ts";
import { landingSolve } from "./landingSolve.ts";
import { markSites } from "./markSites.ts";

/**
 * Count the correction at a target separately from the replay that only fits its rates.
 * The old glass fixture comes from the trial folder just before it left the compiler.
 * All four probes live only in the in-memory bundle used for the counts.
 */
export function markReach() {
  const root = "packages/kinematics/src/internal/";
  const files = new Set<string>();
  function instrument(file: string, source: string): string {
    assert(!files.has(file), "Duplicate reach source " + file);
    if (file === "packages/compiler/src/index.ts") {
      assert(!markSites(source).has("createPersonGlass"), "Duplicate glass fixture");
      files.add(file);
      return source +
        '\nexport { createPersonGlass } from "./internal/test/trial/createPersonGlass";\n';
    }
    if (file !== root + "span-correcting/solveSpan.ts" &&
        file !== root + "target-solving/poseTarget.ts" &&
        file !== root + "joint-keeping/takeOver.ts") return source;
    const code = markSites(source);
    assert(!code.has("reachProbe"), "Already marked " + file);
    const before = (site: string, fields: string): number =>
      code.replace(site, "reachProbe.publish({ " + fields + " });\n" + site,
        "Unexpected reach site in " + file);
    if (file === root + "span-correcting/solveSpan.ts") {
      const landing = landingSolve(code);
      assert.equal(code.find("solveSecond(").length, landing ? (landing.includes("...reading") ? 4 : 3) : 3, "Unexpected correction sites");
      if (landing) before(landing, 'kind: "rated", second, target: targetAt.has(second)');
      const [rated, knot] = ["rated", "knot"].map((kind) =>
        before("const " + kind + ": IAutoMovieStagingResult<ISolvedKnot> = solveSecond(",
          'kind: "' + kind + '", second, target: target !== undefined'));
      assert(rated! < knot!, "Reversed correction sites");
    } else if (file === root + "target-solving/poseTarget.ts")
      before("return {\n    success: true,\n    value: laid.length === 0",
        'kind: "target", second, stated, near: last.near, pose: last.knot.pose, laid, open');
    else
      before("const { until, faded } = change;", 'kind: "fade", second, body, freedom, until: change.until');
    files.add(file);
    return code.finish() +
      `\nimport * as reachChannel from "node:diagnostics_channel";\nconst reachProbe = reachChannel.channel("${REACH_CHANNEL}");\n`;
  }
  return {
    instrument,
    finish() {
      assert.equal(files.size, 4, "Missing reach probe source");
      return { reach: true };
    },
  };
}
