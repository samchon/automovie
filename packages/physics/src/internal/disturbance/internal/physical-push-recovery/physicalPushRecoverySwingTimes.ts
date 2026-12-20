export function physicalPushRecoverySwingTimes(
  remaining: number,
  dt: number,
): number[] {
  if (remaining <= dt) return [remaining];
  const times: number[] = [];
  const step: number = remaining / 10;
  if (step === 0) return [remaining, remaining];
  let time: number = remaining;
  for (; time >= 0; time -= step) times.push(time);
  times.push(time);
  return times;
}
