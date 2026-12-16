import { profileCompiledBall } from "./profileCompiledBall";
import { profileCompiledPause } from "./profileCompiledPause";

/** Operations sharing one compiled plan also share its timed replay. */
export const profileCompilerFixtures = [
  {
    id: "compiler:bounce",
    motions: ["AutoMovieMotionFactory.scope", "AutoMovieMotionCompiler.compile"],
    prepare: profileCompiledBall,
    actionCount: undefined,
  },
  {
    id: "compiler:pause",
    motions: ["AutoMovieMotionCompiler.human"],
    prepare: profileCompiledPause,
    actionCount: 3,
  },
];
