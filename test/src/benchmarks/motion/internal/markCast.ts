import assert from "node:assert/strict";

/**
 * Give V8 a distinct function for the direct checks and knot solves of a
 * correction. Other callers of the same solvers must not contribute. The
 * identity functions are present only in the bundle built for counting.
 */
export function markCast() {
  const root = "packages/kinematics/src/internal/";
  const files = new Set<string>();
  let renewals: boolean | undefined;
  function instrument(file: string, source: string): string {
    if (!file.startsWith(root)) return source;
    const relative = file.slice(root.length);
    const mark = (name: string, text: string): string => {
      assert(!source.includes(name), `Already marked ${file}`);
      files.add(file);
      return `${text}\nfunction ${name}(value) { return value; }\n`;
    };
    const calls = (callee: string, name: string, expected: number): string => {
      const site = `= ${callee}(`;
      assert.equal(
        source.split(site).length - 1,
        expected,
        `Unexpected ${callee} sites in ${file}`,
      );
      assert.equal(
        source.split(`${callee}(`).length - 1,
        expected,
        `Other ${callee} sites in ${file}`,
      );
      return mark(name, source.replaceAll(site, `= ${name}(${callee})(`));
    };
    switch (relative) {
      case "span-correcting/correctSpans.ts":
        return calls("checkMovement", "castCheck", 1);
      case "span-correcting/solveSpan.ts":
        return calls("solveSecond", "castKnot", 2);
      case "leg-solving/runRounds.ts": {
        const renew = "if (best.isRenewed !== true) ++rounds;";
        assert.equal(
          source.split("++rounds;").length,
          2,
          `Unexpected repair counter in ${file}`,
        );
        renewals = source.includes(renew);
        if (!renewals) {
          // Before renewed rounds existed, every round after the first cost a repair.
          assert(
            /^\s*\+\+rounds;\s*$/mu.test(source) && !source.includes("isRenewed"),
            `Unknown repair rule in ${file}`,
          );
          files.add(file);
          return source;
        }
        return mark(
          "castRenewal",
          source.replace(renew, renew + " else rounds = castRenewal(rounds);"),
        );
      }
      default:
        return source;
    }
  }
  return {
    instrument,
    finish() {
      assert.equal(files.size, 3, "Missing a correction or repair source");
      return { renewals };
    },
  };
}
