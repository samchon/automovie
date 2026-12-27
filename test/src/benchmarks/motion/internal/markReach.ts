import assert from "node:assert/strict";

import { REACH_CHANNEL } from "./REACH_CHANNEL.ts";

/**
 * Count the correction at a target separately from the replay that only fits its rates.
 * The old glass fixture comes from the trial folder just before it left the compiler.
 * All four probes live only in the in-memory bundle used for the counts.
 */
export function markReach() {
  const root = "packages/kinematics/src/internal/";
  const files = new Set<string>();
  function instrument(file: string, source: string): string {
    const note = (fields: string) => `reachProbe.publish({ ${fields} });`;
    const before = (site: string, fields: string) => {
      assert.equal(
        source.split(site).length,
        2,
        `Unexpected reach site in ${file}`,
      );
      return source.replace(site, () => note(fields) + "\n" + site);
    };
    let marked: string;
    switch (file) {
      case "packages/compiler/src/index.ts":
        files.add(file);
        return source +
          '\nexport { createPersonGlass } from "./internal/test/trial/createPersonGlass";\n';
      case root + "span-correcting/solveSpan.ts": {
        assert.equal(
          source.split("solveSecond(").length,
          3,
          "Unexpected correction sites",
        );
        const sites = /const (rated|knot): IAutoMovieStagingResult<ISolvedKnot> = solveSecond\(/gu;
        const kinds = Array.from(source.matchAll(sites), (one) => one[1]);
        assert.deepEqual(kinds, ["rated", "knot"]);
        marked = source.replace(sites, (site, kind: string) =>
          note(`kind: "${kind}", second, target: target !== undefined`) + "\n" + site);
        break;
      }
      case root + "target-solving/poseTarget.ts":
        marked = before("return {\n    success: true,\n    value: laid.length === 0".replaceAll("\n", source.includes("\r\n") ? "\r\n" : "\n"),
          'kind: "target", second, stated, near: last.near, pose: last.knot.pose, laid, open');
        break;
      case root + "joint-keeping/takeOver.ts":
        marked =
          before("const { until, faded } = change;", 'kind: "fade", second, body, freedom, until: change.until');
        break;
      default:
        return source;
    }
    assert(!source.includes("reachProbe"), `Already marked ${file}`);
    files.add(file);
    return marked +
      `\nimport { channel as reachChannel } from "node:diagnostics_channel";\nconst reachProbe = reachChannel("${REACH_CHANNEL}");\n`;
  }
  return {
    instrument,
    finish() {
      assert.equal(files.size, 4, "Missing reach probe source");
      return { reach: true };
    },
  };
}
