import type { IAutoMovieRenderSoftPropFrame } from "@automovie/interface";
import type * as THREE from "three";

import { AutoMovieRenderCollisionSource } from "../../scene/AutoMovieRenderCollisionSource";
import { AutoMovieRenderSceneRenderMode } from "../../scene/AutoMovieRenderSceneRenderMode";
import { AutoMovieRenderSceneShadow } from "../../scene/AutoMovieRenderSceneShadow";
import type { IAutoMovieRenderSceneSoftProps } from "../../scene/IAutoMovieRenderSceneSoftProps";
import type { IAutoMovieRenderSoftBodyObject } from "../../scene/IAutoMovieRenderSoftBodyObject";
import type { ISoftPropCordSurface } from "./ISoftPropCordSurface";
import type { ISoftPropCordTopology } from "./ISoftPropCordTopology";
import { buildSoftBodyObject } from "./buildSoftBodyObject";
import { restoreRenderModeState } from "../render-modes/restoreRenderModeState";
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
          entry = { projection, topology: undefined };
          mounted.set(subject, entry);
          AutoMovieRenderSceneShadow.applyParticipation(projection.object);
          scene.add(projection.object);
        } else entry.projection.update(drawable);

        // Keep the last visible topology through a fully collapsed frame.
        if (frame.cordRadius === undefined) entry.topology = undefined;
        else if (cord !== null) entry.topology = cord.topology;
        // Placed collision checks read the same particles the tube was drawn through.
        AutoMovieRenderCollisionSource.bindCord(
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
    dispose: AutoMovieRenderSceneRenderMode.restoreOnce((): void => {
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

/** The mounted mesh and the topology of its last visible cord frame. */
interface IMountedSoftProp {
  projection: IAutoMovieRenderSoftBodyObject;
  topology: ISoftPropCordTopology | undefined;
}

/** One admitted frame and its drawable cord, when present. */
interface IPreparedSoftProp {
  frame: IAutoMovieRenderSoftPropFrame;
  cord: ISoftPropCordSurface | null;
}
