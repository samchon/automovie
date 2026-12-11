import { createHumanMotionAbort } from "../../human-refusal-diagnostics/humanMotionAbort";

/** Keep explicit grips off domain anchors and model cord ends. */
export function admitMaterialParticle(
  particle: number,
  count: number,
  first: number,
  reserved: ReadonlySet<number>,
): void {
  if (
    !Number.isInteger(particle) ||
    particle < first ||
    particle >= count - first ||
    reserved.has(particle)
  )
    throw createHumanMotionAbort({
      structural: !Number.isFinite(particle),
      kind: "parameter",
      axis: "particle",
      value: particle,
      reason: "the particle is outside the soft domain or reserved for an authored attachment",
      fix: "select a free material particle instead of a fixed anchor or cord endpoint",
    });
}
