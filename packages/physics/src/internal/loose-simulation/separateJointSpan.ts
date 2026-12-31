import type { IJointSwing } from "./IJointSwing";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseCoupling } from "./ILooseCoupling";
import type { ILooseSpan } from "./ILooseSpan";
import type { ILooseSystem } from "./ILooseSystem";
import { keepElimination } from "./keepElimination";
import { prepareSystem } from "./prepareSystem";

/**
 * Keep global state indices while omitting the independent blocks. The full
 * span still owns the mesh watch and is restored before the next frame.
 * Cord links, breaks and cuts already excluded by prepareJointLeaves cannot
 * change the layout during this frame.
 */
export function separateJointSpan(
  one: ILooseCase,
  span: ILooseSpan,
  swings: ReadonlyMap<number, IJointSwing>,
): ILooseSpan {
  const acts: readonly boolean[] = span.system.holds.map((node) => node >= 0);
  const separate: ReadonlySet<number> = new Set(swings.keys());
  // A changed active set needs fresh row buffers. Keep its elimination
  // order under the same request limit as the full systems.
  const { trees } = one;
  const prefix: string = "reduced:" + [...separate].join(",");
  function arrangeRows(couplings: readonly ILooseCoupling[]): ILooseSystem {
    const key: string = prefix + "/" + couplings.map(({ rigids }) => rigids.join(",")).join(";");
    return prepareSystem(one, acts, couplings, trees
      ? (sizes, conditions, joints) => keepElimination(trees.layouts, key, sizes, conditions, joints, one.storage)
      : undefined, separate);
  }
  const system: ILooseSystem = arrangeRows([]);
  let last: readonly ILooseCoupling[] = [];
  let layout: ILooseSystem = system;
  return {
    ...span,
    system,
    release() {
      if (layout !== system) layout.release?.();
      system.release?.();
    },
    outside: span.outside.map((reader, rigid) => separate.has(rigid) ? null : reader),
    arrange(couplings) {
      if (!couplings.length) return system;
      // Without cords listCouplings can only supply rigid pairs. Compare
      // them directly instead of assembling both the full and reduced solve.
      if (couplings.length === last.length && couplings.every(({ rigids }, i) =>
        rigids[0] === last[i].rigids[0] && rigids[1] === last[i].rigids[1],
      )) return layout;
      if (layout !== system) layout.release?.();
      last = couplings;
      layout = arrangeRows(couplings);
      return layout;
    },
  };
}
