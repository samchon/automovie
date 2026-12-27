import type { IAutoMovieStagedMotion } from "@automovie/interface";

import type { IPassingSolid } from "./IPassingSolid";

/** List the solids of all links of a motion that count. */
export function listPassingSolids(
  { bodies }: Pick<IAutoMovieStagedMotion, "bodies">,
  counts: (body: number, link: number) => boolean,
): readonly IPassingSolid[] {
  return bodies.flatMap(({ rig }, body): readonly IPassingSolid[] =>
    rig.links.flatMap(({ id }, link): readonly IPassingSolid[] =>
      counts(body, link)
        ? (rig.rig.links.find((one): boolean => one.id === id)?.solids ?? []).map(
            (solid): IPassingSolid => ({ body, link, solid }),
          )
        : [],
    ),
  );
}
