export interface IButterflyKey {
  readonly time: number;
  readonly cue?: string;
  readonly trunk: readonly [
    pitch: number,
    spine: number,
    chest: number,
    neck: number,
  ];
  readonly arm: readonly [
    shoulder: number,
    raise: number,
    twist: number,
    elbow: number,
  ];
  readonly leg: readonly [hip: number, knee: number, ankle: number];
}
