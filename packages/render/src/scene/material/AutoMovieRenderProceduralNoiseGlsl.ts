import { PROCEDURAL_NOISE_GLSL } from "../../internal/surface-shaders/PROCEDURAL_NOISE_GLSL";

/**
 * GLSL ES 3.00 forms of the engine's procedural lattice functions, for any
 * material shader patch that reads them: `hashPcg3d`, the lattice words
 * `autoMovieProceduralCell` under a key from `autoMovieProceduralKey`, the
 * improved gradient noise `autoMovieProceduralNoise`, its sum over stated
 * octaves `autoMovieProceduralFractal` and the cellular distances
 * `autoMovieProceduralCells`.
 *
 * Each function mirrors the engine function of the same name step for step:
 * integer hashing is exact modulo 2³² in `uint`, `uint(int)` keeps a negative
 * lattice coordinate's bit pattern as JavaScript's `>>> 0` does, and the float
 * arithmetic rounds to 32 bits. The octaves too fine for the pixels fade besides,
 * so the fractal belongs in a fragment shader. An include guard lets several patches on
 * one material (the procedural surface and #4083's wear) splice it once.
 */
export const AutoMovieRenderProceduralNoiseGlsl: string = PROCEDURAL_NOISE_GLSL;
