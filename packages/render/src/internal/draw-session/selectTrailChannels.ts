import type { IAutoMovieRenderTrailChannel } from "../../draw/IAutoMovieRenderTrailChannel";

/**
 * The channels of one path in the order they are registered. An id is how a
 * trail tells its channels apart, so an empty one and one that two owners chose
 * are refused.
 */
export function selectTrailChannels(
  channels: readonly IAutoMovieRenderTrailChannel[],
  path: string,
): IAutoMovieRenderTrailChannel[] {
  const owners: Map<string, string> = new Map();
  return channels.filter((channel: IAutoMovieRenderTrailChannel): boolean => {
    if (channel.path !== path) return false;
    const { id, owner }: IAutoMovieRenderTrailChannel = channel;
    if (id.trim() === "")
      throw new Error(`A trail channel of "${path}" by ${owner} has no id`);
    const other: string | undefined = owners.get(id);
    if (other !== undefined)
      throw new Error(
        `The trail channel "${id}" of "${path}" is registered by ${other} and by ${owner}`,
      );
    owners.set(id, owner);
    return true;
  });
}
