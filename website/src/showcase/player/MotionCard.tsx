"use client";

import { type MouseEvent, type ReactElement, useEffect, useRef, useState } from "react";

import { SITE_BASE } from "../../SITE_BASE";
import { REDUCED_MOTION } from "../../stage/REDUCED_MOTION";
import { SharedStage } from "../../stage/SharedStage";
import type { IMotion } from "../catalog/MOTIONS";
import type { IMotionView } from "./mountMotion";
import styles from "./motions.module.css";

/**
 * One example as a card: a still pose that plays while the card is pointed at
 * or focused, and a link that opens the example large.
 *
 * It fetches its example only when it comes near the window.
 */
export function MotionCard({ motion: { id, title, text, still }, open }: {
  motion: IMotion;

  /** Open the example without leaving the page. */
  open: (id: string) => void;
}): ReactElement {
  const canvas = useRef<HTMLCanvasElement>(null);
  const view = useRef<IMotionView | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");

  useEffect(() => {
    const element = canvas.current!;
    const controller = new AbortController();
    const { signal } = controller;
    const cancel = SharedStage.near(element, () => {
      import("./mountMotion")
        .then(({ mountMotion }) => mountMotion(id, element, undefined, signal))
        .then((mounted) => {
          if (signal.aborted) return mounted.unmount();
          try {
            mounted.seek(still);
          } catch (error) {
            mounted.unmount();
            throw error;
          }
          view.current = mounted;
          setState("ready");
        })
        .catch(() => {
          if (!signal.aborted) setState("failed");
        });
    });
    return () => {
      controller.abort();
      cancel();
      view.current?.unmount();
      view.current = null;
    };
  }, [id, still]);

  function play(on: boolean): void {
    if (window.matchMedia(REDUCED_MOTION).matches) return;
    view.current?.seek(on ? 0 : still);
    view.current?.play(on);
  }
  function click(event: MouseEvent): void {
    // A new tab or window stays the browser's own matter.
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    open(id);
  }
  return (
    <li className="am-object-card" data-motion-card={id} data-state={state}>
      <a
        href={`${SITE_BASE}/motions/?motion=${id}`}
        className="am-object-link"
        onClick={click}
        onPointerEnter={() => play(true)}
        onPointerLeave={() => play(false)}
        onFocus={() => play(true)}
        onBlur={() => play(false)}
      >
        <span className="am-object-view">
          <canvas ref={canvas} aria-hidden="true" />
          {state === "ready" ? null : (
            <span className="am-object-note" aria-hidden="true">
              {state === "loading" ? "Loading…" : "This example did not load."}
            </span>
          )}
        </span>
        <span className="am-object-title">{title}</span>
        <span className={styles.text}>{text}</span>
      </a>
    </li>
  );
}
