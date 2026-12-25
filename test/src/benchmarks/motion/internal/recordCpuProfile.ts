import { Session, type Profiler } from "node:inspector/promises";

/** Record a processor profile of some work, sampled every 0.25 ms. */
export async function recordCpuProfile(
  work: () => Promise<void>,
): Promise<Profiler.Profile> {
  const session: Session = new Session();
  session.connect();
  try {
    await session.post("Profiler.enable");
    await session.post("Profiler.setSamplingInterval", { interval: 250 });
    await session.post("Profiler.start");
    await work();
    return (await session.post("Profiler.stop")).profile;
  } finally {
    session.disconnect();
  }
}
