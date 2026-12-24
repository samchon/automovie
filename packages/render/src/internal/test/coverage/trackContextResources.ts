import type { IContextResourceTracker } from "./IContextResourceTracker";

/** Objects of a WebGL2 context that its user must delete. */
const KINDS = ["Buffer", "Framebuffer", "Program", "Renderbuffer", "Texture", "VertexArray"] as const;

/**
 * Count what a context makes and deletes from now on, by wrapping the calls
 * that do it. A handle deleted twice counts once. How many objects a pass or a
 * library makes is its own matter; a check asks that they stop growing and that
 * they return.
 */
export function trackContextResources(gl: WebGL2RenderingContext): IContextResourceTracker {
  let created: number = 0;
  const live: Record<string, number> = {};
  const gone: WeakSet<object> = new WeakSet();
  const calls: Record<string, unknown> = gl as unknown as Record<string, unknown>;
  const wrapped: string[] = [];
  function wrap(name: string, observe: (handle: object | null) => void, made: boolean): void {
    const original: (...args: unknown[]) => unknown =
      calls[name] as (...args: unknown[]) => unknown;
    calls[name] = (...args: unknown[]): unknown => {
      const result: unknown = original.apply(gl, args);
      observe((made ? result : args[0]) as object | null);
      return result;
    };
    wrapped.push(name);
  }
  for (const kind of KINDS) {
    live[kind] = 0;
    wrap(`create${kind}`, (handle: object | null): void => {
      if (handle === null) return;
      ++created;
      ++live[kind]!;
    }, true);
    wrap(`delete${kind}`, (handle: object | null): void => {
      if (handle === null || gone.has(handle)) return;
      gone.add(handle);
      --live[kind]!;
    }, false);
  }
  return {
    created: (): number => created,
    live: (): Readonly<Record<string, number>> => ({ ...live }),
    stop(): void {
      // The wrappers are own properties over the context's prototype.
      for (const name of wrapped) delete calls[name];
    },
  };
}
