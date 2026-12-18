# packages/archetypes/src/animals/equine/AutoMovieArchetypeLungeWhip.ts#AutoMovieArchetypeLungeWhip.create

## @evidence ../../../../../packages/archetypes/src/animals/equine/AutoMovieArchetypeLungeWhip.ts#AutoMovieArchetypeLungeWhip.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/animals/equine/AutoMovieArchetypeLungeWhip.ts#AutoMovieArchetypeLungeWhip.create #c8322a3 Read createLungeWhipArchetype and declareLungeWhip with the four authored constants. -->

The lunge whip family declares two round struts, handle and stock, one power `grip` on the handle, a mass and a material. It has no free dimension and no motion.

`create` passes its parameters to `packages/archetypes/src/internal/equine-equipment/createLungeWhipArchetype.ts#createLungeWhipArchetype`. That helper asks the model compiler's `AutoMovieCoreModelCompiler.draw` for an empty dimension record, builds the declaration with `packages/archetypes/src/internal/equine-equipment/declareLungeWhip.ts#declareLungeWhip` from the authored constants `EQUINE_LUNGE_WHIP_HANDLE`, `EQUINE_LUNGE_WHIP_STOCK`, `EQUINE_LUNGE_WHIP_SHAFT` and `EQUINE_LUNGE_WHIP_MASS`, and compiles it with `packages/archetypes/src/core/AutoMovieArchetype.ts#AutoMovieArchetype.compile`, the path into `AutoMovieCoreModelCompiler.compile` and the reader of its result.

No input changes a length here, so no value waits to be recomputed: the grip's opening is the diameter of the one fixed handle. The model compiler builds the struts, carries the stock from the handle's end and frames the grip.
