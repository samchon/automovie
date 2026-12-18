# packages/archetypes/src/sport/equipment/AutoMovieArchetypeHighJump.ts#AutoMovieArchetypeHighJump.create

## @evidence ../../../../../packages/archetypes/src/sport/equipment/AutoMovieArchetypeHighJump.ts#AutoMovieArchetypeHighJump.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/sport/equipment/AutoMovieArchetypeHighJump.ts#AutoMovieArchetypeHighJump.create #67c4f22 Opened create, createHighJumpArchetype, declareHighJump and declarePoleVaultBox. -->

An archetype family function for the two vertical jumps. It declares uprights, a crossbar with its `bar` contact and the mass, and for a pole vault two arms, a sloping box floor, a stop board and the planting socket, returning an `IConstruction`.

`create` only forwards to `packages/archetypes/src/internal/track-apparatus/createHighJumpArchetype.ts#createHighJumpArchetype`. That reads the kind, lets `packages/core/src/model/AutoMovieCoreModelCompiler.ts#AutoMovieCoreModelCompiler.draw` choose the dimensions from the kind's bands, calls `packages/archetypes/src/internal/track-apparatus/declareHighJump.ts#declareHighJump` and hands the declaration to `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, the model compiler. `declareHighJump` calls `packages/archetypes/src/internal/track-apparatus/declarePoleVaultBox.ts#declarePoleVaultBox` for a vault.

Where the uprights stand, the crossbar's ends and axis height, the arms' height and reach, the uprights' top and the width of the box plates are each laws evaluated by `AutoMovieCoreModelCompiler.derive`. The box floor's foot is a cast the compiler resolves. The crossbar's radius, both sides' places and the box's setback and depth below the runway are such laws too; the upright's and arms' radii divide a constant.
