import { compileCheckedPart } from "../motion-compiler/composition/compileCheckedPart";

/** Launch over the delivering layers, admit the flight, then open the hand. */
export const prepareCheckedRelease: ReturnType<typeof compileCheckedPart<"custodyLaunch", "handShape">> =
  compileCheckedPart("custodyLaunch", "handShape");
