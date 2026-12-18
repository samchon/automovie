# packages/archetypes/src/animals/domestic/AutoMovieArchetypeQuadruped.ts#AutoMovieArchetypeQuadruped.create

## @evidence ../../../../../packages/archetypes/src/animals/domestic/AutoMovieArchetypeQuadruped.ts#AutoMovieArchetypeQuadruped.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/animals/domestic/AutoMovieArchetypeQuadruped.ts#AutoMovieArchetypeQuadruped.create #9a677d8 Opened the method, the dispatcher, the kind list, the refusal helpers, the nine producer functions it selects and the equid builder the equines share, to the end. -->

`AutoMovieArchetypeQuadruped.create` is a dispatcher over kinds. It forwards to `packages/archetypes/src/internal/quadruped-anatomy/createQuadrupedArchetype.ts#createQuadrupedArchetype`, which switches on `params.kind` and hands the parameters and seed unchanged to that kind's producer. It computes nothing of its own.

- `horse` reaches `equine-animation-data/createHorseArchetype.ts#createHorseArchetype`; `pony`, `donkey` and `mule` reach `quadruped-anatomy/createPonyArchetype.ts#createPonyArchetype`, `createDonkeyArchetype.ts#createDonkeyArchetype` and `createMuleArchetype.ts#createMuleArchetype`.
- `dog`, `cat`, `ox`, `camel` and `deer` reach `quadruped-anatomy/createDogArchetype.ts#createDogArchetype`, `createCatArchetype.ts#createCatArchetype`, `createOxArchetype.ts#createOxArchetype`, `createCamel.ts#createCamel` and `createDeerArchetype.ts#createDeerArchetype`.
- Any other kind is refused with `seeded-parameters/createArchetypeError.ts#createArchetypeError` and `seeded-parameters/refusedArchetypeConstruction.ts#refusedArchetypeConstruction`, listing `quadruped-anatomy/QUADRUPED_KINDS.ts#QUADRUPED_KINDS`.

Each producer's declarations, laws and compiler calls are those its own `IProducers` statement records.
