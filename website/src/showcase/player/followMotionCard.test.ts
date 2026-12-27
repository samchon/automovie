import assert from "node:assert/strict";
import { test } from "vitest";

import { followMotionCard } from "./followMotionCard";

test("a card loaded under the pointer or keyboard focus plays until both leave", (): void => {
  for (const first of [":hover", ":focus"]) {
    const active = new Set([first]);
    const link = Object.assign(new EventTarget(), {
      matches: (selector: string) => active.has(selector),
    });
    const reduced = Object.assign(new EventTarget(), { matches: false });
    const changes: (number | boolean)[] = [];
    const stop = followMotionCard(link, reduced, {
      seek: (second) => { changes.push(second); },
      play: (on) => { changes.push(on); },
    }, 1.5);
    assert.deepEqual(changes, [0, true]);
    active.add(first === ":hover" ? ":focus" : ":hover");
    link.dispatchEvent(new Event(first === ":hover" ? "focus" : "pointerenter"));
    active.delete(first);
    link.dispatchEvent(new Event(first === ":hover" ? "pointerleave" : "blur"));
    assert.deepEqual(changes, [0, true]);
    active.clear();
    link.dispatchEvent(new Event(first === ":hover" ? "blur" : "pointerleave"));
    assert.deepEqual(changes, [0, true, 1.5, false]);
    stop();
    active.add(":focus");
    link.dispatchEvent(new Event("focus"));
    assert.equal(changes.length, 4);
  }
});

test("reduced motion keeps a focused card still and restores the still pose during play", (): void => {
  const link = Object.assign(new EventTarget(), { matches: () => true });
  const reduced = Object.assign(new EventTarget(), { matches: true });
  const changes: (number | boolean)[] = [];
  const stop = followMotionCard(link, reduced, {
    seek: (second) => { changes.push(second); },
    play: (on) => { changes.push(on); },
  }, 0.75);
  link.dispatchEvent(new Event("focus"));
  assert.deepEqual(changes, [0.75, false]);
  reduced.matches = false;
  reduced.dispatchEvent(new Event("change"));
  reduced.matches = true;
  reduced.dispatchEvent(new Event("change"));
  stop();
  reduced.matches = false;
  reduced.dispatchEvent(new Event("change"));
  assert.deepEqual(changes, [0.75, false, 0, true, 0.75, false]);
});
