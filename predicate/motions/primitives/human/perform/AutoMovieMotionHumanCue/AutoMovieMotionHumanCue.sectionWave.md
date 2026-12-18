# packages/motions/src/primitives/human/perform/AutoMovieMotionHumanCue.ts#AutoMovieMotionHumanCue.sectionWave

## @evidence ../../../../../../packages/motions/src/primitives/human/perform/AutoMovieMotionHumanCue.ts#AutoMovieMotionHumanCue.sectionWave

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/human/perform/AutoMovieMotionHumanCue.ts#AutoMovieMotionHumanCue.sectionWave #127fb2b Opened the method, placeSectionWaveCues.ts and placeCueTrack.ts. -->

Motion primitive for the cue track of a section wave. It passes the authored sections to `packages/motions/src/internal/motion-compiler/film/cues/placeSectionWaveCues.ts#placeSectionWaveCues` and returns its result.

The Motion compiler places the seconds there, from the authored times or as origin plus distance over speed, and refuses a section that runs backward. The same service serves a declared `sectionWave` track when `placeCueTrack` lowers a film's cues. The primitive computes nothing.
