# packages/archetypes/src/weapons/AutoMovieArchetypeArmour.ts#AutoMovieArchetypeArmour.bone

## @evidence ../../../../packages/archetypes/src/weapons/AutoMovieArchetypeArmour.ts#AutoMovieArchetypeArmour.bone

<!-- @evidenceReview ../../../../packages/archetypes/src/weapons/AutoMovieArchetypeArmour.ts#AutoMovieArchetypeArmour.bone #ec3e194 Opened the function and boneArmourArchetype. -->

A lookup from a costume kind, and a side for the limbs, to the humanoid bone name it rides.

The method forwards to `packages/archetypes/src/internal/costume-fittings/boneArmourArchetype.ts#boneArmourArchetype`, a `switch` that returns a literal `AutoMovieHumanoidBone`, prefixing the side name for hand, forearm and shank pieces and defaulting to the left. It reads no geometry and calls no compiler.
