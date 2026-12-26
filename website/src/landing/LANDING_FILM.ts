import type { ILandingFilm } from "./ILandingFilm";

/** Abridged examples for the landing page and its illustration of beat coverage. */
export const LANDING_FILM: ILandingFilm = {
  file: "docs/body/screenplay/round/010-round-one.md",
  heading: "The round",
  section: { anchor: "s01", title: "Round one" },
  beats: [
    {
      anchor: "s01-b01",
      title: "Feeling out",
      text: "They circle at kicking range. Kai's jab falls short. Ren steps in and feints with his left.",
      cites: ["ren.md#stance", "kai.md#guard"],
    },
    {
      anchor: "s01-b02",
      title: "Ren's combination",
      text: "Jab, cross, lead hook, then the low kick. Kai blocks the punches and checks the kick.",
      cites: ["ren.md#temper", "kai.md#guard"],
    },
    {
      anchor: "s01-b03",
      title: "Kai answers",
      text: "Kai's cross lands on Ren's guard and his switch kick on Ren's braced right thigh. Ren's rear hook lands on Kai's guard.",
      cites: ["kai.md#guard", "ren.md#temper"],
    },
    {
      anchor: "s01-b04",
      title: "The teep",
      text: "Kai's teep lands on Ren's body. Ren flinches, holds his guard as Kai recovers, then steps back in.",
      cites: ["kai.md#guard", "gym.md#ring"],
    },
    {
      anchor: "s01-b05",
      title: "The finish",
      text: "Ren feints with his left. Kai drops his guard to block a body shot. Ren’s right kick catches him on the jaw. Kai falls.",
      cites: ["ren.md#temper", "ren.md#stance"],
    },
  ],
  brief: {
    file: "docs/body/brief/cast/ren.md",
    text: [
      "# Ren",
      "",
      "## Stance {#stance}",
      "",
      "Orthodox. Leads with the left hand and kicks off the rear leg.",
      "",
      "## Temper {#temper}",
      "",
      "Presses forward and takes a hit to land one.",
    ],
  },
  decisions: ["ren.md#stance", "ren.md#temper", "kai.md#guard", "gym.md#ring"],
  modules: [
    {
      file: "src/composition/scenes/round/010-round-one/firstExchange.ts",
      beats: ["s01-b01", "s01-b02"],
    },
    {
      file: "src/composition/scenes/round/010-round-one/secondExchange.ts",
      beats: ["s01-b03", "s01-b04", "s01-b05"],
    },
  ],
  record: [
    "### Feeling out {#s01-b01}",
    "<!-- @evidence docs/body/brief/cast/ren.md#stance Ren leads with his left. -->",
    "<!-- @evidence docs/body/brief/cast/kai.md#guard Kai probes with his jab. -->",
    "",
    "They circle at kicking range. Kai's jab falls short. Ren steps in and feints with his left.",
  ],
};
