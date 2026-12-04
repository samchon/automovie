import {
  AutoMovieEngineArkitChannels,
  AutoMovieEngineExpressionPresets,
} from "@automovie/engine";
import * as THREE from "three";
import { AutoMovieRenderThreeKind } from "../../scene/AutoMovieRenderThreeKind";
import type { IAutoMovieRenderExpressionReadiness } from "../../scene/IAutoMovieRenderExpressionReadiness";
import type { IAutoMovieRenderModelObject } from "../../scene/IAutoMovieRenderModelObject";

/**
 * Report available and missing channels in request order.
 *
 * Match the same morph-target and expression-sink names as the expression writer.
 */
export function readSceneExpressionChannels(
  target: IAutoMovieRenderModelObject,
  channels: readonly string[],
): IAutoMovieRenderExpressionReadiness.IChannels {
  const names: Set<string> = new Set();
  target.object.traverse((object: THREE.Object3D): void => {
    if (!AutoMovieRenderThreeKind.isMesh(object)) return;
    for (const name of Object.keys(object.morphTargetDictionary ?? {}))
      names.add(name.toLowerCase());
  });
  const sunk: boolean = (target.expressionTargets ?? []).length > 0;
  const carried: string[] = [];
  const missing: string[] = [];
  for (const channel of channels)
    (names.has(channel.toLowerCase()) || (sunk && SINK.has(channel))
      ? carried
      : missing
    ).push(channel);
  return { carried, missing };
}

// The names a VRM-style expression sink receives.
const SINK: ReadonlySet<string> = new Set([
  ...AutoMovieEngineExpressionPresets,
  ...AutoMovieEngineArkitChannels,
]);
