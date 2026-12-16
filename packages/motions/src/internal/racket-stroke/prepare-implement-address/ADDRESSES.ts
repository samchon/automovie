import type { AutoMovieMotionCompiler } from "../../../primitives/compiler/AutoMovieMotionCompiler";

/** Each family, lean and hand variant, compiled on its first occurrence. */
export const ADDRESSES: Map<string, ReturnType<typeof AutoMovieMotionCompiler.human<string>>> = new Map();
