import assert from "node:assert/strict";

import { landingSolve } from "./landingSolve.ts";
import { markSites } from "./markSites.ts";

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
    assert(!files.has(file), "Duplicate cast source " + file);
    const calls = (callee: string, name: string): string => {
      const code = markSites(source);
      const landing = callee === "solveSecond" ? landingSolve(code) : undefined;
      const expected = callee === "checkMovement"
        ? code.has("const full = checkMovement(") ? 2 : 1
        : landing?.includes("...reading") ? 4 : 3;
      assert(!code.has(name), "Already marked " + file);
      code.replace("= " + callee + "(", "= " + name + "(" + callee + ")(",
        "Unexpected " + callee + " sites in " + file, expected);
      assert.equal(code.find(callee + "(").length, expected, "Other " + callee + " sites in " + file);
      files.add(file);
      return code.finish() + "\nfunction " + name + "(value) { return value; }\n";
    };
    switch (relative) {
      case "span-correcting/correctSpans.ts":
        return calls("checkMovement", "castCheck");
      case "span-correcting/solveSpan.ts":
        return calls("solveSecond", "castKnot");
      case "leg-solving/runRounds.ts": {
        const renew = "if (best.isRenewed !== true) ++rounds;";
        const code = markSites(source);
        const increments = code.find("++rounds;");
        assert.equal(increments.length, 1, "Unexpected repair counter in " + file);
        assert(!code.has("castRenewal"), "Already marked " + file);
        const current = 'if (best.isRenewed === true) { props.debit?.("renewals", 1, unresolved); ++renewals; } else ++rounds;';
        const debit = code.has(current) ? current : current.replace(", 1, unresolved", "");
        renewals = code.has(renew) || code.has(debit);
        if (!renewals) {
          // The old unconditional increment must start a statement.
          const prior = increments[0]!.prior;
          assert((prior === undefined || prior === "{" || prior === "}" || prior === ";") &&
            !code.has("isRenewed"), "Unknown repair rule in " + file);
          files.add(file);
          return source;
        }
        if (code.has(debit))
          code.replace(debit, debit.replace("++renewals;", "++renewals; rounds = castRenewal(rounds);"),
            "Repeated renewal");
        else code.replace(renew, renew + " else rounds = castRenewal(rounds);", "Repeated renewal");
        files.add(file);
        return code.finish() + "\nfunction castRenewal(value) { return value; }\n";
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
