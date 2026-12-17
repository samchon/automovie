import { compileStrokeTransport } from "../motion-compiler/composition/compileStrokeTransport";

/** The palm approaches the traced stroke, then withdraws from the arm it reached. */
export const transportWipeStroke: ReturnType<typeof compileStrokeTransport> = compileStrokeTransport();
