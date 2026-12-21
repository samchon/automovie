import { profileCompiledBall } from "./profileCompiledBall";
import { profileCompiledPause } from "./profileCompiledPause";

/** Operations sharing one compiled plan also share its timed replay. */
export const profileCompilerFixtures = [
  {
    id: "compiler:bounce",
    motions: ["AutoMovieCompilerMotion.program"],
    prepare: profileCompiledBall,
    actionCount: undefined,
  },
  {
    id: "compiler:pause",
    motions: ["AutoMovieCompilerMotion.prepare"],
    prepare: profileCompiledPause,
    actionCount: 3,
  },
];
