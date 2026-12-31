import type { IAutoMovieStagedCurve } from "@automovie/interface";

import { isFixedCurve } from "../influence/isFixedCurve";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseMeshSpan } from "./ILooseMeshSpan";
import type { ILooseRule } from "./ILooseRule";
import type { ILooseSwept } from "./ILooseSwept";
import { isSoft } from "./isSoft";

/**
 * Name what keeps the rest of a single sheet from being sought as the least of its potential.
 *
 * The potential knows stretch, shear, bend, weight, points that something still carries, and holds and firm contacts that
 * last. Whatever else acts on the sheet is known to steps of time alone.
 *
 * @param start Second at which everything stands.
 * @param longest Seconds that it gets to settle.
 * @returns The first thing found that the potential does not tell, or `null` when it tells everything.
 */
export function nameRestHindrance(
  { props, meshes, masses, holds, rigids, movers, laws, pushes }: ILooseCase,
  span: ILooseMeshSpan,
  { glues, lips, wear }: ILooseSwept,
  start: number,
  longest: number,
): string | null {
  if (props.changes.length) return "a change of the cloth";
  if (props.supports?.some(({ during, closes = 0 }) =>
    during.start + closes <= start && start < during.end)) return "a fitted sheet support";
  if (props.laws.length || laws.length || pushes.length)
    return "a law beside its weight";
  if (rigids.length) return "a body that is moved with it";
  if (span.holds.length + span.pins.length !== holds.length)
    return "a hold that does not act on its points alone";
  if (span.passes.size) return "sheets that may pass through each other";
  if (glues.length || lips.length || wear.some((value) => value !== 0))
    return "a place that sticks, has opened or is worn";
  if (
    props.bodies.some(({ shape, moves, pieces }) => shape.length || moves?.length || !pieces ||
      !still(pieces.place) || !still(pieces.attitude) || pieces.coordinates.length) ||
    movers.some(({ move }) => !still(move.place) || !still(move.attitude))
  )
    return "a body that moves";
  if (
    props.contacts.some(({ breaks, during }) => breaks !== null || during.start > start || during.end < start + longest)
  )
    return "a contact that breaks or does not last";
  if (
    [...span.walls.values(), ...span.crosses.values()].some((row) =>
      !firm(row.rule) || row.runs?.some(({ rule }) => !firm(rule)))
  )
    return "a contact that gives way or sticks";
  const { sheet, fabrics } = meshes!.sheets[0]!;
  const { breaks, weaker, yields, pressure, carries } = sheet.sheet;
  if (breaks !== undefined || weaker || yields !== undefined || pressure || carries)
    return "a cloth that tears, yields, holds a pressure or carries something";
  if (sheet.areas.some((area) => area <= 0) || masses.some((mass) => mass <= 0))
    return "a part of the cloth without an area or a mass";
  if (
    fabrics.some(({ stretch, across, shear, contraction }) =>
      contraction !== null || stretch === null || across === null || shear === null)
  )
    return "a fabric that does not stretch, or draws in across its stretch";
  return null;
}

function still(curve: IAutoMovieStagedCurve | null): boolean {
  return curve !== null && isFixedCurve(curve);
}

function firm(rule: ILooseRule): boolean {
  return rule.kind === "meets" && rule.breaks === null && !isSoft(rule);
}
