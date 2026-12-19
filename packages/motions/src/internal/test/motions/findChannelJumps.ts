/** One channel's jump: its size across adjacent representable seconds. */
export interface IChannelJump {
  channel: string;
  time: number;
  size: number;
}

/**
 * Every channel jump larger than `threshold` over `[start, end]`.
 *
 * A continuous channel's change over an interval vanishes with its width, so
 * splitting every interval whose change exceeds half the threshold ends below
 * it. A jump keeps its size down to adjacent binary64 seconds, where it is
 * reported at the interval's left end. The search starts from `count` equal
 * intervals and reads each second once.
 *
 * @param read The channels at a second.
 * @param distance The change between two readings of one channel.
 */
export function findChannelJumps<Value>(
  start: number,
  end: number,
  count: number,
  read: (t: number) => Readonly<Record<string, Value>>,
  distance: (a: Value, b: Value) => number,
  threshold: number,
): IChannelJump[] {
  const readings: Map<number, Readonly<Record<string, Value>>> = new Map();
  function at(t: number): Readonly<Record<string, Value>> {
    let reading: Readonly<Record<string, Value>> | undefined = readings.get(t);
    if (reading === undefined) readings.set(t, (reading = read(t)));
    return reading;
  }
  const found: IChannelJump[] = [];
  function search(a: number, b: number, channels: readonly string[]): void {
    const left: Readonly<Record<string, Value>> = at(a);
    const right: Readonly<Record<string, Value>> = at(b);
    const moving: string[] = channels.filter(
      (channel: string): boolean =>
        distance(left[channel]!, right[channel]!) > threshold / 2,
    );
    if (moving.length === 0) return;
    const middle: number = a + (b - a) / 2;
    if (middle === a || middle === b) {
      for (const channel of moving) {
        const size: number = distance(left[channel]!, right[channel]!);
        if (size > threshold) found.push({ channel, time: a, size });
      }
      return;
    }
    search(a, middle, moving);
    search(middle, b, moving);
  }
  const channels: string[] = Object.keys(at(start));
  for (let i: number = 0; i < count; ++i)
    search(
      start + (i / count) * (end - start),
      start + ((i + 1) / count) * (end - start),
      channels,
    );
  return found;
}
