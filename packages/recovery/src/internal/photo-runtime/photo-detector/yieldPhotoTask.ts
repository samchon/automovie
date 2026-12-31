/** Let edits and cancellation run between synchronous inference stages. */
export async function yieldPhotoTask(signal: AbortSignal): Promise<void> {
  signal.throwIfAborted();
  await new Promise<void>((resolve): void => { setTimeout(resolve, 0); });
  signal.throwIfAborted();
}
