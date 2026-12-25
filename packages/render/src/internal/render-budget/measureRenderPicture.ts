import type { IAutoMovieRenderCost } from "../../renderBudgetPreflight/IAutoMovieRenderCost";
import type { IAutoMovieRenderMeasurePictureProps } from "../../renderBudgetPreflight/IAutoMovieRenderMeasurePictureProps";
import type { IRenderMeter } from "./IRenderMeter";
import { openRenderMeter } from "./openRenderMeter";

/** Draw one picture and measure what it took. */
export function measureRenderPicture<Output>(
  props: IAutoMovieRenderMeasurePictureProps<Output>,
): { output: Output; costs: IAutoMovieRenderCost[] } {
  const meter: IRenderMeter = openRenderMeter(props);
  meter.start();
  let output: Output;
  try {
    output = props.draw();
  } finally {
    meter.stop();
  }
  return { output, costs: meter.costs() };
}
