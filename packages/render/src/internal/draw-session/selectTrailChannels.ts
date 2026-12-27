import type * as THREE from "three";

import type { IAutoMovieRenderTrailChannel } from "../../draw/IAutoMovieRenderTrailChannel";
import { setDrawFault } from "../draw-faults/setDrawFault";

/**
 * The channels of one path in the order they are registered. An id is how a
 * trail tells its channels apart, so one without an id and the second one with the
 * same id are left out, with a fault on the scene that names their owners.
 */
export function selectTrailChannels(
  scene: THREE.Object3D,
  channels: readonly IAutoMovieRenderTrailChannel[],
  path: string,
): IAutoMovieRenderTrailChannel[] {
  const owners: Map<string, string> = new Map();
  return channels.filter((channel: IAutoMovieRenderTrailChannel): boolean => {
    if (channel.path !== path) return false;
    const { id, owner }: IAutoMovieRenderTrailChannel = channel;
    const other: string | undefined = owners.get(id);
    const named: boolean = id.trim() !== "";
    if (named && other === undefined) {
      owners.set(id, owner);
      return true;
    }
    setDrawFault(scene, {
      code: "trail-channel",
      about: JSON.stringify([path, id, owner]),
      message: named
        ? `The trail channel "${id}" of "${path}" is registered by ${other} and by ${owner}, so only the first is read.`
        : `A trail channel of "${path}" by ${owner} has no id, so it is not read.`,
    });
    return false;
  });
}
