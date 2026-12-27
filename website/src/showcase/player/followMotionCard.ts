import type { IMotionView } from "./mountMotion";

/**
 * Play while the link is pointed at or focused. Either may already be
 * true when the example finishes loading. A second reason to play must
 * neither restart the example nor stop it when the first reason goes away.
 *
 * @returns What stops listening when the card leaves the page.
 */
export function followMotionCard(
  link: EventTarget & { matches(selector: ":hover" | ":focus"): boolean },
  reduced: EventTarget & Pick<MediaQueryList, "matches">,
  view: Pick<IMotionView, "seek" | "play">,
  still: number,
): () => void {
  let playing: boolean | undefined;
  function update(): void {
    const play = !reduced.matches && (link.matches(":hover") || link.matches(":focus"));
    if (play === playing) return;
    view.seek(play ? 0 : still);
    view.play(play);
    playing = play;
  }
  update();
  const events = ["pointerenter", "pointerleave", "focus", "blur"];
  for (const event of events) link.addEventListener(event, update);
  reduced.addEventListener("change", update);
  return () => {
    for (const event of events) link.removeEventListener(event, update);
    reduced.removeEventListener("change", update);
  };
}
