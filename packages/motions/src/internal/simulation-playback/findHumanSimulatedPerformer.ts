import type { IHumanSimulatedPerformer } from "./IHumanSimulatedPerformer";
import type { IHumanSimulationReading } from "./IHumanSimulationReading";

/** Find a subject within the performers baked into this window. */
export function findHumanSimulatedPerformer(
  reading: IHumanSimulationReading,
  subject: string,
): IHumanSimulatedPerformer | undefined {
  return reading.performers.find(
    (each: IHumanSimulatedPerformer): boolean => each.subject === subject,
  );
}
