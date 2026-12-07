import type {
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanVerdicts,
} from "@automovie/interface";

import { AutoMovieMotionHumanVerdicts } from "../../audit/AutoMovieMotionHumanVerdicts";
import type { IHumanVerdictInspectionPacket as Packet } from "./IHumanVerdictInspectionPacket";
import { humanVerdictPathOf } from "./humanVerdictPathOf";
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
        path: humanVerdictPathOf(source.paths, person.subject),
        airborne: AutoMovieMotionHumanVerdicts.airborne(
          source.performance,
          person.subject,
        ),
      }),
    ),
    start,
  );
}
