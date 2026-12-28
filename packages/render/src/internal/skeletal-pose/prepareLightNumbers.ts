import type { IAutoMovieModelOutputLight } from "@automovie/interface";

import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import { applySceneLightState } from "../environment-lighting/applySceneLightState";
import type { IDrivenNumber } from "./IDrivenNumber";

/**
 * Prepare the numbers of a light of a model that channels may move, or `null` for one
 * that its kind does not have.
 *
 * A light without a limit states a range of 0. One whose range is driven down to 0 lights
 * nothing.
 */
export function prepareLightNumbers(
  { stated, light }: IAutoMovieRenderModelObject.ILight,
): (property: IAutoMovieModelOutputLight["property"]) => IDrivenNumber | null {
  let emission: number = 1;
  let range: number = "range" in stated ? stated.range : 0;
  let lastEmission: number = Number.NaN;
  let lastRange: number = Number.NaN;
  function draw(): void {
    if (!("range" in stated)) {
      applySceneLightState(light, {
        ...stated,
        intensity: stated.intensity * emission,
      });
      return;
    }
    const dark: boolean = range <= 0 && stated.range > 0;
    applySceneLightState(light, {
      ...stated,
      intensity: dark ? 0 : stated.intensity * emission,
      range: dark ? stated.range : Math.max(0, range),
    });
  }
  return (property): IDrivenNumber | null => {
    if (property === "emission")
      return {
        rest: 1,
        write: (value): void => {
          const next: number = Math.max(0, value);
          if (Object.is(next, lastEmission)) return;
          lastEmission = next;
          emission = next;
          draw();
        },
      };
    return "range" in stated
      ? {
          rest: stated.range,
          write: (value): void => {
            if (Object.is(value, lastRange)) return;
            lastRange = value;
            range = value;
            draw();
          },
        }
      : null;
  };
}
