import { compileEnteredGripDrive } from "../part-composition/compileEnteredGripDrive";

/** Turn the handle and announce the completed stroke before the hand returns. */
export const prepareJackDrive: ReturnType<
  typeof compileEnteredGripDrive<"approach" | "engaged" | "turned" | "returned">
> = compileEnteredGripDrive<"approach" | "engaged" | "turned" | "returned">(
  "crankJack",
  "turned",
);
