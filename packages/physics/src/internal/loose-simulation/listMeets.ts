import type { ILooseCase } from "./ILooseCase";
import type { ILooseMeet } from "./ILooseMeet";
import type { ILooseRule } from "./ILooseRule";
import type { ILooseRuleCache } from "./ILooseRuleCache";
import { findRoot } from "./findRoot";
import { readLooseRule } from "./readLooseRule";

/**
 * List every solid of a rigid body with every other one that it may meet at a second.
 *
 * Links of one body and both sides of a joint pass each other unless a statement names them,
 * because their solids overlap at the joint by design. A link that came off is no longer one of them, and neither
 * is what hangs on it.
 */
export function listMeets(
  one: ILooseCase,
  second: number,
  before?: ILooseCase,
  ruleCache?: ILooseRuleCache,
): readonly ILooseMeet[] {
  const { props: { contacts }, solids } = one;
  if (solids.length < 2) return [];
  const meets: ILooseMeet[] = [];
  const together = joinedPairs(one);
  const formerly = before && joinedPairs(before);
  for (const [a, { part, solid, rigid }] of solids.entries()) {
    if (rigid < 0 || one.links?.links[a]?.solids.length === 0) continue;
    for (const [b, other] of solids.entries()) {
      // Two solids that both move stand in the list once.
      if (other.rigid === rigid || (other.rigid >= 0 && b < a)) continue;
      one.work?.debit("operations");
      if (one.links?.links[b]?.solids.length === 0) continue;
      const joined = together(rigid, b);
      if (formerly) {
        if (joined || !formerly(rigid, b)) continue;
      } else if (joined && contacts.length === 0) continue;
      const rule: ILooseRule = readLooseRule(
        contacts,
        { ...part, solids: [solid.id] },
        { ...other.part, solids: [other.solid.id] },
        solids[a].material,
        other.material,
        second,
        ruleCache,
      );
      if (
        (rule.kind === "passes" &&
        rule.resists === 0) ||
        (rule.still === 0 &&
        other.rigid < 0)
      )
        continue;
      // A named rule already counted before a joint came off.
      if (formerly ? rule.statement >= 0 : joined && rule.statement < 0) continue;
      meets.push({ a, b, rule });
    }
  }
  return meets;
}

/** Match the root of the branch or the two immediate ends of a live joint. */
function joinedPairs(one: ILooseCase): (rigid: number, solid: number) => boolean {
  const { rigids, solids, carriers } = one;
  const { byChild, root } = findRoot(one);
  return (rigid, solid) => {
    const { part, rigid: other } = solids[solid];
    if (part.body === rigids[rigid].body && root(rigid) === (other < 0 ? -1 : root(other))) return true;
    const joint = byChild[rigid];
    if (other < 0)
      return joint?.off === null && joint.parent < 0 && joint.mover === carriers[solid];
    const opposite = byChild[other];
    return (joint?.off === null && joint.parent === other)
      || (opposite?.off === null && opposite.parent === rigid);
  };
}
