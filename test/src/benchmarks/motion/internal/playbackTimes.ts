/** Every frame second of a playback, its end included. */
export function playbackTimes(duration: number, fps: number): number[] {
  const times: number[] = [];
  for (let index: number = 0; index / fps < duration; ++index)
    times.push(index / fps);
  times.push(duration);
  return times;
}
