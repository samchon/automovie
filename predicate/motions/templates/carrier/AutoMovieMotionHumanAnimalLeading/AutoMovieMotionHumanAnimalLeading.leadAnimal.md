# packages/motions/src/templates/carrier/AutoMovieMotionHumanAnimalLeading.ts#AutoMovieMotionHumanAnimalLeading.leadAnimal

## @evidence ../../../../../packages/motions/src/templates/carrier/AutoMovieMotionHumanAnimalLeading.ts#AutoMovieMotionHumanAnimalLeading.leadAnimal

<!-- @evidenceReview ../../../../../packages/motions/src/templates/carrier/AutoMovieMotionHumanAnimalLeading.ts#AutoMovieMotionHumanAnimalLeading.leadAnimal #afe8c2b Opened the method, handleGrip.ts and CARRIED_HANDS.ts. -->

Motion template that closes one hand on an animal's lead over the entered walk. Paths are under `packages/motions/src/`. It declares an approach, hold and let-go clock from the caller's duration and transition, takes one grip on the animal's site from `internal/carrier/handleGrip.ts#handleGrip`, and runs `internal/carrier/CARRIED_HANDS.ts#CARRIED_HANDS`, a composition built by `internal/motion-compiler/prepareBuiltinMotion.ts#prepareBuiltinMotion` as an overlay on the entered base. The reach and the grip that follows the moving site are computed by `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
