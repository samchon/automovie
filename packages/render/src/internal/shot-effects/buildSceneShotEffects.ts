import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieFluidFeatureFrame } from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderShotEffects } from "../../film/IAutoMovieRenderShotEffects";
import type { IAutoMovieRenderEffectViewerObject } from "../../scene/viewer/IAutoMovieRenderEffectViewerObject";
import { bindCollisionIntangible } from "../collision-inspection/bindCollisionIntangible";
import { clearDrawFaults } from "../draw-faults/clearDrawFaults";
import { setDrawFault } from "../draw-faults/setDrawFault";
import { buildInstancedEffect } from "../formation-instancing/buildInstancedEffect";
import { restoreRenderModeState } from "../render-modes/restoreRenderModeState";
import { restoreSceneRenderModeOnce } from "../render-modes/restoreSceneRenderModeOnce";
import type { IMountedShotEffects } from "./IMountedShotEffects";
import type { IMountedFluidFeature } from "./IMountedFluidFeature";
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
  const mounted: Map<string, IMountedShotEffects> = new Map();
  const retirements: (() => void)[] = [];
  let compiler: AutoMovieCompiler | undefined;
  try {
    for (const [shot, declared] of Object.entries(shots)) {
      const effects: IAutoMovieRenderEffectViewerObject[] = [];
      for (const effect of declared.effects ?? []) {
        compiler ??= new AutoMovieCompiler();
        const built: IAutoMovieRenderEffectViewerObject =
          buildInstancedEffect(
            compiler.motion.physics,
            effect,
            declared.materials?.resolve,
          );
        retirements.push(built.dispose);
        built.object.visible = false;
        group.add(built.object);
        effects.push(built);
      }
      const fluid: IMountedFluidFeature[] = [];
      for (const feature of declared.fluidFeatures ?? []) {
        compiler ??= new AutoMovieCompiler();
        const drawn: IMountedFluidFeature | null =
          mountFluidFeature(
            compiler.motion.physics,
            shot,
            feature,
            declared,
            group,
            retirements,
          );
        if (drawn !== null) fluid.push(drawn);
      }
      mounted.set(shot, { effects, fluid });
    }
  } catch (error) {
    restoreRenderModeState([...retirements, (): void => compiler?.close()], {
      error,
    });
  }
  scene.add(group);
  let closed: boolean = false;
  return {
    update: (
      camera: THREE.Camera,
      placements: readonly IShotEffectPlacement[],
    ): void => {
      if (closed) throw new Error("The scene's shot effects are closed.");
      for (const [shot, { effects, fluid }] of mounted) {
        const placement: IShotEffectPlacement | undefined = placements.find(
          (candidate: IShotEffectPlacement): boolean => candidate.shot === shot,
        );
        if (placement === undefined) {
          for (const effect of effects) {
            effect.object.visible = false;
            clearDrawFaults(effect.object, "effect-unsampled");
          }
          for (const feature of fluid) {
            feature.surface.object.visible = false;
            feature.drops.object.visible = false;
            clearDrawFaults(feature.surface.object, "fluid-unsampled");
            clearDrawFaults(feature.surface.object, "fluid-held");
          }
          continue;
        }
        for (const effect of effects) effect.update(camera, placement.time);
        for (const feature of fluid) {
          const sample: ReturnType<typeof feature.reader.read> = feature.reader.read({
            time: placement.time,
          });
          clearDrawFaults(feature.surface.object, "fluid-unsampled");
          clearDrawFaults(feature.surface.object, "fluid-held");
          if (!sample.success) {
            setDrawFault(feature.surface.object, {
              code: "fluid-unsampled",
              message: `The fluid "${feature.surface.object.name}" of the shot "${shot}" is left out, because it could not be sampled: ${sample.errors.map(({ reason }): string => reason).join(" ")}`,
            });
            feature.surface.object.visible = false;
            feature.drops.object.visible = false;
            continue;
          }
          if (sample.warnings?.length)
            setDrawFault(feature.surface.object, {
              code: "fluid-held",
              message: `The fluid "${feature.surface.object.name}" of the shot "${shot}" is drawn as far as it is known: ${sample.warnings.map(({ reason }): string => reason).join(" ")}`,
              category: "warning",
            });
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
        (): void => compiler?.close(),
      ]);
    }),
  };
}
