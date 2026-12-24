import type { AutoMovieViewerInspector } from "../../inspector/AutoMovieViewerInspector";

/** Write a command for `sh`, `bash` and `zsh`: single quotes hold everything but themselves. */
export function formatPosixCommand(
  argv: readonly string[],
): AutoMovieViewerInspector.ICommandText {
  return {
    text: argv
      .map((argument: string): string =>
        PLAIN.test(argument)
          ? argument
          : `'${argument.replaceAll("'", "'\\''")}'`,
      )
      .join(" "),
    note: null,
  };
}

/** An argument a POSIX shell passes on without quotes. */
const PLAIN: RegExp = /^[\w%+,./:=@-]+$/u;
