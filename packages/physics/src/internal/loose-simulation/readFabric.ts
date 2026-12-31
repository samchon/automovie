import type { IAutoMovieRigLooseSheet } from "@automovie/interface";

import type { ILooseFabric } from "./ILooseFabric";

/** Greatest share by which even matter draws in across a stretch when it keeps its volume. */
const FULL: number = 1 / 2;

/**
 * Read the matter of one triangle that the rig declares: that of its run where one has it, else that of the
 * sheet.
 *
 * Matter that is alike in all directions has two numbers of its own. So its shear follows from its
 * stretch and from the share by which it draws in, which lies between nothing and a half. A shear that
 * asks for another share gets the nearest one.
 *
 * @param cell Number of the triangle in the rig.
 * @param run Its known panel, or `null` for the fabric outside all panels.
 */
export function readFabric(
  sheet: IAutoMovieRigLooseSheet,
  cell: number,
  run: IAutoMovieRigLooseSheet.IPanel | null = sheet.panels?.find(
    ({ from, count }) => cell >= from && cell < from + count,
  ) ?? null,
): ILooseFabric {
  const stretch: number | null = run?.stretch !== undefined
    ? run.stretch
    : sheet.stretch;
  const stated: number | null | undefined = run?.across !== undefined
    ? run.across
    : sheet.across;
  const shear: number | null = run?.shear !== undefined
    ? run.shear
    : sheet.shear;
  const own = {
    material: run?.material ?? sheet.material,
    ...(run?.friction !== undefined && { friction: run.friction }),
    retardation: run?.retardation ?? sheet.retardation ?? 0,
    thickness: run?.thickness ?? sheet.thickness,
    density: run?.density ?? sheet.density,
    bend: run?.bend ?? sheet.bend,
    stretch,
  };
  // Fixing both lengths and their angle fixes the metric in every direction.
  // Project these three constraints together even when a warp was supplied.
  if (stretch === null && (stated === null || stated === undefined) && shear === null)
    return { ...own, across: null, shear: null, contraction: 0 };
  if (sheet.thread !== undefined || stated !== undefined)
    return { ...own, across: stated === undefined ? stretch : stated, shear, contraction: null };
  if (stretch === null)
    return { ...own, across: null, shear: null, contraction: 0 };
  const contraction: number = shear === null
    ? 0
    : Math.min(FULL, Math.max(0, stretch / (2 * shear) - 1));
  return {
    ...own,
    across: stretch,
    shear: stretch / (2 * (1 + contraction)),
    contraction,
  };
}
