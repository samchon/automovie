import type { IAutoMovieCaptureCompleteRecord } from "@automovie/interface";

import { encodeCaptureRecordJson } from "./encodeCaptureRecordJson";

/**
 * Serialize a complete capture record as compact JSON, falling back to chunked
 * UTF-8 encoding if the serialized text exceeds V8's string length limit.
 */
export function serializeCaptureRecord(
  record: IAutoMovieCaptureCompleteRecord,
): string | Uint8Array {
  try {
    return JSON.stringify(record);
  } catch (error: unknown) {
    if (error instanceof RangeError) return encodeCaptureRecordJson(record);
    throw error;
  }
}
