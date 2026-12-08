import type { Build } from "./Build";
import type { IDisplay } from "./IDisplay";
import type { IDisplayOverlay } from "./IDisplayOverlay";
import { OVERLAP_SLACK } from "./OVERLAP_SLACK";
import { prepareLeaf } from "./prepareLeaf";

/**
 * The pose with the overlays from one on written over it, each coming in or
 * going out blended joint by joint against the body without it, so neither end
 * steps.
 *
 * An overlapping fade can read both sides of each overlay's branch at the
 * same second. Each leaf takes the chosen tracks in their placement order.
 */
export function prepareBuild(
  props: IDisplay,
  k: number,
  used: IDisplayOverlay[],
): Build {
  const current: IDisplayOverlay | undefined = props.overlays[k];
  if (current === undefined) return prepareLeaf(props, used);
  const { overlay }: IDisplayOverlay = current;
  const without: Build = prepareBuild(props, k + 1, used);
  // Overlays that never run together are never written over one another.
  if (
    used.some(
      ({ overlay: prior }): boolean =>
        prior.end < overlay.entryTime - OVERLAP_SLACK ||
        overlay.end < prior.entryTime - OVERLAP_SLACK,
    )
  )
    return without;
  // Leaves bind the chosen tracks during preparation, then release the path.
  used.push(current);
  const over: Build = prepareBuild(props, k + 1, used);
  used.pop();
  return current.build(over, without);
}
