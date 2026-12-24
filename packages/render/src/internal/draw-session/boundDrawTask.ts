/**
 * Settle with `task`, or reject naming `what` once `timeout` milliseconds pass
 * first. The timer and the listener are gone whichever way it settles.
 *
 * @param progress Calls the given listener at each report of the page and
 *   returns how to stop. Every report starts the timeout again, so it bounds
 *   the page's silence and not the whole task.
 */
export function boundDrawTask<T>(
  timeout: number,
  what: string,
  task: Promise<T>,
  progress?: (listener: () => void) => () => void,
): Promise<T> {
  return new Promise<T>(
    (resolve: (value: T) => void, reject: (reason: unknown) => void): void => {
      let timer: ReturnType<typeof setTimeout> | undefined;
      let leave: (() => void) | undefined;
      // Whoever waits finds the timer and the listener gone already.
      function stop(): void {
        clearTimeout(timer);
        leave?.();
        leave = undefined;
      }
      function start(): void {
        clearTimeout(timer);
        timer = setTimeout((): void => {
          stop();
          reject(
            new Error(
              progress === undefined
                ? `${what} did not finish within ${timeout / 1000} s; the browser did not acknowledge completion`
                : `${what} did not finish, and the page reported nothing for ${timeout / 1000} s`,
            ),
          );
        }, timeout);
      }
      start();
      leave = progress?.(start);
      task.then(
        (value: T): void => {
          stop();
          resolve(value);
        },
        (error: unknown): void => {
          stop();
          reject(error);
        },
      );
    },
  );
}
