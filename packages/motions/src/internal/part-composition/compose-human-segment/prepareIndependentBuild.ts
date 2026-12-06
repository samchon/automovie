import type { Build } from "./Build";
import type { IBuilt } from "./IBuilt";
import type { IDisplay } from "./IDisplay";
import type { IDisplayOverlay } from "./IDisplayOverlay";
import { OVERLAP_SLACK } from "./OVERLAP_SLACK";
import type { OverlayTrack } from "./OverlayTrack";
import type { OverlayWrite } from "./OverlayWrite";
import { independentTracks } from "./independentTracks";
import { prepareLeaf } from "./prepareLeaf";
import { prepareOverlayWrite } from "./prepareOverlayWrite";

/**
 * Append joint writers in the same order as the joined evaluator. Prepare
 * each writer once. A fade still reads its original branches, carrying the
 * selected writers, fits and anchors through each read independently.
 */
export function prepareIndependentBuild(props: IDisplay): Build | undefined {
  const tracks: readonly (readonly OverlayTrack[])[] | undefined =
    independentTracks(props);
  if (tracks === undefined) return undefined;
  let build: Build = prepareLeaf(props, []);
  for (let i: number = tracks.length - 1; i >= 0; --i) {
    const current: IDisplayOverlay = props.overlays[i]!;
    const next: Build = build;
    const write: OverlayWrite = prepareOverlayWrite(props.body, tracks[i]!);
    const start: number = current.overlay.entryTime - OVERLAP_SLACK;
    const end: number = current.overlay.end;
    const over: Build = (t, carried, near, entering, anchors, path) =>
      next(t, carried, near, entering, anchors, {
        previous: path,
        write,
        start: Math.max(start, path?.start ?? -Infinity),
        end: Math.min(end, path?.end ?? Infinity),
      });
    const branch: Build = current.build(over, next);
    build = (t, carried, near, entering, anchors, path): IBuilt =>
      path !== undefined && (path.end < start || end < path.start)
        ? next(t, carried, near, entering, anchors, path)
        : branch(t, carried, near, entering, anchors, path);
  }
  return build;
}
