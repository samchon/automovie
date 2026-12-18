# packages/archetypes/src/props/equipment/AutoMovieArchetypeFireExtinguisher.ts#AutoMovieArchetypeFireExtinguisher.create

## @evidence ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeFireExtinguisher.ts#AutoMovieArchetypeFireExtinguisher.create

<!-- @evidenceReview ../../../../../packages/archetypes/src/props/equipment/AutoMovieArchetypeFireExtinguisher.ts#AutoMovieArchetypeFireExtinguisher.create #a77f602 Opened the function, createFireExtinguisherArchetype, FIRE_EXTINGUISHER_SIZE, readArchetypeOperation, AutoMovieArchetype.compile and its constructor, and createArchetypeBody. -->

A fire extinguisher family of one size. It declares the cylinder, valve, handle, lever, pin and horn, their connections, the lever's hinge, the pin's slider and the lever's button with their travels, the grips and nozzle, and a steel mass. It returns the compiled `AutoMovieArchetype`; discharging it is not declared.

`create` forwards to `packages/archetypes/src/internal/handheld-accessories/createFireExtinguisherArchetype.ts#createFireExtinguisherArchetype`, which reads `handheld-accessories/FIRE_EXTINGUISHER_SIZE.ts#FIRE_EXTINGUISHER_SIZE`, passes its declaration to `core/AutoMovieArchetype.ts#AutoMovieArchetype.compile` (`AutoMovieCoreModelCompiler.compile`, model compiler) and unwraps with `seeded-parameters/readArchetypeOperation.ts#readArchetypeOperation`. The wrapper's constructor takes a reader from `AutoMovieCoreCompiledModel.prepare`, its rest pose (model compiler) and a body copied by `model-assembly/createArchetypeBody.ts#createArchetypeBody`.

The helper's arithmetic, the cylinder's height under the head, the free run of the handle, the span from the handle's underside to the lever's top and the halves of diameter, run and span, uses only that constant size record and the file's constants. No argument, body or scene reaches it. Every solid, frame and mass property is the compiler's.
