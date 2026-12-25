import type { IAutoMoviePlayback } from "@automovie/interface";
import { StrictMode } from "react";
import { createRoot, type Root } from "react-dom/client";

import type { AutoMovieViewerInspector } from "../../inspector/AutoMovieViewerInspector";
import { createInspectorAddressWriter } from "../inspection/createInspectorAddressWriter";
import { InspectorPage } from "./InspectorPage";

/**
 * Mount the inspector as a whole page in one call: render `AutoMovieViewerInspectorPage` into `root` under StrictMode, opening on the request `location`'s query names and keeping that query equal to the request through `history`.
 *
 * `location` and `history` are the host's, passed in rather than read from `window`. Beside the page's address, the inspector writes only its playback, on the window of `root`, where `automovie review` finds it to record the page. The returned `unmount` disposes the scene and its renderer through the component's effect cleanup.
 *
 * A host that can reproduce its subjects in a terminal also supplies `captureCommand`.
 *
 * ```ts
 * AutoMovieViewerInspector.mountPage({ root: document.getElementById("root")!, subjects, location, history });
 * ```
 */
export function mountInspectorPage(
  props: AutoMovieViewerInspector.IPageProps,
): IMountInspectorPageResult {
  const onRequestChange: (text: string) => void =
    createInspectorAddressWriter({
      location: props.location,
      history: props.history,
    });
  const { root: element, location, history: _history, ...page }: typeof props =
    props;
  const host: IAutoMoviePlayback.IHost = (element.ownerDocument.defaultView ??
    window) as IAutoMoviePlayback.IHost;
  const root: Root = createRoot(element);
  let ownPlayback: IAutoMoviePlayback | undefined;
  root.render(
    <StrictMode>
      <InspectorPage
        {...page}
        initialText={location.search}
        onRequestChange={onRequestChange}
        onPlayback={(playback: IAutoMoviePlayback): void => {
          ownPlayback = playback;
          host.__automoviePlayback = playback;
        }}
      />
    </StrictMode>,
  );
  return {
    unmount: (): void => {
      if (
        ownPlayback !== undefined &&
        host.__automoviePlayback === ownPlayback
      )
        delete host.__automoviePlayback;
      ownPlayback = undefined;
      root.unmount();
    },
  };
}

interface IMountInspectorPageResult {
  /**
   * Unmount the page and release everything it holds.
   */
  unmount: () => void;
}
