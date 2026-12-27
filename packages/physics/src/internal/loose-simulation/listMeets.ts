import type { ILooseCase } from "./ILooseCase";
import type { ILooseMeet } from "./ILooseMeet";
import type { ILooseRule } from "./ILooseRule";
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
  { props: { contacts }, solids, carriers, rigids, joints }: ILooseCase,
  second: number,
): readonly ILooseMeet[] {
  const meets: ILooseMeet[] = [];
  const roots: readonly number[] = rigids.map((_, rigid) =>
    findRoot({ joints }, rigid),
  );
  for (const [a, { part, solid, material, rigid }] of solids.entries()) {
    if (rigid < 0) continue;
    for (const [b, other] of solids.entries()) {
      // Two solids that both move stand in the list once.
      if (other.rigid === rigid || (other.rigid >= 0 && b < a)) continue;
      const rule: ILooseRule = readLooseRule(
        contacts,
        { ...part, solids: [solid.id] },
        { ...other.part, solids: [other.solid.id] },
        material,
        other.material,
        second,
      );
      if (
        (rule.kind === "passes" &&
        rule.resists === 0) ||
        (rule.still === 0 &&
        other.rigid < 0)
      )
        continue;
      const joined: boolean = (other.part.body === rigids[rigid].body &&
        roots[rigid] === (other.rigid < 0 ? -1 : roots[other.rigid])) || joints.some((
        { child, parent, mover, off },
      ) => off === null && (other.rigid < 0
        ? child === rigid && parent < 0 && mover === carriers[b]
        : (child === rigid && parent === other.rigid) || (child === other.rigid && parent === rigid)));
      if (joined && rule.statement < 0) continue;
      meets.push({ a, b, rule });
    }
  }
  return meets;
}
