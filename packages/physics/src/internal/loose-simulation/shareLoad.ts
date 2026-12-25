import type { ILooseCase } from "./ILooseCase";
import type { ILooseLoad } from "./ILooseLoad";
import type { ILooseMeet } from "./ILooseMeet";

/**
 * Give both sides of a touch what they receive. A side that does not answer receives nothing.
 *
 * @param load What the first side receives. The second one gets the opposite.
 */
export function shareLoad(
  { solids, carriers }: Pick<ILooseCase, "solids" | "carriers">,
  { a, b, rule: { statement, still } }: ILooseMeet,
  { force: [x, y, z], moment: [u, v, w] = [
    0, 0, 0,
  ], point }: Pick<ILooseLoad, "force" | "moment" | "point">,
): readonly ILooseLoad[] {
  return [
    ...(still === 0 ? [] : [{ statement, mover: carriers[a], rigid: solids[a].rigid, force: [x, y, z], moment: [u, v, w], point } as const]),
    ...(still === 1 ? [] : [{ statement, mover: carriers[b], rigid: solids[b].rigid, force: [-x, -y, -z], moment: [-u, -v, -w], point } as const]),
  ];
}
