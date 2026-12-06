import type { IAutoMovieCaptureStorage } from "@automovie/interface";

/**
 * Read a capture record file and parse its JSON, rejecting text that is not
 * JSON as not a capture record, with the parse error as its cause.
 */
export async function readCaptureRecordFile(
  storage: IAutoMovieCaptureStorage,
  path: string,
): Promise<unknown> {
  const text: string = new TextDecoder().decode(await storage.readFile(path));
  try {
    return JSON.parse(text);
  } catch (error) {
    throw new Error(`${path} is not a capture record`, { cause: error });
  }
}
