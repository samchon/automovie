import type { IAutoMovieRenderSoftPropFrame } from "@automovie/interface";
import type * as THREE from "three";

import type { IAutoMovieRenderSceneSoftProps } from "../../scene/assembly/IAutoMovieRenderSceneSoftProps";
import type { IAutoMovieRenderSoftBodyObject } from "../../scene/geometry/IAutoMovieRenderSoftBodyObject";
import { bindCollisionCord } from "../collision-inspection/bindCollisionCord";
import { applyShadowParticipation } from "../environment-lighting/applyShadowParticipation";
import { restoreRenderModeState } from "../render-modes/restoreRenderModeState";
import { restoreSceneRenderModeOnce } from "../render-modes/restoreSceneRenderModeOnce";
import type { IMountedSoftProp } from "./IMountedSoftProp";
import type { IPreparedSoftProp } from "./IPreparedSoftProp";
import type { ISoftPropCordSurface } from "./ISoftPropCordSurface";
import { buildSoftBodyObject } from "./buildSoftBodyObject";
import { softPropCordSurface } from "./softPropCordSurface";

/**
 * Own a scene's soft props without retaining film samples. Each update supplies
 * the already evaluated world-space surfaces for one instant.
 */
export function buildSceneSoftProps(
  scene: THREE.Scene,
): IAutoMovieRenderSceneSoftProps {
  const mounted: Map<string, IMountedSoftProp> = new Map();
  let closed: boolean = false;
  return {
    update: (frames: readonly IAutoMovieRenderSoftPropFrame[]): void => {
      if (closed) throw new Error("The scene's soft props are closed.");
      const incoming: Map<string, IPreparedSoftProp> = new Map();
      for (const frame of frames) {
        if (frame.subject.trim() === "" || incoming.has(frame.subject))
          throw new Error(
            `Invalid or repeated soft prop subject "${frame.subject}".`,
          );
        const cord: ISoftPropCordSurface | null =
          frame.cordRadius === undefined
            ? null
            : softPropCordSurface(
                frame.surface,
                frame.cordRadius,
                mounted.get(frame.subject)?.topology,
              );
        incoming.set(frame.subject, { frame, cord });
      }

      for (const [subject, { frame, cord }] of incoming) {
        const drawable: IAutoMovieRenderSoftPropFrame = {
          ...frame,
          surface: cord?.surface ?? frame.surface,
        };
        let entry: IMountedSoftProp | undefined = mounted.get(subject);
        if (entry === undefined) {
          const projection: IAutoMovieRenderSoftBodyObject =
            buildSoftBodyObject(drawable);
          projection.object.name = `soft:${subject}`;
          entry = { projection, topology: undefined, plain: undefined };
          mounted.set(subject, entry);
          applyShadowParticipation(projection.object);
          scene.add(projection.object);
        } else entry.projection.update(drawable);

        const material: THREE.Material | THREE.Material[] = entry.projection.object.material;
        if (
          (frame.finish || entry.plain) && "isMeshStandardMaterial" in material
        ) {
          const standard: THREE.MeshStandardMaterial = material as THREE.MeshStandardMaterial;
          if (frame.finish) {
            entry.plain ??= {
              color: standard.color.clone(),
              metalness: standard.metalness,
              roughness: standard.roughness,
            };
            const { baseColor, metallic, roughness } = frame.finish;
            standard.color.setRGB(baseColor.r, baseColor.g, baseColor.b);
            standard.metalness = metallic;
            standard.roughness = roughness;
          } else if (entry.plain) {
            standard.color.copy(entry.plain.color);
            standard.metalness = entry.plain.metalness;
            standard.roughness = entry.plain.roughness;
            entry.plain = undefined;
          }
        }

        // Keep the last visible topology through a fully collapsed frame.
        if (frame.cordRadius === undefined) entry.topology = undefined;
        else if (cord !== null) entry.topology = cord.topology;
        // Placed collision checks read the same particles the tube was drawn through.
        bindCollisionCord(
          entry.projection.object,
          cord?.source ?? null,
        );
      }

      const removals: (() => void)[] = [];
      for (const [subject, { projection }] of mounted)
        if (!incoming.has(subject)) {
          mounted.delete(subject);
          removals.push((): void => {
            scene.remove(projection.object);
          }, projection.dispose);
        }
      restoreRenderModeState(removals);
    },
    dispose: restoreSceneRenderModeOnce((): void => {
      closed = true;
      const removals: (() => void)[] = [];
      for (const { projection } of mounted.values())
        removals.push((): void => {
          scene.remove(projection.object);
        }, projection.dispose);
      mounted.clear();
      restoreRenderModeState(removals);
    }),
  };
}
