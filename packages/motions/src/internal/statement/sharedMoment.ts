import type { IAutoMovieInstantReference } from "@automovie/interface";

import { clockNumber } from "./clockNumber";
import { sharedNumber } from "./sharedNumber";

/** Name numeric fields of a reference. A single clock keeps explicit keys and tables local. */
export function sharedMoment(
  id: string,
  moment: IAutoMovieInstantReference,
  pass?: true,
  mode: "shared" | "clock" = "shared",
): IAutoMovieInstantReference {
  const bind: typeof sharedNumber = mode === "clock" ? clockNumber : sharedNumber;
  if (moment.type !== "between")
    return moment.offset === undefined || typeof moment.offset === "number"
      ? moment
      : { ...moment, offset: bind(`${id}.offset`, moment.offset, pass) };
  return {
    ...moment,
    from: sharedMoment(`${id}.from`, moment.from, pass, mode),
    to: sharedMoment(`${id}.to`, moment.to, pass, mode),
    share: bind(`${id}.share`, moment.share, pass),
    ...(moment.of === undefined ? {} : { of: bind(`${id}.of`, moment.of, pass) }),
  };
}
