import { compileConditionalPart } from "../motion-compiler/composition/compileConditionalPart";

/** A provisional launch and its hand opening publish together on one clock. */
export const prepareReleaseHand: ReturnType<typeof compileConditionalPart<"handShape">> =
  compileConditionalPart("handShape");
