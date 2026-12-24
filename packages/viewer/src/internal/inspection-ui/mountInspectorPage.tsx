import { StrictMode } from "react";
import { createRoot, type Root } from "react-dom/client";

import type { AutoMovieViewerInspector } from "../../inspector/AutoMovieViewerInspector";
import { createInspectorAddressWriter } from "../inspection/createInspectorAddressWriter";
import { InspectorPage } from "./InspectorPage";

/**
 * Mount the inspector as a whole page in one call: render `AutoMovieViewerInspectorPage` into `root` under StrictMode, opening on the request `location`'s query names and keeping that query equal to the request through `history`.
 *
 * `location` and `history` are the host's, passed in rather than read from `window`, so the page's address is the only global state the inspector writes and a host decides which. The returned `unmount` disposes the scene and its renderer through the component's effect cleanup.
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
  const root: Root = createRoot(element);
  root.render(
    <StrictMode>
      <InspectorPage
        {...page}
        initialText={location.search}
        onRequestChange={onRequestChange}
      />
    </StrictMode>,
  );
  return { unmount: (): void => root.unmount() };
}

interface IMountInspectorPageResult {
  /**
   * Unmount the page and release everything it holds.
   */
  unmount: () => void;
}
