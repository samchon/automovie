import type { IAutoMovieRetainedWorldRootComparison } from "@automovie/interface";

import type { WorldRootFields } from "./WorldRootFields";
import { worldRootObjectFields } from "./worldRootObjectFields";

export function sameWorldRootSource(
  recorded: IAutoMovieRetainedWorldRootComparison.ISource,
  sealed: unknown,
): boolean {
  const source: WorldRootFields | undefined = worldRootObjectFields(sealed);
  return (
    source !== undefined &&
    source.role === recorded.role &&
    source.entity === recorded.entity &&
    source.rootPath === recorded.rootPath &&
    source.worldFrameSha256 === recorded.worldFrameSha256 &&
    source.manifestSha256 === recorded.manifestSha256
  );
}
