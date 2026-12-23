import type { IAutoMovieInspectionPass } from "@automovie/interface";

import { admitPassValue } from "./admitPassValue";
import { writePassToken } from "./writePassToken";

/**
 * Write the settings of a pass as the text `readPassSettings` reads, or null
 * when every one has its default. A parameter left out has its default, and the
 * defaults at the end of the order are not written.
 *
 * @throws When a value is not one its parameter takes, or the pass has no
 *   parameter of its name.
 */
export function writePassSettings(
  pass: Pick<IAutoMovieInspectionPass, "id" | "parameters">,
  values: IAutoMovieInspectionPass.IValues,
): string | null {
  for (const id of Object.keys(values))
    if (
      !pass.parameters.some(
        (parameter: IAutoMovieInspectionPass.IParameter): boolean =>
          parameter.id === id,
      )
    )
      throw new Error(`Inspection ${pass.id} has no setting "${id}"`);
  const tokens: string[] = [];
  let stated: number = 0;
  for (const parameter of pass.parameters) {
    const value: number | string | boolean = admitPassValue(
      pass.id,
      parameter,
      values[parameter.id] ?? parameter.default,
    );
    tokens.push(writePassToken(parameter, value));
    if (value !== parameter.default) stated = tokens.length;
  }
  if (stated === 0) return null;
  const [first, ...rest]: string[] = tokens.slice(0, stated);
  return rest.length === 0 ? first! : `${first}:${rest.join(",")}`;
}
