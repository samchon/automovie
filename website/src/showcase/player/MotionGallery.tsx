"use client";

import { type ReactElement, useEffect, useState } from "react";

import { type IMotion, MOTIONS, motionAt } from "../catalog/MOTIONS";
import { MotionCard } from "./MotionCard";
import { MotionStage } from "./MotionStage";
import styles from "./motions.module.css";

/** The gallery of motion examples, with the opened one above its cards. */
export function MotionGallery(): ReactElement {
  const [opened, setOpened] = useState<IMotion>();
  useEffect(() => {
    const read = (): void => setOpened(motionAt(location.search));
    read();
    window.addEventListener("popstate", read);
    return () => window.removeEventListener("popstate", read);
  }, []);
  function open(id: string): void {
    if (id === opened?.id) return;
    history.pushState(null, "", id === "" ? location.pathname : `?motion=${id}`);
    setOpened(motionAt(location.search));
  }
  return (
    <main className="am-app">
      <div className="am-catalogue">
        <header className="am-catalogue-head">
          <h1>Motions</h1>
          <p>Point at a picture to see it move. Open it to look around.</p>
        </header>
        {opened === undefined ? null : <MotionStage key={opened.id} motion={opened} close={() => open("")} />}
        <ul className={`am-object-grid ${styles.grid}`} aria-label="Examples">
          {MOTIONS.map((motion) => <MotionCard key={motion.id} motion={motion} open={open} />)}
        </ul>
      </div>
    </main>
  );
}
