# packages/motions/src/primitives/human/perform/AutoMovieMotionHumanStyle.ts#AutoMovieMotionHumanStyle.reaches

## @evidence ../../../../../../packages/motions/src/primitives/human/perform/AutoMovieMotionHumanStyle.ts#AutoMovieMotionHumanStyle.reaches

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/human/perform/AutoMovieMotionHumanStyle.ts#AutoMovieMotionHumanStyle.reaches #f6ffd36 Opened the method, reaches.ts, reachArmSwing.ts, reachEffort.ts and reachManner.ts. -->

Report on declarations: which stated style preferences fill an action's own control. It calls `packages/motions/src/internal/human-performance-reading/human-performance-style/reaches.ts#reaches`.

That function and `reachArmSwing`, `reachEffort` and `reachManner` beside it only test whether the family admits a preference and whether the authored parameters already set it. They read the family name, the parameters and the style, never a body, scene or neighbouring action, so there is no value the compiler would have to recompute.
