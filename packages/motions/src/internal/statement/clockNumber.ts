import type { IAutoMovieStagingNumber } from "@automovie/interface";

import { sharedNumber } from "./sharedNumber";

/** Distinguish independent unkeyed draws in otherwise identical time references. */
export function clockNumber(
  id: string,
  value: IAutoMovieStagingNumber,
  pass?: true,
): IAutoMovieStagingNumber {
  if (typeof value === "number" || value.type === "table" ||
      (value.type === "drawn" && value.key !== undefined)) return value;
  return sharedNumber(id, value, pass);
}
