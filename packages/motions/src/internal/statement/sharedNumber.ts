import type { IAutoMovieStagingNumber } from "@automovie/interface";

/** Bind a staged expression as a whole. A literal or an existing name needs no binding. */
export function sharedNumber(
  id: string,
  number: IAutoMovieStagingNumber,
  pass?: true,
): IAutoMovieStagingNumber {
  if (typeof number === "number" || number.type === "shared") return number;
  return pass === undefined
    ? { type: "shared", id, number }
    : { type: "shared", id, number, pass };
}
