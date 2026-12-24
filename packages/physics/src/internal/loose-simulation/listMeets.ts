import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { ILooseCase } from "./ILooseCase";
import type { ILooseMeet } from "./ILooseMeet";
import { readLooseRule } from "./readLooseRule";

/**
 * List every solid of a rigid body with every other one that it may meet at a second.
 *
 * Links of one body and both sides of a joint pass each other unless a statement names them,
 * because their solids overlap at the joint by design.
 */
export function listMeets({ props: { contacts }, solids, carriers, rigids, joints }: ILooseCase, second: number): IAutoMovieStagingResult<readonly ILooseMeet[]> {
  const meets: ILooseMeet[] = [];
  for (const [a, { part, material, rigid }] of solids.entries()) {
    if (rigid < 0) continue;
    for (const [b, other] of solids.entries()) {
      // Two solids that both move stand in the list once.
      if (other.rigid === rigid || (other.rigid >= 0 && b < a)) continue;
      const read = readLooseRule(contacts, part, other.part, material, other.material, second);
      if (!read.success) return read;
      const rule = read.value;
      if (rule.kind === "passes" && rule.resists === 0) continue;
      const joined: boolean = other.part.body === rigids[rigid].body || joints.some(({ child, parent, mover }) => (other.rigid < 0
        ? child === rigid && parent < 0 && mover === carriers[b]
        : (child === rigid && parent === other.rigid) || (child === other.rigid && parent === rigid)));
      if (joined && rule.statement < 0) continue;
      meets.push({ a, b, rule });
    }
  }
  return { success: true, value: meets };
}
