import type { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { compileWorkLoadCarry } from "./compileWorkLoadCarry";

/**
 * The load's shared course over the admitted support: the entered stance when
 * the holders stay, or the walked route bound at operand zero. The share is the
 * last operand.
 */
export const prepareWorkLoadCarry: Record<
  "entered" | "travel",
  ReturnType<typeof AutoMovieMotionCompiler.human<"carry" | "carried">>
> = {
  entered: compileWorkLoadCarry({ type: "entered", props: {} }, 0),
  travel: compileWorkLoadCarry(
    { type: "input", operation: "travel", index: 0 },
    1,
  ),
};
