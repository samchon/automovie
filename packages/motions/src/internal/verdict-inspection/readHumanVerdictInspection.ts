import type {
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanVerdicts,
} from "@automovie/interface";

import { AutoMovieMotionHumanVerdicts } from "../../audit/AutoMovieMotionHumanVerdicts";
import type { IHumanVerdictInspectionPacket as Packet } from "./IHumanVerdictInspectionPacket";
import { inspectHumanVerdictReport } from "./inspectHumanVerdictReport";

/** Read only the displayed film window and preserve authored performer paths. */
export function readHumanVerdictInspection(source: IAutoMovieMotionHumanVerdicts.ISource): Packet {
  const start: number = source.start ?? 0;
  return inspectHumanVerdictReport(
    AutoMovieMotionHumanVerdicts.read(
      source.performance,
      24,
      source.start === undefined && source.end === undefined
        ? undefined
        : {
            start: start,
            end: source.end ?? source.performance.end,
          },
    ),
    source.performance.performers.map(
      (
        person: IAutoMovieMotionHumanPerformer,
      ): IAutoMovieMotionHumanVerdicts.IPerformer => ({
        subject: person.subject,
        path: pathOf(source.paths, person.subject),
        airborne: AutoMovieMotionHumanVerdicts.airborne(
          source.performance,
          person.subject,
        ),
      }),
    ),
    start,
  );
}

/**
 * The entity path of one performer.
 */
function pathOf(
  paths: Readonly<Record<string, string>>,
  subject: string,
): string {
  const path: string | undefined = paths[subject];
  if (path === undefined)
    throw new Error(`The film gives no entity path for performer ${subject}.`);
  return path;
}
