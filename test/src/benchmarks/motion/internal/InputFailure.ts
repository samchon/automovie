/** A stopped input has a history, but none of its incomplete measurements count. */
export class InputFailure extends Error {
  /** Requests reached, reports collected and work observed before the failure. */
  public readonly progress: {
    readonly phase: "setup" | "request" | "teardown" | "report";
    readonly case?: string;
    readonly reached: readonly string[];
    readonly reported: readonly (string | undefined)[];
    readonly unreached: readonly (string | undefined)[];
    readonly totalWork?: Readonly<Record<string, number>>;
  };

  public constructor(error: unknown, progress: InputFailure["progress"]) {
    super(error instanceof Error ? error.message : String(error), {
      cause: error,
    });
    this.progress = progress;
  }
}
