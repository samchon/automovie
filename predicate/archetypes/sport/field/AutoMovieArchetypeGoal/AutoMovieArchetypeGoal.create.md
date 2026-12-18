# packages/archetypes/src/sport/field/AutoMovieArchetypeGoal.ts#AutoMovieArchetypeGoal.create

## @evidence ../../../../../packages/archetypes/src/sport/field/AutoMovieArchetypeGoal.ts#AutoMovieArchetypeGoal.create

`create` reads a saved goal recipe and dispatches it by its `kind`. It declares nothing itself and computes no value; it returns the `AutoMovieArchetype.IConstruction` its producer returns, or the refusal for an unknown kind. It states no motion.

It only calls `packages/archetypes/src/internal/seeded-parameters/createGoalArchetype.ts#createGoalArchetype`. Followed to the end:

- The table inside it names, for the five rectangular goals, `packages/archetypes/src/sport/field/AutoMovieArchetypeFieldGoal.ts#AutoMovieArchetypeFieldGoal.create`, and for the other three `packages/archetypes/src/sport/court/AutoMovieArchetypeBasketballHoop.ts#AutoMovieArchetypeBasketballHoop.create`, `packages/archetypes/src/sport/court/AutoMovieArchetypeVolleyballNet.ts#AutoMovieArchetypeVolleyballNet.create` and `packages/archetypes/src/sport/court/AutoMovieArchetypeTennisNet.ts#AutoMovieArchetypeTennisNet.create`. Each draws with the model compiler, declares its parts, deriving every figure that follows a drawn dimension through `AutoMovieCoreModelCompiler.derive`, and compiles with the model compiler.
- An unlisted kind goes to `packages/archetypes/src/internal/seeded-parameters/refuseArchetypeVariant.ts#refuseArchetypeVariant`, which names the valid keys in an error. It builds a finding and computes no model value.
