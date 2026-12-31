import type { IAutoMovieCapturePlanRequest } from "@automovie/interface";

import { INSPECTION_SEPARATORS } from "../inspection-identity/INSPECTION_SEPARATORS";
import { formatCapturePlanRequest } from "./formatCapturePlanRequest";

/**
 * Write a request as the query of an address. The marks of the request grammar
 * stay readable, because none of them means anything inside a query's value.
 *
 * @returns The query without a leading `?`, empty for the default request.
 */
export function formatCaptureAddress(
  request: IAutoMovieCapturePlanRequest,
): string {
  return formatCapturePlanRequest(request)
    .map(([key, value]: readonly [string, string]): string =>
      value === "" ? encode(key) : `${encode(key)}=${encode(value)}`,
    )
    .join("&");
}

/** Every mark the grammar writes, as a query encodes it and as itself. */
const READABLE: ReadonlyMap<string, string> = new Map<string, string>(
  Array.from(`${INSPECTION_SEPARATORS}/`, (mark: string): [string, string] => [
    encodeURIComponent(mark),
    mark,
  ]),
);

function encode(text: string): string {
  return encodeURIComponent(text).replace(
    /%[0-9A-F]{2}/gu,
    (code: string): string => READABLE.get(code) ?? code,
  );
}
