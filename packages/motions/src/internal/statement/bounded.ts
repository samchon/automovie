/** So much to each side of nothing, in degrees for a turn and in metres for a way. */
export function bounded(most: number) {
  return { type: "bounded", least: -most, most } as const;
}
