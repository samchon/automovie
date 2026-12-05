import type { AutoMovieViewerInspector } from "../../inspector/AutoMovieViewerInspector";

/**
 * Create the writer that mirrors the inspector address into the page query,
 * replacing the history entry only when the query changes.
 *
 * @param props Location and history to write.
 * @returns The writer taking the formatted address text.
 */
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
