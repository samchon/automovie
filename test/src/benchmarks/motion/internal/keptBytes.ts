import { setFlagsFromString } from "node:v8";
import { runInNewContext } from "node:vm";

/** Collect the garbage and count the bytes that are still held, with those of buffers. */
export function keptBytes(): number {
  setFlagsFromString("--expose-gc");
  (runInNewContext("gc") as () => void)();
  const { heapUsed, arrayBuffers }: NodeJS.MemoryUsage = process.memoryUsage();
  return heapUsed + arrayBuffers;
}
