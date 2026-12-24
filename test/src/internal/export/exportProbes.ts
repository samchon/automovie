/**
 * Choose the seconds in which a recipient is compared with its source, last
 * first, and the last once more to show that a seek leaves no trace.
 *
 * Each mandatory second is read with its binary64 neighbours, where the source
 * may turn, and with its binary32 neighbours, where the file stores its key.
 * Between two of them lie the thirds, which no refinement by halves reaches,
 * and the frames of a 30 Hz player.
 */
export function exportProbes(times: readonly number[]): number[] {
  const duration: number = times.at(-1)!;
  const probes: Set<number> = new Set(times);
  const clock: DataView = new DataView(new ArrayBuffer(8));
  for (const time of times)
    for (const side of [-1, 1]) {
      if (time === 0 && side < 0) continue;
      clock.setFloat64(0, time);
      clock.setBigUint64(0, clock.getBigUint64(0) + BigInt(side));
      if (clock.getFloat64(0) <= duration) probes.add(clock.getFloat64(0));
      clock.setFloat32(0, time);
      clock.setUint32(0, clock.getUint32(0) + side);
      if (clock.getFloat32(0) <= duration) probes.add(clock.getFloat32(0));
    }
  for (const [i, b] of times.entries()) {
    if (i === 0) continue;
    const a: number = times[i - 1]!;
    probes.add((2 * a + b) / 3).add((a + b) / 2).add((a + 2 * b) / 3);
  }
  for (let frame: number = 0; frame / 30 < duration; ++frame)
    probes.add(frame / 30);
  return [
    ...[...probes].sort((a: number, b: number): number => b - a),
    duration,
  ];
}
