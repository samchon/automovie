import type { IAutoMovieCameraError } from "@automovie/interface";

import type { IGroupableCameraError } from "./IGroupableCameraError";

/**
 * Join the findings of one kind, subject, blocker and expectation at adjacent
 * samples and keep the strongest witness of each run.
 *
 * A larger blocked share is stronger. Findings without one keep their first
 * sample. Deferred reason builders run only for the witness retained by each
 * finished run, and grouping keys use nested maps without serializing JSON.
 */
export function groupCameraFindings(
  samples: readonly IGroupableCameraError[],
  from: number,
  rate: number,
): IAutoMovieCameraError[] {
  const groups: IGroupableCameraError[] = [];
  const indexes: Map<
    string,
    Map<string, Map<string | null, Map<string, number>>>
  > = new Map();
  for (const sample of samples) {
    const second: number = sample.location!.filmTime!;
    const expectedMap: Map<string, number> = getBucket(
      indexes,
      sample.kind,
      sample.path,
      sample.blocker ?? null,
    );
    const index: number | undefined = expectedMap.get(sample.expected);
    const prior: IGroupableCameraError | undefined =
      index === undefined ? undefined : groups[index];
    const frame: number = Math.round((second - from) * rate);
    if (
      prior !== undefined &&
      frame === Math.round((prior.span!.end - from) * rate) + 1
    ) {
      const stronger: IGroupableCameraError =
        (sample.occludedShare ?? 0) > (prior.occludedShare ?? 0)
          ? sample
          : prior;
      groups[index!] = {
        ...stronger,
        span: { start: prior.span!.start, end: second },
      };
    } else {
      expectedMap.set(sample.expected, groups.length);
      groups.push({ ...sample, span: { start: second, end: second } });
    }
  }
  return groups.map((group: IGroupableCameraError): IAutoMovieCameraError => {
    const { buildReason, ...rest } = group;
    const baseReason: string =
      buildReason !== undefined ? buildReason() : rest.reason;
    return {
      ...rest,
      reason: `${baseReason} over sampled times from ${rest.span!.start} to ${rest.span!.end} s${rest.kind !== "occlusion" || rest.screenBox === undefined ? "" : ` with projected bounds ${JSON.stringify(rest.screenBox)}`}`,
    };
  });
}

function getBucket(
  root: Map<string, Map<string, Map<string | null, Map<string, number>>>>,
  kind: string,
  path: string,
  blocker: string | null,
): Map<string, number> {
  let byPath: Map<string, Map<string | null, Map<string, number>>> | undefined =
    root.get(kind);
  if (byPath === undefined) {
    byPath = new Map();
    root.set(kind, byPath);
  }
  let byBlocker: Map<string | null, Map<string, number>> | undefined =
    byPath.get(path);
  if (byBlocker === undefined) {
    byBlocker = new Map();
    byPath.set(path, byBlocker);
  }
  let byExpected: Map<string, number> | undefined = byBlocker.get(blocker);
  if (byExpected === undefined) {
    byExpected = new Map();
    byBlocker.set(blocker, byExpected);
  }
  return byExpected;
}
