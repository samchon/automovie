import assert from "node:assert/strict";
import { test } from "vitest";

import { SCENES } from "@automovie/gallery";
import type { IPlaygroundComposition, IScene } from "@automovie/gallery";
import { MotionInventory } from "@automovie/gallery/compute";

import type { ILandingFilm } from "./ILandingFilm";
import { LANDING_FILM } from "./LANDING_FILM";
import { landingFilmSource } from "./landingFilmSource";

/** How many calls play an action, those over it included. */
function plays({ over = [] }: IPlaygroundComposition.IAction): number {
  return over.reduce((sum: number, each: IPlaygroundComposition.IAction): number => sum + plays(each), 1);
}

/** Find the actual scene the landing page stages. */
function round(): IScene {
  const scene: IScene | undefined = SCENES.find(
    ({ id }: IScene): boolean => id === LANDING_FILM.scene,
  );
  assert.ok(scene?.composition, "the landing round is composed");
  return scene;
}

test("the landing modules print the full round with the published defences", (): void => {
  const sources: readonly string[][] = landingFilmSource(round(), LANDING_FILM);
  assert.equal(sources.length, LANDING_FILM.modules.length);
  const [first, second]: string[] = sources.map(
    (source: string[]): string => source.join("\n"),
  );
  // Each module plays the actions of its beats. A single overlay is handed to
  // `over` itself, a track of them to its builder.
  for (const [index, { beats }] of LANDING_FILM.modules.entries()) {
    const spans: ILandingFilm.IBeat["spans"][] = beats.map((anchor: string) =>
      LANDING_FILM.beats.find((beat: ILandingFilm.IBeat): boolean => beat.anchor === anchor)!.spans);
    const played: number = round().composition!.performers
      .flatMap(({ subject, actions }) => spans.flatMap((span) => actions.slice(span[subject]![0], span[subject]![1] + 1)))
      .reduce((sum: number, action: IPlaygroundComposition.IAction): number => sum + plays(action), 0);
    assert.equal(sources[index]!.join("\n").match(/\.(?:play|over)\((?!\()/gu)?.length, played);
  }
  assert.match(first!, /AutoMovieMotionHumanStrike\.defend/u);
  for (const kind of ["sway", "parry", "cover", "check"])
    assert.ok(first!.includes(`kind: "${kind}"`), `the first exchange uses ${kind}`);
  assert.ok(second!.includes('import { firstExchange } from "./firstExchange";'));
  for (const kind of ["roll", "highBlock"])
    assert.ok(second!.includes(`kind: "${kind}"`), `the second exchange uses ${kind}`);
  assert.match(second!, /type: "instant", performer: "\w+", anchor: "kr-ko", name: "impact"/u);
  for (const { subject, actions } of round().composition!.performers)
    for (const { name } of actions) {
      const source: MotionInventory.ISource | undefined = MotionInventory.templates.get(name)?.source;
      assert.ok(source, `${name} is bound`);
      assert.ok(
        first!.includes(`${source.expression}(`) || second!.includes(`${source.expression}(`),
        `${subject}'s ${name} prints as ${source.expression}`,
      );
    }
  for (const beat of LANDING_FILM.beats) {
    const source: string = LANDING_FILM.modules[0]!.beats.includes(beat.anchor) ? first! : second!;
    assert.ok(source.includes(`${LANDING_FILM.file}#${beat.anchor} ${beat.text}`));
  }
});

test("the landing source refuses a screenplay that leaves an action between beats", (): void => {
  assert.throws((): readonly string[][] => landingFilmSource(round(), {
    ...LANDING_FILM,
    beats: LANDING_FILM.beats.map((beat: ILandingFilm.IBeat): ILandingFilm.IBeat => beat.anchor === "s01-b01"
      ? { ...beat, spans: { ...beat.spans, blu: [0, 2] } }
      : beat),
  }), /s01-b02 must start blu's chain at action 3/u);
});
