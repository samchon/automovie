# packages/motions/src/primitives/human/perform/AutoMovieMotionHumanCue.ts#AutoMovieMotionHumanCue.dialogue

## @evidence ../../../../../../packages/motions/src/primitives/human/perform/AutoMovieMotionHumanCue.ts#AutoMovieMotionHumanCue.dialogue

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/human/perform/AutoMovieMotionHumanCue.ts#AutoMovieMotionHumanCue.dialogue #c207516 Opened the method, placeDialogueCues.ts and placeCueTrack.ts. -->

Motion primitive for a dialogue track. It hands the screenplay's lines to `packages/motions/src/internal/motion-compiler/film/cues/placeDialogueCues.ts#placeDialogueCues`.

That compiler service checks each line's interval, id and marks, names the line, accent, phrase-end and mark instants, and orders them. A declared `dialogue` track takes the same service through `placeCueTrack`. The primitive computes nothing.
