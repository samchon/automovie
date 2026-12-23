import type { AutoMovieViewerInspector } from "../../inspector/AutoMovieViewerInspector";

/** A key as a person reads it, such as `Ctrl+Shift+L` or `Space`. */
export function describeInspectorKey(
  key: AutoMovieViewerInspector.ICommandKey,
): string {
  return [
    ...(key.ctrl ? ["Ctrl"] : []),
    ...(key.alt ? ["Alt"] : []),
    ...(key.shift ? ["Shift"] : []),
    key.key === " " ? "Space" : key.key.length === 1 ? key.key.toUpperCase() : key.key,
  ].join("+");
}
