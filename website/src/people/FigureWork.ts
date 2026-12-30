import type { IAutoMovieCompilerExecution } from "@automovie/compiler";

import type { preparePerson } from "./preparePerson";

const TIMED = new Set([
  "human.admittedParameters", "human.rigPlacement", "human.parameterRig", "human.skinSurface",
  "human.boundSkin", "human.garmentMeasurements", "human.worn", "human.covered",
  "human.skinPaint", "human.appearanceReader", "human.appearanceSurface", "human.appearance",
]);

/** One fresh build. All query counts, including reuse, are internal to this request. */
export class FigureWork {
  public failedAt?: NonNullable<ReturnType<typeof preparePerson>["failed"]>["stage"] | "exception";
  /** Time in construction stages, excluding waits for browser input. */
  public computeMs = 0;
  /** From the read call through delivery, including module loading and yields. */
  public roundTripMs?: number;
  public execute = 0;
  public reuse = 0;
  public verify = 0;
  public evict = 0;
  public service = 0;

  /** Inclusive query times overlap. No query isolates the trimmed mesh with final normals before binding. */
  public readonly queryMs: Record<string, number> = {};

  public observe({ type, name }: IAutoMovieCompilerExecution, onComplete?: (close: () => void) => void): void {
    ++this[type];
    if ((type !== "execute" && type !== "service") || !onComplete || !TIMED.has(name)) return;
    const start = performance.now();
    onComplete(() => {
      this.queryMs[name] = (this.queryMs[name] ?? 0) + (performance.now() - start);
    });
  }
}

/** Measurements published with the figure, without the observer. */
export type IFigureWork = Omit<FigureWork, "observe">;
