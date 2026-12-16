import { compileHumanKnitStitch } from "./compileHumanKnitStitch";

/** One lazy plan without and one with a held resting needle. */
export const KNIT_STITCH: readonly ReturnType<typeof compileHumanKnitStitch>[] = [
  compileHumanKnitStitch(1),
  compileHumanKnitStitch(2),
];
