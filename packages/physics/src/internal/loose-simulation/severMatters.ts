import type { ILooseCase } from "./ILooseCase";
import type { ILooseCut } from "./ILooseCut";
import type { ILooseSevered } from "./ILooseSevered";
import type { ILooseState } from "./ILooseState";
import { SAME } from "./SAME";
import { changeMesh } from "./changeMesh";
import { severMesh } from "./severMesh";

/**
 * Lay cuts into some parts and part them along everything whose second has come.
 *
 * @param cuts Those of each matter.
 * @returns `null` when nothing changes.
 */
export function severMatters(
  given: ILooseCase,
  from: ILooseState,
  cuts: readonly (readonly ILooseCut[])[],
  second: number,
): ILooseSevered | null {
  // A cut that no known second begins opens within rounding of it.
  const severed = given.matters.map(
    (matter, number) => (cuts[number].length > 0 || matter.mesh.sides.length > 0
      ? severMesh(matter, cuts[number], second + SAME)
      : null),
  );
  if (severed.every((own) => own === null)) return null;
  const changes = severed.map((own) => own?.change ?? null);
  const { one, state, growth } = changeMesh(given, from, changes, second);
  return {
    one,
    state,
    growth,
    changes,
    cuts: severed.flatMap((own, matter) =>
      (own?.parted ?? []).map(({ statement, point }) => {
        const at: number = 3 * (one.matters[matter].first + point);
        return {
          second,
          matter,
          statement,
          place: [state.places[at], state.places[at + 1], state.places[at + 2]] as const,
        };
      }),
    ),
  };
}
