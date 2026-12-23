import type { AutoMovieViewerInspector } from "../../inspector/AutoMovieViewerInspector";
import { describeInspectorKey } from "./describeInspectorKey";

/** What a command does and the keys that run it, as one phrase. */
export function describeInspectorCommand(
  command: AutoMovieViewerInspector.ICommand,
): string {
  return command.keys.length === 0
    ? command.label
    : `${command.label} (${command.keys.map(describeInspectorKey).join(" or ")})`;
}
