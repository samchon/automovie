# packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanAgenda.ts#AutoMovieMotionHumanAgenda.command

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanAgenda.ts#AutoMovieMotionHumanAgenda.command

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanAgenda.ts#AutoMovieMotionHumanAgenda.command #a267feb Opened the method, executeMotionBlock.ts, prepareAgendaGeneration.ts and planAgenda.ts. -->

Motion primitive for background actors working at stations. It returns `IAutoMovieMotionAgendaCommand`, the `agenda` command carrying the source, the declared agenda and the routes binding name, and calls nothing.

The motion compiler runs it: the `agenda` case of `packages/motions/src/internal/motion-compiler/executeMotionBlock.ts#executeMotionBlock` reuses or plans an occurrence with `packages/motions/src/internal/motion-compiler/agenda/prepareAgendaGeneration.ts#prepareAgendaGeneration`, and `packages/motions/src/internal/agenda/planAgenda.ts#planAgenda` runs the walks, queues, carries and station hours as a discrete-event simulation over the bound routes.
