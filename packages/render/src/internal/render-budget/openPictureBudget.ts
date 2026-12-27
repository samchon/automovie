import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import type { IAutoMovieRenderCost } from "../../renderBudgetPreflight/IAutoMovieRenderCost";
import type { IAutoMovieRenderCostLimit } from "../../renderBudgetPreflight/IAutoMovieRenderCostLimit";
import type { IAutoMovieRenderMeasurePictureProps } from "../../renderBudgetPreflight/IAutoMovieRenderMeasurePictureProps";
import type { IPictureBudget } from "./IPictureBudget";
import type { IRenderMeter } from "./IRenderMeter";
import { appendCostFindings } from "./appendCostFindings";
import { openRenderMeter } from "./openRenderMeter";
import { startGraphicsTimer } from "./startGraphicsTimer";

/**
 * Open the budget of one picture. The work of the GPU is timed only when a
 * limit asks for it, since its answer comes later than the picture.
 */
export function openPictureBudget(
  props: Omit<IAutoMovieRenderMeasurePictureProps<unknown>, "draw"> & {
    readonly context: WebGL2RenderingContext;
    readonly limits: readonly IAutoMovieRenderCostLimit[];
  },
): IPictureBudget {
  const { context, limits } = props;
  const meter: IRenderMeter = openRenderMeter(props);
  const timed: boolean = limits.some(({ cost }): boolean => cost === "gpuTime");
  const spans: Promise<number | null>[] = [];
  let costs: IAutoMovieRenderCost[] = [];

  function start(): () => void {
    const timer: (() => Promise<number | null>) | null = timed
      ? startGraphicsTimer(context)
      : null;
    meter.start();
    return (): void => {
      meter.stop();
      if (timer !== null) spans.push(timer());
    };
  }
  return {
    draw: <Output>(draw: () => Output): Output => {
      const stop: () => void = start();
      try {
        return draw();
      } finally {
        stop();
        // Read now: the next picture may change what the context holds. Only a cost
        // over its limit is told with its owners.
        costs = meter.costs((name: string, value: number | null): boolean =>
          value !== null &&
          limits.some(({ cost, maximum }): boolean => cost === name && value > maximum),
        );
      }
    },
    prepare: async <Output>(draw: () => Promise<Output>): Promise<Output> => {
      const stop: () => void = start();
      try {
        return await draw();
      } finally {
        stop();
      }
    },
    judge: async (
      packet,
      scope,
      time,
    ): Promise<IAutoMovieInspectionDiagnostics> => {
      let gpuTime: number | null = timed ? 0 : null;
      for (const seconds of await Promise.all(spans))
        gpuTime = seconds === null || gpuTime === null ? null : gpuTime + seconds;
      return appendCostFindings(
        packet,
        scope,
        time,
        [
          costs.map((cost): IAutoMovieRenderCost =>
            cost.name === "gpuTime" ? { ...cost, value: gpuTime } : cost,
          ),
        ],
        limits,
      );
    },
  };
}
