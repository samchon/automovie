import {
  AutoMovieEngineArkitChannels,
  AutoMovieEngineExpressionPresets,
} from "@automovie/engine";
import type * as THREE from "three";

import { AutoMovieRenderThreeKind } from "../AutoMovieRenderThreeKind";
import type { IAutoMovieRenderExpressionReadiness } from "../IAutoMovieRenderExpressionReadiness";
import type { IAutoMovieRenderModelObject } from "../IAutoMovieRenderModelObject";

/*
 * Which of a performance's essential expression channels a model can display,
 * matched as `applyExpression` matches them: a mesh morph target by exact or
 * case-insensitive name, or a VRM-style expression sink for a preset or ARKit
 * name. A channel nothing matches would be silently dropped, so a production
 * reports it before calling the performance legible.
 * Parameter target: The built model.
 * Parameter channels: The channels the performance needs.
 * Returns: The carried and missing channels, in the order asked.
 */
export function readExpressionChannels(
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
