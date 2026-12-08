import { AutoMovieEngineRigidCarrierSample } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IHumanMountOffSupportsFrame } from "./IHumanMountOffSupportsFrame";
import type { IHumanMountOffSupportsRead } from "./IHumanMountOffSupportsRead";
import { prepareHumanMountOffSupportsFrame } from "./prepareHumanMountOffSupportsFrame";

/**
 * Read the named material when one is declared. A stationary interval is
 * borrowed only when the original rigid carrier proves the whole hold.
 */
export function prepareHumanMountOffSupportsMaterial(
  prop: IAutoMovieMotionHumanPropReader,
  name: string | undefined,
  start: number,
  release: number,
  world: IAutoMovieRigidTransform,
): IHumanMountOffSupportsFrame | undefined {
  const read: IHumanMountOffSupportsRead | undefined =
    name === undefined ? prop.frame.bind(prop) : prop.prepareSite?.(name);
  if (read === undefined) return undefined;
  const fixed: boolean =
    name === undefined &&
    (AutoMovieEngineRigidCarrierSample.holds(prop.prop)?.some(
      (hold: AutoMovieEngineRigidCarrierSample.IHold): boolean =>
        hold.contains(start) && hold.contains(start + release),
    ) ??
      false);
  return prepareHumanMountOffSupportsFrame(read, start, release, world, fixed);
}
