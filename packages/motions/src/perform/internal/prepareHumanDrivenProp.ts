import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanSegment,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/**
 * Index independent prop paths as their actions place and prepare again.
 *
 * A writer owns its half-open film span. Its sampled endpoint becomes the
 * prop's rest frame at the cut or stop. Placement may still shorten a span.
 * Settlement binds the final span and samples that endpoint once.
 */
export function prepareHumanDrivenProp(
  subject: string,
): IAutoMovieMotionHumanPerformanceState.IDrivenProp {
  let writers: IWriter[] = [];
  let settled: readonly IAutoMovieMotionHumanPerformanceState.IDrivenPropSpan[] = [];
  let after: (t: number) => number = (): number => 0;
  let read: (t: number) => IAutoMovieMotionHumanPerformanceState.IDrivenPropSpan | undefined = provisional;

  function provisional(t: number): IAutoMovieMotionHumanPerformanceState.IDrivenPropSpan | undefined {
    for (let i: number = after(t) - 1; i >= 0; --i) {
      const { source, span }: IWriter = writers[i]!;
      const end: number = Math.min(span.end, source.end);
      if (span.start < end) return { ...span, end };
    }
    return undefined;
  }

  function admitted(): IAutoMovieMotionHumanPerformanceState.IDrivenPropSpan[] {
    const spans: IAutoMovieMotionHumanPerformanceState.IDrivenPropSpan[] = [];
    for (const { source, span } of writers) {
      const end: number = Math.min(span.end, source.end);
      if (end <= span.start) continue;
      if ((spans.at(-1)?.end ?? -Infinity) > span.start)
        throw new AutoMovieMotionHumanRefusal({
          kind: "channel",
          axis: `props.${subject}.track`,
          value: subject,
          reason: `two independent paths move ${subject} at ${span.start} s`,
          fix: "place the paths in separate intervals",
        });
      spans.push({ ...span, end });
    }
    return spans;
  }

  return {
    replace(source: Source, spans: readonly IAutoMovieMotionHumanPerformanceState.IDrivenPropSpan[]): void {
      const kept: IWriter[] = writers.filter(
        (writer: IWriter): boolean => writer.source !== source,
      );
      if (spans.length === 0 && kept.length === writers.length) return;
      writers = [
        ...kept,
        ...spans.map((span: IAutoMovieMotionHumanPerformanceState.IDrivenPropSpan): IWriter => ({ source, span })),
      ].sort((a: IWriter, b: IWriter): number => a.span.start - b.span.start);
      after = AutoMovieEngineKeyframeSearch.prepareFirstAfter(
        writers.length,
        (i: number): number => writers[i]!.span.start,
      );
      settled = [];
      read = provisional;
    },
    admit(): void {
      admitted();
    },
    settle(): void {
      const spans: readonly IAutoMovieMotionHumanPerformanceState.IDrivenPropSpan[] = admitted().map(
        (span: IAutoMovieMotionHumanPerformanceState.IDrivenPropSpan): IAutoMovieMotionHumanPerformanceState.IDrivenPropSpan => {
          const end: number = span.end;
          const last: IAutoMovieRigidTransform = span.frame(end);
          return {
            ...span,
            frame(t: number): IAutoMovieRigidTransform {
              return t < end
                ? span.frame(t)
                : {
                    position: { ...last.position },
                    rotation: { ...last.rotation },
                  };
            },
          };
        },
      );
      const find: (t: number) => number =
        AutoMovieEngineKeyframeSearch.prepareFirstAfter(
          spans.length,
          (i: number): number => spans[i]!.start,
        );
      settled = spans;
      read = (t: number): IAutoMovieMotionHumanPerformanceState.IDrivenPropSpan | undefined => spans[find(t) - 1];
    },
    spans(): readonly IAutoMovieMotionHumanPerformanceState.IDrivenPropSpan[] {
      return settled;
    },
    at(t: number): IAutoMovieMotionHumanPerformanceState.IDrivenPropSpan | undefined {
      return read(t);
    },
  };
}

type Source = Pick<IAutoMovieMotionHumanSegment, "end">;

interface IWriter {
  source: Source;
  span: IAutoMovieMotionHumanPerformanceState.IDrivenPropSpan;
}
