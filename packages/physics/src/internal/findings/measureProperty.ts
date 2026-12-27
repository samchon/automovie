import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { IFinding } from "./IFinding";
import { createFinding } from "./createFinding";

/** Evaluate a nonnegative material property only after reporting every invalid input in argument order. */
export function measureProperty(
  producer: string,
  inputs: readonly (readonly [name: string, value: number, unit: string, minimum: "positive" | "nonnegative"])[],
  calculate: () => number,
  minimumResult: "positive" | "nonnegative" = "nonnegative",
): IAutoMovieStagingResult<number> {
  const errors: IFinding[] = [];
  for (const [name, value, unit, minimum] of inputs) {
    if ((minimum === "positive" ? value > 0 : value >= 0) && value < Infinity)
      continue;
    errors.push(
      createFinding(
        producer,
        "range",
        value,
        `a ${minimum} ${name} in ${unit}`,
        `${name} is ${value} ${unit}. The property cannot be calculated.`,
        `Supply a ${minimum} ${name}.`,
      ),
    );
  }
  if (errors.length > 0) return { success: false, value: null, errors };
  const value: number = calculate();
  // A positive product can round to zero even when both measurements fit.
  if (
    (minimumResult === "positive" ? value > 0 : value >= 0) &&
    value < Infinity
  )
    return { success: true, value };
  return {
    success: false,
    value: null,
    errors: [createFinding(
      producer, "range", null, "a representable material property",
      "The calculated property lies outside the numerical range of the material law.",
      "Check the magnitudes and units of the supplied measurements.",
    )],
  };
}
