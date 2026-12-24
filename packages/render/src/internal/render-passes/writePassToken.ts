import type { IAutoMovieInspectionPass } from "@automovie/interface";

/**
 * One value as the text of a request. A switch is `1` or `0`, and a character
 * of a choice that the grammar uses is its percent code.
 */
export function writePassToken(
  parameter: IAutoMovieInspectionPass.IParameter,
  value: number | string | boolean,
): string {
  switch (parameter.type) {
    case "number":
      return String(value);
    case "switch":
      return value === true ? "1" : "0";
    case "choice":
      return String(value).replace(
        /[%:,;\s]/gu,
        (character: string): string => encodeURIComponent(character),
      );
  }
}
