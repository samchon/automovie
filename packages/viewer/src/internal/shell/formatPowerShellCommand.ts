import type { AutoMovieViewerInspector } from "../../inspector/AutoMovieViewerInspector";

/**
 * Write a command for PowerShell. Single quotes, which it also takes in their
 * typographic forms, hold everything but themselves, and `&` runs a quoted
 * program.
 */
export function formatPowerShellCommand(
  argv: readonly string[],
): AutoMovieViewerInspector.ICommandText {
  const text: string = argv
    .map((argument: string): string =>
      PLAIN.test(argument)
        ? argument
        : `'${argument.replace(/['\u2018-\u201b]/gu, "$&$&")}'`,
    )
    .join(" ");
  return {
    text: text.startsWith("'") ? `& ${text}` : text,
    note: argv.some((argument: string): boolean => argument.includes('"'))
      ? "PowerShell before 7.3 passes the double quotes of an argument wrongly."
      : null,
  };
}

/**
 * A word that also stays one argument to a PowerShell script, to which a comma
 * would pass a list.
 */
const PLAIN: RegExp = /^[\w+./:=-]+$/u;
