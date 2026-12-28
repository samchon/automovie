import type { ILooseCase } from "./ILooseCase";
import type { ILooseCross } from "./ILooseCross";
import type { ILooseRule } from "./ILooseRule";
import type { ILooseRuleCache } from "./ILooseRuleCache";
import type { ILooseWeave } from "./ILooseWeave";
import { prepareChains } from "./prepareChains";
import { readLooseRule } from "./readLooseRule";

/**
 * Prepare how cords meet each other, by the same rules as a cord and a solid. A cord meets itself only where a statement
 * names it on both sides, because this costs the most and is seldom seen.
 */
export function prepareWeave(
  one: Pick<ILooseCase, "props" | "cords" | "masses" | "pieces" | "lengths">,
  second: number,
  ruleCache?: ILooseRuleCache,
): ILooseWeave {
  const { props: { contacts }, cords } = one;
  const crosses: Map<number, ILooseCross> = new Map();
  for (const [first, a] of cords.entries())
    for (let other: number = first; other < cords.length; ++other) {
      const b = cords[other];
      const rule: ILooseRule = readLooseRule(
        contacts,
        a.part,
        b.part,
        a.materials[0].material,
        b.materials[0].material,
        second,
        ruleCache,
      );
      if (
        (rule.kind === "passes" && rule.resists === 0) ||
        (first === other && rule.statement < 0)
      )
        continue;
      crosses.set(first * cords.length + other, {
        first,
        second: other,
        near: a.radius + b.radius,
        rule,
      });
    }
  return {
    chains: prepareChains(one),
    crosses,
    treeCache: {
      nearCount: -1,
      nearBoxes: new Float64Array(0),
      nearTree: null,
      crossCount: -1,
      crossBoxes: new Float64Array(0),
      crossTree: null,
    },
  };
}
