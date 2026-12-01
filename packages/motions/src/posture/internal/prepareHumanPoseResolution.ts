import type { IAutoMoviePoseResolution } from "@automovie/interface";

import { readHumanPoseResolution } from "./readHumanPoseResolution";

/*
 * The exact-FK reader of one synchronous person evaluation: the reader its
 * parent lends (`IAutoMoviePoseResolution.ISource`), or a fresh native reader
 * where none is lent. Release the returned getter with that evaluation; it must
 * not enter a retained plan, body fit entry or public result closure.
 * Parameter source: The parent evaluation's reader or its getter; absent, a fresh
 * native reader.
 * Returns: The getter of the evaluation's reader.
 */
export function prepareHumanPoseResolution(
  source?: IAutoMoviePoseResolution.ISource,
): IAutoMoviePoseResolution.Getter {
  const reader: IAutoMoviePoseResolution = readHumanPoseResolution(source);
  return (): IAutoMoviePoseResolution => reader;
}
