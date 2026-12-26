import type { IAutoMovieInspectionPass } from "@automovie/interface";

import { readInspectionNumber } from "../inspection-identity/readInspectionNumber";
import { unescapeInspectionText } from "../inspection-identity/unescapeInspectionText";
import { admitPassValue } from "./admitPassValue";
import { writePassToken } from "./writePassToken";

/**
 * Read one value from the text of a request.
 *
 * @throws When the parameter does not take it, naming what it takes.
 */
export function readPassToken(
  pass: string,
  parameter: IAutoMovieInspectionPass.IParameter,
  text: string,
): number | string | boolean {
  switch (parameter.type) {
    case "number":
      return admitPassValue(
        pass,
        parameter,
        readInspectionNumber(text) ?? text,
      );
    case "choice":
      return admitPassValue(
        pass,
        parameter,
        parameter.choices.find(
          ({ id }: IAutoMovieInspectionPass.IOption): boolean =>
            writePassToken(parameter, id) === text,
        )?.id ?? (parameter.extensible === true ? unescapeInspectionText(text) : text),
      );
    case "switch":
      return admitPassValue(
        pass,
        parameter,
        text === "1" || text === "true"
          ? true
          : text === "0" || text === "false"
            ? false
            : text,
      );
  }
}
