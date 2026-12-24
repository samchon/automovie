import type { IAutoMovieStagingCompilation } from "@automovie/interface";

import { recordMotion } from "./recordMotion";

/** Record in a page the motion that the host compiled. */
export async function readMotionRecord(url: string): Promise<readonly unknown[]> {
  const entry: { default: IAutoMovieStagingCompilation } = await import(url);
  return recordMotion(entry.default.motion);
}
