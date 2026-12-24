import type { IAutoMovieCompilerInspection } from "@automovie/interface";

import { activeAllowances } from "../../internal/inspection/activeAllowances";
import { assessBalance } from "../../internal/inspection/assessBalance";
import { classifyContact } from "../../internal/inspection/classifyContact";
import { measureContact } from "../../internal/inspection/measureContact";
import { measureContinuity } from "../../internal/inspection/measureContinuity";
import { measureJointLimits } from "../../internal/inspection/measureJointLimits";
import { measureScene } from "../../internal/inspection/measureScene";
import { measureSweep } from "../../internal/inspection/measureSweep";
import { prepareSkeleton } from "../../internal/inspection/prepareSkeleton";

/** Measurements over already placed world geometry and film-second intervals. */
export const AutoMoviePhysicsInspection: Omit<IAutoMovieCompilerInspection, "simulation"> = Object.freeze(
  {
    balance: assessBalance,
    jointLimits: measureJointLimits,
    contact: measureContact,
    continuity: measureContinuity,
    sweep: measureSweep,
    scene: measureScene,
    allowances: activeAllowances,
    classify: classifyContact,
    skeleton: prepareSkeleton,
  },
);
