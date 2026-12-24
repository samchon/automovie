import type { IAutoMovieMotionInterval, IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import type { IFinding } from "../findings/IFinding";
import { answerWith } from "../findings/answerWith";
import { createReader } from "./createReader";
import { orderInterval } from "./orderInterval";
import { prepareInfluences } from "./prepareInfluences";

/** Prepare what acts on one body as functions of its state. */
export function prepareInfluence(
  { body, laws, gravity, interval: asked }: AutoMoviePhysicsInfluencePreparing.IProps,
): IAutoMovieStagingResult<AutoMoviePhysicsInfluencePreparing.IReader, AutoMoviePhysicsInfluencePreparing.IReader> {
  const producer: string = "AutoMoviePhysicsInfluencePreparing.prepare";
  const told: IFinding[] = [];
  const interval: IAutoMovieMotionInterval = orderInterval(producer, asked, told);
  const { influences, pushes } = prepareInfluences(producer, { bodies: [body], laws, gravity, interval }, told);
  return answerWith(createReader(body, laws, interval, influences, pushes.map(({ law }) => law.during.start)), told);
}
