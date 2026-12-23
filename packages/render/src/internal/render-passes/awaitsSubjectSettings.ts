import type { IAutoMovieInspectionPass } from "@automovie/interface";

import { splitPassSettings } from "./splitPassSettings";
import { writePassToken } from "./writePassToken";

/**
 * Whether a settings text names a value that only the subject can know: one no
 * built-in pass has, of a parameter a subject may add values to.
 */
export function awaitsSubjectSettings(
  pass: Pick<IAutoMovieInspectionPass, "parameters">,
  text: string,
): boolean {
  return splitPassSettings(text).some(
    (token: string, index: number): boolean => {
      const parameter: IAutoMovieInspectionPass.IParameter | undefined =
        pass.parameters[index];
      return (
        token !== "" &&
        parameter?.type === "choice" &&
        parameter.extensible === true &&
        !parameter.choices.some(
          ({ id }: IAutoMovieInspectionPass.IOption): boolean =>
            writePassToken(parameter, id) === token,
        )
      );
    },
  );
}
