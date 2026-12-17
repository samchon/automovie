import * as THREE from "three";

import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import type { IAutoMovieRenderExpressionReadiness } from "../../scene/skeletal/IAutoMovieRenderExpressionReadiness";
import { isMesh } from "../three-kinds/isMesh";
import { EXPRESSION_SINK_CHANNELS } from "./EXPRESSION_SINK_CHANNELS";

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
    if (!isMesh(object)) return;
    for (const name of Object.keys(object.morphTargetDictionary ?? {}))
      names.add(name.toLowerCase());
  });
  const sunk: boolean = (target.expressionTargets ?? []).length > 0;
  const carried: string[] = [];
  const missing: string[] = [];
  for (const channel of channels)
    (names.has(channel.toLowerCase()) ||
    (sunk && EXPRESSION_SINK_CHANNELS.has(channel))
      ? carried
      : missing
    ).push(channel);
  return { carried, missing };
}
