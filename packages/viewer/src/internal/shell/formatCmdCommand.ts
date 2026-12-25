import type { AutoMovieViewerInspector } from "../../inspector/AutoMovieViewerInspector";

/**
 * Write a command for `cmd.exe`.
 *
 * An argument is quoted twice: by the C runtime's rule, which doubles the
 * backslashes before a quote and writes the quote as `\"`, and then with `^`
 * before each character `cmd.exe` gives a meaning. A program's path stands in
 * plain quotes, since `cmd.exe` reads it before the C runtime does.
 */
export function formatCmdCommand(
  argv: readonly [string, ...string[]],
): AutoMovieViewerInspector.ICommandText {
  const [program, ...rest]: readonly [string, ...string[]] = argv;
  const broken: string | undefined = argv.find((argument: string): boolean =>
    /[\n\r]/u.test(argument),
  );
  if (broken !== undefined)
    return {
      text: null,
      note: `The Command Prompt cannot pass the line break in ${JSON.stringify(broken)}.`,
    };
  return {
    text: [PLAIN.test(program) ? program : `"${program}"`, ...rest.map(quote)].join(
      " ",
    ),
    note: rest.some((argument: string): boolean => argument.includes('"'))
      ? "A program started through a batch file may read the double quotes of an argument wrongly."
      : null,
  };
}

/** An argument `cmd.exe` and a program's C runtime pass on without quotes. */
const PLAIN: RegExp = /^[\w+./:=@\\-]+$/u;

/** One argument by the C runtime's rule, with every mark of the shell escaped. */
function quote(argument: string): string {
  if (PLAIN.test(argument)) return argument;
  const word: string = argument
    .replace(/(\\*)"/gu, '$1$1\\"')
    .replace(/(\\+)$/u, "$1$1");
  return `"${word}"`.replace(/[!"%&()<>^|]/gu, "^$&");
}
