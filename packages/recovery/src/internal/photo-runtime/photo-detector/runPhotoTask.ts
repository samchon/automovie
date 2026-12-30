// All packaged engines switch the same TensorFlow backend in the page.
let tail: Promise<void> = Promise.resolve();

/** Settle cancellation immediately. Let an active graph unwind before the next backend switch. */
export function runPhotoTask<T>(task: () => Promise<T>, signal: AbortSignal): Promise<T> {
  return new Promise<T>((resolve, reject): void => {
    signal.throwIfAborted();
    let pending: (() => Promise<T>) | undefined = task;
    function abort(): void {
      pending = undefined;
      reject(signal.reason);
    }
    signal.addEventListener("abort", abort, { once: true });
    tail = tail.then(async (): Promise<void> => {
      if (!pending) return;
      try {
        resolve(await pending());
      } catch (error) {
        reject(error);
      } finally {
        signal.removeEventListener("abort", abort);
      }
    });
  });
}
