import type { IAutoMovieCapturePlanRequest } from "@automovie/interface";

import type { AutoMovieViewerInspector } from "../../inspector/AutoMovieViewerInspector";
import { COMMAND_SHELLS } from "../shell/COMMAND_SHELLS";
import { formatInspectorOptions } from "./formatInspectorOptions";

/**
 * Write a capture request's option tokens and a shell command to copy.
 *
 * The text starts with the host's executable and arguments, or with `automovie
 * capture` when the caller formats the request alone. The host supplies any
 * options required to reproduce its subject and inputs. POSIX is the default.
 *
 * ```ts
 * const { text } = AutoMovieViewerInspector.formatCommand(request);
 * ```
 *
 * @throws {Error} When the shell cannot pass an argument.
 */
export function formatInspectorCommand(
  request: IAutoMovieCapturePlanRequest,
  props: AutoMovieViewerInspector.IFormatCommandProps = {},
): AutoMovieViewerInspector.IFormatCommandResult {
  const options: string[] = formatInspectorOptions(request);
  const [program, ...fixed]: readonly [string, ...string[]] =
    props.command ?? ["automovie", "capture"];
  const { text, note }: AutoMovieViewerInspector.ICommandText = COMMAND_SHELLS[
    props.shell ?? "posix"
  ].format([program, ...fixed, ...options]);
  if (text === null) throw new Error(note ?? "The command cannot be written.");
  return { options, text };
}
