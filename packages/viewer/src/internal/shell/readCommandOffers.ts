import type { AutoMovieViewerInspector } from "../../inspector/AutoMovieViewerInspector";
import type { IAutoMovieViewerInspectorProps } from "../../inspector/IAutoMovieViewerInspectorProps";
import { offerShellCommand } from "./offerShellCommand";

/**
 * The offers of a page's capture command: a host's own, or every shell's
 * writing of a plain program and its arguments, or none.
 */
export function readCommandOffers(
  command: IAutoMovieViewerInspectorProps["captureCommand"],
): readonly AutoMovieViewerInspector.ICaptureCommandOffer[] {
  if (command === undefined) return [];
  return isArguments(command) ? offerShellCommand(command) : command;
}

function isArguments(
  command: NonNullable<IAutoMovieViewerInspectorProps["captureCommand"]>,
): command is readonly [string, ...string[]] {
  return typeof command[0] === "string";
}
