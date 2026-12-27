import type { IAutoMovieFrameBody } from "@automovie/interface";

import type { IAutoMovieMotionBody } from "../../templates/IAutoMovieMotionBody";
import { bodyOf } from "./bodyOf";

/** A link or a site of a body, or its root. */
export function onPart(
  body: IAutoMovieMotionBody,
  frame?: string,
): IAutoMovieFrameBody {
  return {
    type: "body",
    body: bodyOf.id(body),
    ...(frame === undefined ? {} : { frame: bodyOf.part(body, frame) }),
  };
}
