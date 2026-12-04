import { AutoMovieEngineMotionFrame } from "@automovie/engine";
import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { IEntityBinding } from "./IEntityBinding";
import type { HumanFrameAt } from "./HumanFrameAt";
import type { IEntityReader } from "./IEntityReader";

/** Bind the fixed target once or use its shape to read the current values. */
export function prepareFrameTargetTransform(
  scope: IEntityBinding["scope"],
  read: IEntityReader,
): HumanFrameAt {
  const transform = AutoMovieEngineMotionFrame.prepareTransform(
    scope,
    read.shape,
  );
  if (read.fixed !== undefined) return transform(read.fixed);
  return (film, input): IAutoMovieRigidTransform =>
    transform(read.at(film, input))(film, input);
}
