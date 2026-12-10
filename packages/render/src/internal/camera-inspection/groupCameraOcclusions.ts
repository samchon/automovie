import type { IAutoMovieCameraError } from "@automovie/interface";

/** Group adjacent occlusion samples per blocker and keep the strongest witness. */
export function groupCameraOcclusions(
  samples: readonly IAutoMovieCameraError[],
  from: number,
  rate: number,
): IAutoMovieCameraError[] {
  const groups: IAutoMovieCameraError[] = [];
  const indexes: Map<string, number> = new Map();
  for (const sample of samples) {
    const second: number = sample.location!.filmTime!;
    const key: string = JSON.stringify([sample.path, sample.blocker]);
    const index: number | undefined = indexes.get(key);
    const prior: IAutoMovieCameraError | undefined = index === undefined ? undefined : groups[index];
    const frame: number = Math.round((second - from) * rate);
    if (prior !== undefined && frame === Math.round((prior.span![1] - from) * rate) + 1) {
      const stronger: IAutoMovieCameraError = (sample.occludedShare ?? 0) > (prior.occludedShare ?? 0) ? sample : prior;
      groups[index!] = { ...stronger, span: [prior.span![0], second] };
    } else {
      indexes.set(key, groups.length);
      groups.push({ ...sample, span: [second, second] });
    }
  }
  return groups.map((group: IAutoMovieCameraError): IAutoMovieCameraError => ({
    ...group,
    reason: `${group.reason} over sampled times from ${group.span![0]} to ${group.span![1]} s${group.screenBox === undefined ? "" : ` with projected bounds ${JSON.stringify(group.screenBox)}`}`,
  }));
}
