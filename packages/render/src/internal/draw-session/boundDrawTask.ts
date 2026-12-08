/**
 * Settle with `task`, or reject naming `what` once `timeout` milliseconds pass
 * first; the timer is cleared whichever way the task settles.
 */
export function boundDrawTask<T>(
  timeout: number,
  what: string,
  task: Promise<T>,
): Promise<T> {
  return new Promise<T>(
    (resolve: (value: T) => void, reject: (reason: unknown) => void): void => {
      const timer: ReturnType<typeof setTimeout> = setTimeout(
        (): void =>
          reject(
            new Error(
              `${what} did not finish within ${timeout / 1000} s; the browser did not acknowledge completion`,
            ),
          ),
        timeout,
      );
      task
        .then((value: T): void => resolve(value))
        .catch((error: unknown): void => reject(error))
        .finally((): void => clearTimeout(timer));
    },
  );
}
