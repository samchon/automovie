import { AutoMovieFilmRenderShadow } from "@automovie/film";
import type {
  IAutoMovieRenderTextureTarget,
  IAutoMovieSceneShadows,
} from "@automovie/interface";
import type * as THREE from "three";

import type { IAutoMovieRenderShadowTextureHost } from "../../scene/lighting/IAutoMovieRenderShadowTextureHost";
import type { ILightKind } from "../light-kinds/ILightKind";
import { LIGHT_KINDS } from "../light-kinds/LIGHT_KINDS";
import { readSceneRenderTarget } from "../material-textures/readSceneRenderTarget";
import type { IShadowTextureTargetRecord } from "./IShadowTextureTargetRecord";
import { guardShadowRetirement } from "./guardShadowRetirement";
import { matchesShadowTextureProfile } from "./matchesShadowTextureProfile";
import { planShadowTextureTarget } from "./planShadowTextureTarget";
import { SHADOW_FILTERS } from "./SHADOW_FILTERS";
import { SHADOW_TYPES } from "./SHADOW_TYPES";
import { readShadowLightSource } from "./readShadowLightSource";

/**
 * Describe retained light targets and required native shadow factory bounds.
 * Hidden and noncasting lights keep their actual retained map/blur rows. An
 * enabled caster whose next factory differs also supplies a distinct planned
 * row; this conservative phase union is neither an observed GLuint count nor
 * a claim that every retained and planned attachment is simultaneously live.
 * Supply the scene's effective policy before configuring its render pass, null
 * for a pass that draws no shadow map; omitted, the host's current shadow-map
 * state selects the native VSM or PCF allocator family. The Engine's shadow
 * profile remains the single policy owner.
 * Caller scope and light keys identify distinct retained light-owned slots;
 * include each scope once when assembling a context's renderTargets closure.
 */
export function readSceneShadowTextureTargets(
  scope: string,
  renderer: IAutoMovieRenderShadowTextureHost,
  lights: ReadonlyMap<string, THREE.Light>,
  effectiveShadows?: IAutoMovieSceneShadows | null,
): IAutoMovieRenderTextureTarget[] {
  guardShadowRetirement(undefined, renderer);
  const records: IShadowTextureTargetRecord[] = [...lights].flatMap(
    ([id, light]: [string, THREE.Light]): IShadowTextureTargetRecord[] => {
      const source: ReturnType<typeof readShadowLightSource> =
        readShadowLightSource(id, light);
      return source === null ? [] : [{ id, light, source }];
    },
  );
  const profile: ReturnType<
    typeof AutoMovieFilmRenderShadow.resolveAutoMovieShadowProfile
  > = AutoMovieFilmRenderShadow.resolveAutoMovieShadowProfile({
    lights: records.map(
      (
        record: IShadowTextureTargetRecord,
      ): NonNullable<ReturnType<typeof readShadowLightSource>> =>
        record.source,
    ),
    shadows:
      effectiveShadows === undefined
        ? {
            enabled: renderer.shadowMap.enabled,
            type: readShadowFilter(renderer.shadowMap.type),
          }
        : effectiveShadows,
    filters: SHADOW_FILTERS,
  });
  if (!profile.success)
    throw new Error(
      "Unsupported shadow profile: " + JSON.stringify(profile.errors),
    );
  const { enabled, type } = profile.value!;
  const rows: IAutoMovieRenderTextureTarget[] = [];
  for (const { id, light, source } of records) {
    const kind: ILightKind = LIGHT_KINDS[source.type];
    const shadow: ILightKind.Caster["shadow"] | undefined =
      kind.caster(light)?.shadow;
    if (shadow === undefined) continue;
    const retained: Map<"map" | "blur", IAutoMovieRenderTextureTarget> =
      new Map<"map" | "blur", IAutoMovieRenderTextureTarget>();
    for (const [role, target] of [
      ["map", shadow.map],
      ["blur", shadow.mapPass],
    ] as const) {
      if (target === null) continue;
      const actual: IAutoMovieRenderTextureTarget | undefined = {
        ...readSceneRenderTarget(
          `shadow-target:${JSON.stringify([scope, id, role, "retained"])}`,
          target,
        ),
        shadow: { scope, light: id, role },
      };
      rows.push(actual);
      retained.set(role, actual);
    }
    if (!enabled || !source.castShadow) continue;
    for (const role of type === "vsm"
      ? (["map", "blur"] as const)
      : (["map"] as const)) {
      const planned: IAutoMovieRenderTextureTarget = planShadowTextureTarget(
        scope,
        id,
        shadow,
        kind.faces === 6,
        type,
        role,
        renderer.capabilities.maxTextureSize,
      );
      const actual: IAutoMovieRenderTextureTarget | undefined =
        retained.get(role);
      if (actual === undefined || !matchesShadowTextureProfile(actual, planned))
        rows.push(planned);
    }
  }
  return rows;
}

/** The filter behind a renderer's shadow map type; three.js reads an old one as PCF. */
function readShadowFilter(type: THREE.ShadowMapType): IAutoMovieSceneShadows["type"] {
  return (
    (Object.keys(SHADOW_TYPES) as IAutoMovieSceneShadows["type"][]).find(
      (filter: IAutoMovieSceneShadows["type"]): boolean =>
        SHADOW_TYPES[filter] === type,
    ) ?? "pcf"
  );
}
