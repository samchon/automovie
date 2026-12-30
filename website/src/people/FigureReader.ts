import { FigureWork, type IFigureWork } from "./FigureWork";
import type { IFigure } from "./IPerson";
import type { IBuiltFigure } from "./buildFigure";

interface IFigureResult extends IBuiltFigure {
  request: number;
  work: IFigureWork;
  received: number;
}

/** Run one fresh construction at a time, giving input a turn between stages. */
export class FigureReader {
  private cancel?: () => void;

  public read(input: { request: number; figure: IFigure }, signal: AbortSignal): Promise<IFigureResult> {
    signal.throwIfAborted();
    this.close();
    const start = performance.now();
    const request = input.request;
    const figure = { ...input.figure };
    const work = new FigureWork();
    return new Promise((resolve, reject) => {
      let stages: Iterator<void, IBuiltFigure> | undefined;
      let timer: ReturnType<typeof setTimeout> | undefined;
      const release = () => {
        clearTimeout(timer);
        signal.removeEventListener("abort", abort);
        this.cancel = undefined;
      };
      const abort = () => {
        release();
        try {
          stages?.return?.();
        } finally {
          reject(signal.reason ?? new DOMException("Build cancelled", "AbortError"));
        }
      };
      this.cancel = abort;
      signal.addEventListener("abort", abort, { once: true });

      // Keep the SDK out of prebuilt selections. An import can finish after close or another edit.
      import("./buildFigure").then(
        ({ buildFigure }) => {
          if (this.cancel !== abort) return;
          const build = buildFigure(figure, work);
          stages = build;
          const advance = () => {
            if (this.cancel !== abort) return;
            const began = performance.now();
            const step = build.next();
            const received = performance.now();
            work.computeMs += received - began;
            if (!step.done) {
              timer = setTimeout(advance, 0);
              return;
            }
            work.roundTripMs = received - start;
            release();
            resolve({ request, ...step.value, work: { ...work }, received });
          };
          timer = setTimeout(advance, 0);
        },
        (error: unknown) => {
          if (this.cancel !== abort) return;
          release();
          reject(error);
        },
      );
    });
  }

  public close(): void {
    this.cancel?.();
  }
}
