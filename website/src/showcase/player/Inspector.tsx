import type { IAutoMoviePlayback } from "@automovie/interface";
import { AutoMovieRenderCapture, AutoMovieRenderInspectionPath } from "@automovie/render";
import {
  AutoMovieViewerInspector,
  AutoMovieViewerInspectorPage,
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

/** Retire both the displayed picture and a pending compilation on navigation. */
export default function Inspector({ study, request }: IProps): ReactElement {
  const [mount, setMount] = useState<IAutoMovieViewerInspectorProps>();
  const [review, setReview] = useState<IReview>();
  const [status, setStatus] = useState("Loading the scene…");
  const [playback, setPlayback] = useState<IAutoMoviePlayback>();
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
    const params = new URLSearchParams(request);
    if (!params.size) {
      params.set("grid", "-4,-4,4,4");
      params.set("marks", "grid,grid/**");
      params.set("collisions", "required");
    }
    params.set("subject", study.id);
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
      initialText: params.toString(),
      captureCommand: command,
      onRequestChange(text) {
        if (signal.aborted) return;
        const { inspection } = AutoMovieRenderCapture.parsePlanAddress(text);
        force = inspection.marks.some((pattern) => AutoMovieRenderInspectionPath.matches("force", pattern));
        const params = new URLSearchParams(text);
        params.delete("subject");
        params.set("scene", study.id);
        history.replaceState(history.state, "", "?" + params);
      },
      onPlayback(player) {
        own = player;
        browser.__automoviePlayback = player;
        player.ready.then(() => {
          if (!signal.aborted) setPlayback(player);
        }, fail);
      },
    });
    return () => {
      controller.abort();
      active?.abort();
      if (own && browser.__automoviePlayback === own) delete browser.__automoviePlayback;
    };
  }, [study, request]);

  return (
    <section
      className={styles.inspector}
      data-showcase=""
      data-active-scene={study.id}
      data-scene-status={error ? "error" : playback ? "ready" : "loading"}
      aria-label="Scene inspector"
    >
      {error ? <p role="alert">{error}</p> : !playback && <p role="status">{status}</p>}
      {mount && <AutoMovieViewerInspectorPage {...mount} />}
      {review && <Review {...review} id={study.id} playback={playback} />}
    </section>
  );
}
