import type { IAutoMovieInspectionPass } from "@automovie/interface";

import { readPassToken } from "./readPassToken";

/**
 * Read the settings of a pass from the text of a request.
 *
 * The values stand in the parameters' order: the first alone, then after a
 * colon the others separated by commas, such as `inverse:0.5,20`. Those left
 * out at the end, and all of them without a text, have their defaults.
 *
 * @throws When a value is not one its parameter takes, or there are more values
 *   than parameters.
 */
export function readPassSettings(
  pass: Pick<IAutoMovieInspectionPass, "id" | "parameters">,
  text?: string | null,
): IAutoMovieInspectionPass.IValues {
  const values: Record<string, number | string | boolean> = {};
  for (const parameter of pass.parameters)
    values[parameter.id] = parameter.default;
  if (text === undefined || text === null) return values;
  const colon: number = text.indexOf(":");
  const tokens: string[] =
    colon === -1
      ? [text]
      : [text.slice(0, colon), ...text.slice(colon + 1).split(",")];
  if (tokens.length > pass.parameters.length)
    throw new Error(
      `Inspection ${pass.id} "${text}" gives ${tokens.length} settings, and the pass takes ${pass.parameters.length}`,
    );
  for (const [index, token] of tokens.entries()) {
    const parameter: IAutoMovieInspectionPass.IParameter =
      pass.parameters[index]!;
    values[parameter.id] = readPassToken(pass.id, parameter, token.trim());
  }
  return values;
}
