import type { AutoMovieViewerInspector } from "../../inspector/AutoMovieViewerInspector";
import { COMMAND_SHELLS } from "./COMMAND_SHELLS";
import type { ICommandShell } from "./ICommandShell";

/**
 * Offer one command in the syntax of every shell known.
 *
 * @param command Executable and fixed arguments.
 * @param first The shell a person most likely pastes into, offered first.
 * @returns The offers.
 * @throws {Error} When `first` names no shell known.
 */
export function offerShellCommand(
  command: readonly [string, ...string[]],
  first?: AutoMovieViewerInspector.CommandShell,
): AutoMovieViewerInspector.ICaptureCommandOffer[] {
  if (first !== undefined && !Object.hasOwn(COMMAND_SHELLS, first))
    throw new Error(
      `No command can be written for the shell "${first}"; known are ${Object.keys(COMMAND_SHELLS).join(", ")}.`,
    );
  const offers: AutoMovieViewerInspector.ICaptureCommandOffer[] =
    Object.entries(COMMAND_SHELLS).map(
      ([id, { label, format }]: [
        string,
        ICommandShell,
      ]): AutoMovieViewerInspector.ICaptureCommandOffer => ({
        id,
        label,
        format: (
          options: readonly string[],
        ): AutoMovieViewerInspector.ICommandText =>
          format([...command, ...options]),
      }),
    );
  return offers.sort(
    (
      a: AutoMovieViewerInspector.ICaptureCommandOffer,
      b: AutoMovieViewerInspector.ICaptureCommandOffer,
    ): number => Number(b.id === first) - Number(a.id === first),
  );
}
