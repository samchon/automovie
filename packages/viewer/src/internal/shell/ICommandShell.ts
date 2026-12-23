import type { AutoMovieViewerInspector } from "../../inspector/AutoMovieViewerInspector";

/** One shell's way of writing a program and its arguments. */
export interface ICommandShell {
  /** Text of the shell in a list. */
  readonly label: string;

  /**
   * Write a program, first, and its arguments so that the shell passes each on
   * as it is.
   */
  readonly format: (
    argv: readonly [string, ...string[]],
  ) => AutoMovieViewerInspector.ICommandText;
}
