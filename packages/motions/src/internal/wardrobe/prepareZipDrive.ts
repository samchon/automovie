import { compileEnteredGripDrive } from "../part-composition/compileEnteredGripDrive";

/** Release the pull at the measured slider stop before returning to rest. */
export const prepareZipDrive: ReturnType<
  typeof compileEnteredGripDrive<"approach" | "zipHeld" | "strokeEnd" | "relax">
> = compileEnteredGripDrive<"approach" | "zipHeld" | "strokeEnd" | "relax">(
  "wardrobe",
  "strokeEnd",
);
