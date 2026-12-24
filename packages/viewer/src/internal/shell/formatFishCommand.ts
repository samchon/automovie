import type { AutoMovieViewerInspector } from "../../inspector/AutoMovieViewerInspector";

/** Write a command for `fish`: inside single quotes `\` escapes itself and the quote. */
export function formatFishCommand(
  argv: readonly string[],
): AutoMovieViewerInspector.ICommandText {
  return {
    text: argv
      .map((argument: string): string =>
        PLAIN.test(argument)
          ? argument
          : `'${argument.replace(/[\\']/gu, "\\$&")}'`,
      )
      .join(" "),
    note: null,
  };
}

/** An argument `fish` passes on without quotes. */
const PLAIN: RegExp = /^[\w+,./:=@-]+$/u;
