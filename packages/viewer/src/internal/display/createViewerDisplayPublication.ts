import type { AutoMovieViewerDisplay } from "../../display/AutoMovieViewerDisplay";

/**
 * Stage an original completed snapshot without publishing its generation. The
 * caller's copy port owns one latest bitmap and leaves it intact on a refused
 * copy. Commit admits that prepared snapshot, or copies a direct active
 * display; only then may the start port encode/upload it. Disposal releases the
 * caller's pending bitmap and forbids further publication. The active query
 * reports lifecycle availability, including uncommitted staging; it does not
 * assert an admitted display or completed filesystem IO.
 */
export function createViewerDisplayPublication(
  props: AutoMovieViewerDisplay.IPublicationRequest,
): AutoMovieViewerDisplay.IPublication {
  let identity: ICreateViewerDisplayPublicationIdentity | undefined;
  let prepared: boolean = false;
  let disposed: boolean = false;
  function copy(): boolean {
    return props.copy() && !disposed;
  }
  return {
    active: (): boolean => !disposed,
    prepare: (): boolean => {
      if (disposed || identity !== undefined) return false;
      const copied: boolean = copy();
      if (copied) prepared = true;
      return copied;
    },
    commit: (session: string, generation: number): boolean => {
      if (disposed) return false;
      if (!prepared && !copy()) return false;
      identity = { session, generation };
      prepared = false;
      props.start(session, generation);
      return true;
    },
    changed: (): boolean => {
      if (disposed || identity === undefined || !copy()) return false;
      props.start(identity.session, identity.generation);
      return true;
    },
    dispose: (): void => {
      if (disposed) return;
      disposed = true;
      props.release();
    },
  };
}

interface ICreateViewerDisplayPublicationIdentity {
  session: string;
  generation: number;
}
