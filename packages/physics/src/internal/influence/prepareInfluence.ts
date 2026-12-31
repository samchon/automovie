import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import type { IFinding } from "../findings/IFinding";
import { answerWith } from "../findings/answerWith";
import { createFinding } from "../findings/createFinding";
import { createReader } from "./createReader";
import type { createWaveFrameCache } from "./createWaveFrameCache";
import { orderInterval } from "./orderInterval";
import { prepareInfluences } from "./prepareInfluences";

/** Prepare what acts on one body as functions of its state. */
export function prepareInfluence(
  { body, laws, gravity, interval: asked, tolerance }: AutoMoviePhysicsInfluencePreparing.IProps,
  waveCache?: ReturnType<typeof createWaveFrameCache>,
): IAutoMovieStagingResult<AutoMoviePhysicsInfluencePreparing.IReader, AutoMoviePhysicsInfluencePreparing.IReader> {
  const producer: string = "AutoMoviePhysicsInfluencePreparing.prepare";
  const told: IFinding[] = [];
  const interval: IAutoMovieMotionInterval = orderInterval(
    producer,
    asked,
    told,
  );
  const width: number = tolerance > 0 ? tolerance : NEAR;
  if (width !== tolerance)
    told.push(createFinding(producer, "range", tolerance, "a distance above 0 metres", `Without a depth that counts as met, a level face would enter a fluid with a jump. ${width} metres are taken.`, "Give the distance that counts as met."));
  // A told frame may change between two independent reads at the same second.
  const sample: NonNullable<Parameters<typeof prepareInfluences>[5]> = { epoch: 0, told: new Map() };
  const acceleration = { x: gravity.x, y: gravity.y, z: gravity.z };
  const { influences, pushes } = prepareInfluences(
    producer,
    { bodies: [body], laws, gravity: acceleration, interval },
    told,
    width,
    waveCache,
    sample,
  );
  return answerWith(
    createReader(body, laws, interval, influences, pushes, sample, acceleration),
    told,
  );
}

/** Metres of depth that count as met when the request admits none. A guess, which the finding names. */
const NEAR: number = 0.001;
