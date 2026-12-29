import type { IAutoMovieFluidFeatureFrame } from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderShotEffects } from "../../film/IAutoMovieRenderShotEffects";
import type { IAutoMovieRenderEffectViewerObject } from "../../scene/viewer/IAutoMovieRenderEffectViewerObject";
import { bindCollisionIntangible } from "../collision-inspection/bindCollisionIntangible";
import { statelessMotion } from "../compiler-services/statelessMotion";
import { clearDrawFaults } from "../draw-faults/clearDrawFaults";
import { setDrawFault } from "../draw-faults/setDrawFault";
import { buildInstancedEffect } from "../formation-instancing/buildInstancedEffect";
import { restoreRenderModeState } from "../render-modes/restoreRenderModeState";
import { restoreSceneRenderModeOnce } from "../render-modes/restoreSceneRenderModeOnce";
import type { IMountedFluidFeature } from "./IMountedFluidFeature";
import type { IMountedShotEffects } from "./IMountedShotEffects";
import type { ISceneShotEffects } from "./ISceneShotEffects";
import type { IShotEffectPlacement } from "./IShotEffectPlacement";
import { mountFluidFeature } from "./mountFluidFeature";

/**
 * Build every declared shot's effects and fluid features once, hidden, under
 * one group of `scene` that the collision check reads as no solid. What cannot
 * be prepared or sampled is left out and named by a fault, and the rest is drawn.
 */
export function buildSceneShotEffects(
  scene: THREE.Scene,
  shots: Readonly<Record<string, IAutoMovieRenderShotEffects>>,
): ISceneShotEffects {
  const group: THREE.Group = new THREE.Group();
  group.name = "shot-effects";
  bindCollisionIntangible(group);
  const mounted: Map<string, IMountedEntry> = new Map();
  const retirements: (() => void)[] = [];
  const { physics }: ReturnType<typeof statelessMotion> = statelessMotion();
  try {
    for (const [shot, declared] of Object.entries(shots)) {
      const effects: IAutoMovieRenderEffectViewerObject[] = [];
      for (const effect of declared.effects ?? []) {
        const built: IAutoMovieRenderEffectViewerObject =
          buildInstancedEffect(physics, effect, declared.materials?.resolve);
        retirements.push(built.dispose);
        built.object.visible = false;
        group.add(built.object);
        effects.push(built);
      }
      const fluid: IMountedFluidState[] = [];
      for (const feature of declared.fluidFeatures ?? []) {
        const drawn: IMountedFluidFeature | null =
          mountFluidFeature(
            physics,
            shot,
            feature,
            declared,
            group,
            retirements,
          );
        if (drawn !== null)
          fluid.push({
            feature: drawn,
            unsampledReasons: null,
            heldReasons: null,
          });
      }
      mounted.set(shot, { effects, fluid, active: false });
    }
  } catch (error) {
    restoreRenderModeState(retirements, { error });
  }
  scene.add(group);
  let closed: boolean = false;
  return {
    update: (
      camera: THREE.Camera,
      placements: readonly IShotEffectPlacement[],
    ): void => {
      if (closed) throw new Error("The scene's shot effects are closed.");
      let byShot: Map<string, IShotEffectPlacement> | undefined;
      if (placements.length > 1) {
        byShot = new Map();
        for (const candidate of placements) {
          if (!byShot.has(candidate.shot)) byShot.set(candidate.shot, candidate);
        }
      }
      for (const [shot, entry] of mounted) {
        const placement: IShotEffectPlacement | undefined =
          placements.length === 0
            ? undefined
            : placements.length === 1
              ? placements[0]!.shot === shot
                ? placements[0]
                : undefined
              : byShot!.get(shot);
        if (placement === undefined) {
          if (!entry.active) continue;
          for (const effect of entry.effects) {
            effect.object.visible = false;
            clearDrawFaults(effect.object, "effect-unsampled");
            clearDrawFaults(effect.object, "effect-sample");
          }
          for (const state of entry.fluid) {
            state.feature.surface.object.visible = false;
            state.feature.drops.object.visible = false;
            if (state.unsampledReasons !== null) {
              clearDrawFaults(state.feature.surface.object, "fluid-unsampled");
              state.unsampledReasons = null;
            }
            if (state.heldReasons !== null) {
              clearDrawFaults(state.feature.surface.object, "fluid-held");
              state.heldReasons = null;
            }
          }
          entry.active = false;
          continue;
        }
        entry.active = true;
        for (const effect of entry.effects) effect.update(camera, placement.time);
        for (const state of entry.fluid) {
          const { feature } = state;
          const sample: ReturnType<typeof feature.reader.read> = feature.reader.read({
            time: placement.time,
          });
          if (!sample.success) {
            if (state.heldReasons !== null) {
              clearDrawFaults(feature.surface.object, "fluid-held");
              state.heldReasons = null;
            }
            if (!sameReasons(state.unsampledReasons, sample.errors)) {
              const reasons: string[] = sample.errors.map(
                ({ reason }): string => reason,
              );
              state.unsampledReasons = reasons;
              setDrawFault(feature.surface.object, {
                code: "fluid-unsampled",
                message: `The fluid "${feature.surface.object.name}" of the shot "${shot}" is left out, because it could not be sampled: ${reasons.join(" ")}`,
              });
            }
            feature.surface.object.visible = false;
            feature.drops.object.visible = false;
            continue;
          }
          if (state.unsampledReasons !== null) {
            clearDrawFaults(feature.surface.object, "fluid-unsampled");
            state.unsampledReasons = null;
          }
          if (sample.warnings?.length) {
            if (!sameReasons(state.heldReasons, sample.warnings)) {
              const reasons: string[] = sample.warnings.map(
                ({ reason }): string => reason,
              );
              state.heldReasons = reasons;
              setDrawFault(feature.surface.object, {
                code: "fluid-held",
                message: `The fluid "${feature.surface.object.name}" of the shot "${shot}" is drawn as far as it is known: ${reasons.join(" ")}`,
                category: "warning",
              });
            }
          } else if (state.heldReasons !== null) {
            clearDrawFaults(feature.surface.object, "fluid-held");
            state.heldReasons = null;
          }
          const frame: IAutoMovieFluidFeatureFrame = sample.value;
          // Reads of one solver step share its surface, already uploaded.
          if (frame.surface === feature.uploaded)
            feature.surface.object.visible = frame.surface.bounds !== null;
          else {
            feature.surface.update(frame.surface);
            feature.uploaded = frame.surface;
          }
          feature.drops.update(frame.drops);
        }
      }
    },
    dispose: restoreSceneRenderModeOnce((): void => {
      closed = true;
      mounted.clear();
      restoreRenderModeState([
        (): void => void scene.remove(group),
        ...retirements,
      ]);
    }),
  };
}

interface IMountedFluidState {
  readonly feature: IMountedFluidFeature;
  unsampledReasons: readonly string[] | null;
  heldReasons: readonly string[] | null;
}

interface IMountedEntry extends Pick<IMountedShotEffects, "effects"> {
  readonly fluid: readonly IMountedFluidState[];
  active: boolean;
}

function sameReasons(
  cached: readonly string[] | null,
  current: readonly { readonly reason: string }[],
): boolean {
  if (cached === null || cached.length !== current.length) return false;
  for (let i: number = 0; i < cached.length; ++i)
    if (cached[i] !== current[i]!.reason) return false;
  return true;
}
