import type { IAutoMoviePlayback } from "@automovie/interface";
import { AutoMovieRenderCapture, AutoMovieRenderInspectionPath } from "@automovie/render";
import {
  AutoMovieViewerInspector,
  AutoMovieViewerInspectorPage,
  type IAutoMovieViewerInspectorPanel,
  type IAutoMovieViewerInspectorProps,
} from "@automovie/viewer";
import { type ReactElement, useEffect, useState } from "react";

import type { IStudy } from "../catalog/studies";
import { open } from "../runtime/client";
import type { ISession } from "../runtime/types";
import type { IInspection } from "../runtime/draw";
import { subject } from "../subjects";
import { Review } from "./Review";
import { capture } from "./Stills";
import styles from "./showcase.module.css";

const command = AutoMovieViewerInspector.offerCommand(
  capture, "powershell",
).filter(({ id }) => id === "powershell");

interface IProps {
  study: IStudy;
  request: string;
}

interface IReview {
  inspection: IInspection;
  session: ISession;
}

function inspectorAddress(id: string, request: string): string {
  const params = new URLSearchParams(request);
  params.delete("scene");
  if (!params.size) {
    params.set("grid", "-4,-4,4,4");
    params.set("marks", "grid,grid/**");
    params.set("collisions", "required");
  }
  params.set("subject", id);
  return params.toString();
}

function sceneAddress(id: string, request: string): string {
  const params = new URLSearchParams(request);
  params.delete("subject");
  params.set("scene", id);
  return "?" + params;
}

/** Restore the request on the existing subject, preserving its worker and playhead. */
function SceneLink({ id, context }: {
  id: string;
  context: IAutoMovieViewerInspectorPanel.IContext;
}): ReactElement {
  const { dispatch, request } = context;
  useEffect(() => {
    function navigate(): void {
      const params = new URLSearchParams(location.search);
      if (params.get("scene") === id)
        dispatch({ type: "text", text: inspectorAddress(id, location.search) });
    }
    window.addEventListener("popstate", navigate);
    return () => window.removeEventListener("popstate", navigate);
  }, [dispatch, id]);
  const href = sceneAddress(id, AutoMovieViewerInspector.formatAddress(request));
  return <a data-scene-link="" href={href}>Link to this view</a>;
}

/** Retire both the displayed picture and a pending compilation on a scene change. */
export default function Inspector({ study, request }: IProps): ReactElement {
  const [opening] = useState(() => inspectorAddress(study.id, request));
  const [mount, setMount] = useState<IAutoMovieViewerInspectorProps>();
  const [review, setReview] = useState<IReview>();
  const [status, setStatus] = useState("Loading the scene…");
  const [ready, setReady] = useState<{ player: IAutoMoviePlayback; rate: number }>();
  const [error, setError] = useState<string>();

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const browser: Window & IAutoMoviePlayback.IHost = window;
    let own: IAutoMoviePlayback | undefined;
    let active: AbortController | undefined;
    const fail = (error: unknown): void => {
      if (signal.aborted || (error instanceof DOMException && error.name === "AbortError")) return;
      setError(error instanceof Error ? error.message : String(error));
    };
    let force = false;
    const selected = subject(study, {
      wantsForce: () => force,
      open(id, recipe) {
        signal.throwIfAborted();
        active?.abort();
        active = new AbortController();
        return open(id, recipe, active.signal, setStatus);
      },
      inspect(inspection, session) {
        if (!signal.aborted) setReview({ inspection, session });
      },
      fail,
    });
    setMount({
      subjects: { [study.id]: selected },
      initialText: opening,
      panels: [{
        id: "scene-address",
        title: "Scene address",
        order: 810,
        applies: () => true,
        Component: ({ context }) => <SceneLink id={study.id} context={context} />,
      }],
      captureCommand: command,
      onRequestChange(text) {
        if (signal.aborted) return;
        const { inspection } = AutoMovieRenderCapture.parsePlanAddress(text);
        force = inspection.marks.some((pattern) => AutoMovieRenderInspectionPath.matches("force", pattern));
        history.replaceState(history.state, "", sceneAddress(study.id, text));
      },
      onPlayback(player) {
        own = player;
        browser.__automoviePlayback = player;
        player.ready.then(() => {
          if (!signal.aborted) setReady({ player, rate: player.frameRate });
        }).catch(fail);
      },
    });
    return () => {
      controller.abort();
      active?.abort();
      if (own && browser.__automoviePlayback === own) delete browser.__automoviePlayback;
    };
  }, [study, opening]);

  return (
    <section
      className={styles.inspector}
      data-showcase=""
      data-active-scene={study.id}
      data-scene-status={error ? "error" : ready ? "ready" : "loading"}
      aria-label="Scene inspector"
    >
      {error ? <p role="alert">{error}</p> : !ready && <p role="status">{status}</p>}
      {mount && <AutoMovieViewerInspectorPage {...mount} />}
      {review && <Review {...review} id={study.id} playback={ready?.player} rate={ready?.rate} />}
    </section>
  );
}
