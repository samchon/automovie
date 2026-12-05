/**
 * The userData key of a rigid assembly's record on its root: each part's uuid
 * and built placement relative to the root, plain data that survives Three's
 * JSON clone of userData; a clone's parts carry new uuids, so it reads as no
 * assembly.
 */
export const ASSEMBLY: string = "automovieCollisionAssembly";
