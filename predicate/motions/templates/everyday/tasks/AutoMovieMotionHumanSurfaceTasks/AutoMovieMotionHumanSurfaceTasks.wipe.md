# packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanSurfaceTasks.ts#AutoMovieMotionHumanSurfaceTasks.wipe

## @evidence ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanSurfaceTasks.ts#AutoMovieMotionHumanSurfaceTasks.wipe

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanSurfaceTasks.ts#AutoMovieMotionHumanSurfaceTasks.wipe #4c82807 Opened the method, wipeSurface.ts, performLayered.ts, prepareBuiltinMotion.ts and prepareHumanOperand.ts. -->

Motion template for wiping a level surface. Paths are under `packages/motions/src/`. `internal/tasks/wipeSurface.ts#wipeSurface` asks `AutoMovieMotionHumanDominance.hand` for the hand, states the surface frame, a circle trace with share-of-forearm radius, the travel and trace-length requests, the arm and any balance from primitives, and runs `internal/layered-action/performLayered.ts#performLayered`, whose fixed layered composition is built by `internal/motion-compiler/prepareBuiltinMotion.ts#prepareBuiltinMotion`. The arm on the path is solved by `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
