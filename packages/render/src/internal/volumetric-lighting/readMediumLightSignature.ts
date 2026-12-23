import type { IMediumLight } from "./IMediumLight";

/**
 * The key a march program is compiled for: each light's kind and shadow kind,
 * in light order, since `buildMediumShader` unrolls one loop body per light
 * and samples each shadow by its kind.
 */
export function readMediumLightSignature(
  lights: readonly IMediumLight[],
): string {
  return lights
    .map(
      (light: IMediumLight): string =>
        `${light.kind.type}:${light.shadow?.kind ?? "none"}`,
    )
    .join(",");
}
