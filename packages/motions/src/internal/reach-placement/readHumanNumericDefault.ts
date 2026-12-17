import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
} from "@automovie/interface";

import { defaultsValue } from "../defaults/defaultsValue";
import { readHumanDefaultNumber } from "./readHumanDefaultNumber";

export function readHumanNumericDefault(
  context: IAutoMovieMotionHumanActionContext,
  key: IAutoMovieMotionHumanDefault.Key,
): IAutoMovieMotionHumanDefault.INumbered {
  const valued: IAutoMovieMotionHumanDefault.IValued =
    defaultsValue(context, { key });
  // Every give key holds a number; only the recourse ladder holds a list.
  return {
    value: readHumanDefaultNumber(valued),
    use: valued.use,
  };
}
