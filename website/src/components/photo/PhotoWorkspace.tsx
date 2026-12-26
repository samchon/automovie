"use client";

import {
  type ComponentType,
  type ReactElement,
  useEffect,
  useState,
} from "react";

import type { IHead } from "./resolvePhotoParameters";

/**
 * Load the photo workspace in the browser as a chunk of its own, so routes
 * sharing the docs layout do not pull `@automovie/recovery` into their first
 * load through Nextra's page map.
 */
export function PhotoWorkspace({ heads }: { heads: IHead[] }): ReactElement {
  const [Workspace, setWorkspace] = useState<ComponentType<{
    heads: IHead[];
  }> | null>(null);
  const [failed, setFailed] = useState<string | null>(null);

  useEffect((): (() => void) => {
    let alive: boolean = true;
    import("./PhotoWorkspaceView")
      .then((loaded): void => {
        if (alive) setWorkspace(() => loaded.PhotoWorkspaceView);
      })
      .catch((error: unknown): void => {
        if (alive)
          setFailed(error instanceof Error ? error.message : String(error));
      });
    return (): void => {
      alive = false;
    };
  }, []);

  if (failed !== null) return <p role="alert">{failed}</p>;
  if (Workspace === null)
    return <p className="am-status" role="status">Loading photo tools.</p>;
  return <Workspace heads={heads} />;
}
