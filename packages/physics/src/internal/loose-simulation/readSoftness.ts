import type { IAutoMovieRigMaterial } from "@automovie/interface";

import type { ILooseLayer } from "./ILooseLayer";
import type { ILooseRule } from "./ILooseRule";
import type { ILooseSide } from "./ILooseSide";

/** What of a rule tells how both give way. */
type ISoftness = Pick<ILooseRule, "give" | "layers" | "sides">;

/**
 * Read by how much both materials give way.
 *
 * Beside a measured layer an unknown side counts as firm, because the layer gives far more
 * than what nobody measured.
 *
 * @param stated Whether somebody stated what the pair loses, so that no material tells it.
 */
export function readSoftness(
  first: IAutoMovieRigMaterial | null,
  second: IAutoMovieRigMaterial | null,
  stated: boolean,
): ISoftness {
  function sideOf(material: IAutoMovieRigMaterial | null): ILooseSide {
    return {
      compliance: material?.compliance ?? 0,
      most: material?.maximumCompression ?? Infinity,
      damping: stated ? null : (material?.damping ?? null),
    };
  }
  const sides: readonly [ILooseSide, ILooseSide] = [
    sideOf(first),
    sideOf(second),
  ];
  const layers: readonly ILooseLayer[] = [first?.pressed, second?.pressed].flatMap(
    (pressed, side): ILooseLayer[] => (pressed
      ? [{ side: side === 0 ? 0 : 1, pressed }]
      : []),
  );
  if (layers.length > 0)
    return { give: (first?.compliance ?? 0) + (second?.compliance ?? 0) || null, layers, sides };
  return {
    give: first?.compliance === undefined || second?.compliance === undefined
      ? null
      : first.compliance + second.compliance || null,
    layers,
    sides,
  };
}
