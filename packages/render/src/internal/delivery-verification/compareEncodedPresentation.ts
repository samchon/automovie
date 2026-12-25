import type {
  IAutoMovieAuditEncodedPresentationExpected,
  IAutoMovieAuditEncodedPresentationProbe,
} from "@automovie/interface";

import type { IProbedEncodedStream } from "./IProbedEncodedStream";
import { compareEncodedStream } from "./compareEncodedStream";

/**
 * List every difference between an encoded file and its order.
 *
 * The streams of each kind answer the ordered ones of that kind in turn. A
 * missing or additional stream is one difference.
 */
export function compareEncodedPresentation(
  probe: IAutoMovieAuditEncodedPresentationProbe,
  expected: IAutoMovieAuditEncodedPresentationExpected,
): IAutoMovieAuditEncodedPresentationExpected.IDifference[] {
  const kinds: ReadonlySet<string> = new Set([
    ...expected.streams.map((
      { kind }: IAutoMovieAuditEncodedPresentationExpected.IStream,
    ): string => kind),
    ...probe.streams.map(({ codec_type }: IProbedEncodedStream): string => codec_type),
  ]);
  return [...kinds].flatMap((
    kind: string,
  ): IAutoMovieAuditEncodedPresentationExpected.IDifference[] => {
    const orders: IAutoMovieAuditEncodedPresentationExpected.IStream[] =
      expected.streams.filter((
        order: IAutoMovieAuditEncodedPresentationExpected.IStream,
      ): boolean => order.kind === kind);
    const streams: IProbedEncodedStream[] =
      probe.streams.filter((stream: IProbedEncodedStream): boolean => stream.codec_type === kind);
    return Array.from(
      { length: Math.max(orders.length, streams.length) },
      (
        _: unknown,
        i: number,
      ): IAutoMovieAuditEncodedPresentationExpected.IDifference[] => {
        const path: string = `${kind}[${i}]`;
        const order: IAutoMovieAuditEncodedPresentationExpected.IStream | undefined = orders[i];
        const stream: IProbedEncodedStream | undefined = streams[i];
        return order === undefined || stream === undefined
          ? [{ path, expected: order?.codec ?? "no stream", observed: stream?.codec_name ?? "no stream" }]
          : compareEncodedStream(path, order, stream, expected.duration);
      },
    ).flat();
  });
}
