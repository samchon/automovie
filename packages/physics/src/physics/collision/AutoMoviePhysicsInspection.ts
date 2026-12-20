import type { IAutoMovieCompilerInspection } from "@automovie/interface";

import { activeAllowances } from "../../internal/inspection/activeAllowances";
import { classifyContact } from "../../internal/inspection/classifyContact";
import { measureContact } from "../../internal/inspection/measureContact";
import { measureContinuity } from "../../internal/inspection/measureContinuity";
import { measureScene } from "../../internal/inspection/measureScene";
import { measureSweep } from "../../internal/inspection/measureSweep";
import { prepareSkeleton } from "../../internal/inspection/prepareSkeleton";

/** Measurements over already placed world geometry and film-second intervals. */
export const AutoMoviePhysicsInspection: IAutoMovieCompilerInspection = Object.freeze({
  contact: measureContact,
  continuity: measureContinuity,
  sweep: measureSweep,
  scene: measureScene,
  allowances: activeAllowances,
  classify: classifyContact,
  skeleton: prepareSkeleton,
});
