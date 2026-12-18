# packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.ts#AutoMovieMotionHumanHand.voice

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.ts#AutoMovieMotionHumanHand.voice

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanHand.ts#AutoMovieMotionHumanHand.voice #cd25323 Read the function, declareHumanVoicedContacts and the operand dispatch in full. -->

This Motion primitive declares playing a score on the keys or strings of an instrument. It returns an `IAutoMovieMotionHumanPartPressSites` of operand type `pressSites` with the notes' contacts, the instants and, when one hand is named, that side.

`packages/motions/src/internal/hand/declareHumanVoicedContacts.ts#declareHumanVoicedContacts` turns each note into contacts: a key site numbered from the pitch, a string site, or a stopped fret on the strings that can sound the pitch, with a plucking contact of the other hand. The fret number is the pitch minus the string's open pitch, which is arithmetic on the notes, not motion. The `pressSites` operand is not served by `packages/motions/src/internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand` yet.
