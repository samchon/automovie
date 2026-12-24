import type { IAutoMovieInspectionPass } from "@automovie/interface";

/** Whether a pass reads a parameter under the given values. */
export function appliesPassParameter(
  parameter: IAutoMovieInspectionPass.IParameter,
  values: IAutoMovieInspectionPass.IValues,
): boolean {
  return (
    parameter.when === undefined ||
    parameter.when.values.includes(values[parameter.when.parameter]!)
  );
}
