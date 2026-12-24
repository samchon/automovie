import type { IMediumLight } from "./IMediumLight";

/**
 * The key a march program is compiled for: each light's kind, shadow kind and
 * count of shadow views beyond one, in light order, since `buildMediumShader` unrolls one loop body per light
 * and samples each shadow by its kind.
 */
export function readMediumLightSignature(
  lights: readonly IMediumLight[],
): string {
  return lights
    .map(
      (light: IMediumLight): string =>
        `${light.kind.type}:${light.shadow === null ? "none" : `${light.shadow.kind}${light.shadow.views.length > 1 ? light.shadow.views.length : ""}`}`,
    )
    .join(",");
}
