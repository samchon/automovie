export function readStrikingBladeEntryPace(
  travel: number,
  ready: number,
): number {
  return ready > 0 ? ((15 / 8) * travel) / ready : 0;
}
