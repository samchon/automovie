/** One example of the gallery, as its card shows it. */
export interface IMotion {
  /** The name of its recipe, its prepared file and its address. */
  readonly id: string;

  /** What a visitor reads under the picture. */
  readonly title: string;

  /** One plain sentence about what happens. */
  readonly text: string;

  /** The second whose pose stands on the card. */
  readonly still: number;
}

/** The examples, in the order of the page. It loads no package, so the cards appear at once. */
export const MOTIONS = [
  { id: "walk", title: "Walk", text: "Three steps forward and a quiet stop.", still: 0.9 },
  { id: "jump", title: "Jump over a bar", text: "Crouch, spring over a low hurdle and land softly.", still: 1.5 },
  { id: "box-step", title: "Box step", text: "The four corners of a first dance lesson.", still: 1.05 },
  { id: "cheer", title: "Cheer", text: "Both fists go up and shake in triumph.", still: 0.8 },
  { id: "bow", title: "Bow", text: "A formal bow, held for a breath.", still: 1.8 },
  { id: "salute", title: "Salute", text: "The hand snaps to the brow and back.", still: 0.8 },
  { id: "shrug", title: "Shrug", text: "Shoulders and open palms say who knows.", still: 1.1 },
  { id: "crouch", title: "Crouch", text: "Down to the heels and up again.", still: 1.7 },
  { id: "scarf-turn", title: "Turn with a scarf", text: "A quick turn of the head while a loose scarf follows.", still: 1.1 },
] as const satisfies readonly IMotion[];

/** The name of one example. */
export type MotionId = (typeof MOTIONS)[number]["id"];

/** Only a published card can select a baked example. */
export function motionAt(search: string): IMotion | undefined {
  const selected = new URLSearchParams(search).get("motion");
  return MOTIONS.find(({ id }) => id === selected);
}
