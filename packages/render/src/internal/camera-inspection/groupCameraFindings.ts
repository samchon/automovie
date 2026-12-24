import type { IAutoMovieCameraError } from "@automovie/interface";

/**
 * Join the findings of one kind, subject, blocker and expectation at adjacent
 * samples and keep the strongest witness of each run.
 *
 * A larger blocked share is stronger. Findings without one keep their first
 * sample.
 */
export function groupCameraFindings(
  samples: readonly IAutoMovieCameraError[],
  from: number,
  rate: number,
): IAutoMovieCameraError[] {
  const groups: IAutoMovieCameraError[] = [];
  const indexes: Map<string, number> = new Map();
  for (const sample of samples) {
    const second: number = sample.location!.filmTime!;
    const key: string = JSON.stringify([
      sample.kind,
      sample.path,
      sample.blocker ?? null,
      sample.expected,
    ]);
    const index: number | undefined = indexes.get(key);
    const prior: IAutoMovieCameraError | undefined = index === undefined
      ? undefined
      : groups[index];
    const frame: number = Math.round((second - from) * rate);
    if (
      prior !== undefined &&
      frame === Math.round((prior.span!.end - from) * rate) + 1
    ) {
      const stronger: IAutoMovieCameraError = (sample.occludedShare ?? 0) > (prior.occludedShare ?? 0)
        ? sample
        : prior;
      groups[index!] =
        { ...stronger, span: { start: prior.span!.start, end: second } };
    } else {
      indexes.set(key, groups.length);
      groups.push({ ...sample, span: { start: second, end: second } });
    }
  }
  return groups.map((group: IAutoMovieCameraError): IAutoMovieCameraError => ({
    ...group,
    reason: `${group.reason} over sampled times from ${group.span!.start} to ${group.span!.end} s${group.kind !== "occlusion" || group.screenBox === undefined ? "" : ` with projected bounds ${JSON.stringify(group.screenBox)}`}`,
  }));
}
