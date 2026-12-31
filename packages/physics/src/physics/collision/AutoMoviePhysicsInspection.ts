import type { IAutoMovieCompilerInspection } from "@automovie/interface";

import { activeAllowances } from "../../internal/inspection/activeAllowances";
import { classifyContact } from "../../internal/inspection/classifyContact";
import { measureScene } from "../../internal/inspection/measureScene";
import { measureSweep } from "../../internal/inspection/measureSweep";

/** Measurements over already placed world geometry and film-second intervals. */
export const AutoMoviePhysicsInspection: Omit<IAutoMovieCompilerInspection, "continuity"> = Object.freeze(
  {
    sweep: measureSweep,
    scene: measureScene,
    allowances: activeAllowances,
    classify: classifyContact,
  },
);
