import { restoreRenderModeState } from "../render-modes/restoreRenderModeState";

/** Own the prepared page until every call has finished reading or sending its result. */
export function createDrawPage<Page>(
  prepare: (check: () => void) => Promise<Page>,
  dispose: (page: Page) => void,
): {
  use<T>(call: (page: Page) => Promise<T>): Promise<T>;
  close(): void;
} {
  let closed: boolean = false;
  let active: number = 0;
  let loading: Promise<Page> | undefined;
  let release: (() => void) | undefined;
  function check(): void {
    if (closed) throw new Error("The draw page has closed");
  }
  function retire(): void {
    if (!closed || active !== 0) return;
    const finish = release;
    release = undefined;
    loading = undefined;
    finish?.();
  }
  return {
    async use<T>(call: (page: Page) => Promise<T>): Promise<T> {
      check();
      ++active;
      let result: T;
      try {
        loading ??= Promise.resolve().then(async (): Promise<Page> => {
          check();
          const page = await prepare(check);
          release = (): void => dispose(page);
          return page;
        });
        const page = await loading;
        check();
        result = await call(page);
      } catch (error) {
        --active;
        return restoreRenderModeState([retire], { error });
      }
      --active;
      retire();
      return result;
    },
    close(): void {
      closed = true;
      retire();
    },
  };
}
