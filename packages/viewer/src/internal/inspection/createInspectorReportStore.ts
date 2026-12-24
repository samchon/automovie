import type { IAutoMovieViewerInspectorReports } from "../../inspector/IAutoMovieViewerInspectorReports";
import type { IInspectorReportStore } from "./IInspectorReportStore";

/**
 * Create the report store of one page. It knows no kind: a listener hears its
 * own kind alone, and only when the value is another one.
 */
export function createInspectorReportStore(): IInspectorReportStore {
  const values: Map<string, unknown> = new Map();
  const listeners: Map<string, Set<() => void>> = new Map();
  function tell(id: string): void {
    for (const listener of [...(listeners.get(id) ?? [])]) listener();
  }
  function forget({ id }: Pick<IKind<unknown>, "id">): void {
    if (values.delete(id)) tell(id);
  }
  return {
    // The kind that is read is the one that was published, and it holds the type.
    read: <T>(kind: IKind<T>): T =>
      values.has(kind.id) ? (values.get(kind.id) as T) : kind.initial,
    subscribe: (
      { id }: Pick<IKind<unknown>, "id">,
      listener: () => void,
    ): (() => void) => {
      const own: Set<() => void> = listeners.get(id) ?? new Set();
      listeners.set(id, own.add(listener));
      return (): void => {
        own.delete(listener);
      };
    },
    publish: <T>({ id }: IKind<T>, value: T): void => {
      if (values.has(id) && Object.is(values.get(id), value)) return;
      values.set(id, value);
      tell(id);
    },
    forget,
    clear: (): void => {
      for (const id of [...values.keys()]) forget({ id });
    },
  };
}

type IKind<T> = IAutoMovieViewerInspectorReports.IKind<T>;
