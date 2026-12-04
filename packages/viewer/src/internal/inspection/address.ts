import type { IAutoMovieCapturePlanRequest } from "@automovie/interface";
import { AutoMovieRenderCapture } from "@automovie/render";
import type { AutoMovieViewerInspector } from "../../inspector/AutoMovieViewerInspector";

/*
 * Characters the grammar writes that a query keeps readable: list, view, path,
 * focus, colour pair and cut separators.
 */
const READABLE: ReadonlyMap<string, string> = new Map<string, string>([
  ["%2C", ","],
  ["%3A", ":"],
  ["%3B", ";"],
  ["%2F", "/"],
  ["%40", "@"],
  ["%3D", "="],
]);

/*
 * `encodeURIComponent` with the readable separators put back.
 */
function escape(text: string): string {
  return encodeURIComponent(text).replace(
    /%2C|%3A|%3B|%2F|%40|%3D/gu,
    (code: string): string => READABLE.get(code)!,
  );
}

export function createInspectorAddressWriter(
  props: AutoMovieViewerInspector.IAddressWriterProps,
): (text: string) => void {
  return (text: string): void => {
    const search: string = text === "" ? "" : `?${text}`;
    if (search === props.location.search) return;
    props.history.replaceState(
      props.history.state,
      "",
      `${props.location.pathname}${search}${props.location.hash}`,
    );
  };
}

export function formatInspectorAddress(
  request: IAutoMovieCapturePlanRequest,
): string {
  return AutoMovieRenderCapture.formatPlanRequest(request)
    .map(([key, value]: [key: string, value: string]): string =>
      value === "" ? escape(key) : `${escape(key)}=${escape(value)}`,
    )
    .join("&");
}

export function readInspectorAddress(
  text: string,
): IAutoMovieCapturePlanRequest {
  return AutoMovieRenderCapture.parsePlanRequest(
    new URLSearchParams(text.startsWith("?") ? text.slice(1) : text),
  );
}
