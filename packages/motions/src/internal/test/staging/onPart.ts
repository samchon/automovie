import type { IAutoMovieFrameBody } from "@automovie/interface";

/** A link or a site of a body, or its root. */
export function onPart(body: string, frame?: string): IAutoMovieFrameBody {
  return { type: "body", body, ...(frame === undefined ? {} : { frame }) };
}
