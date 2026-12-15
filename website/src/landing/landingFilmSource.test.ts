import assert from "node:assert/strict";
import { test } from "vitest";

import { SCENES } from "@automovie/gallery";
import type { IPlaygroundComposition, IScene } from "@automovie/gallery";

import type { ILandingFilm } from "./ILandingFilm";
import { LANDING_FILM } from "./LANDING_FILM";
import { landingFilmSource } from "./landingFilmSource";

/** Find the actual scene the landing page stages. */
function round(): IScene {
  const scene: IScene | undefined = SCENES.find(
    ({ id }: IScene): boolean => id === "kickboxing-round",
  );
  assert.ok(scene?.composition, "the landing round is composed");
  return scene;
}

test("the landing modules print the full round with the published defences", (): void => {
  const sources: readonly string[][] = landingFilmSource(round(), LANDING_FILM);
  assert.equal(sources.length, 2);
  const [first, second]: string[] = sources.map(
    (source: string[]): string => source.join("\n"),
  );
  assert.equal(first!.match(/\.play\(/gu)?.length, 16);
  assert.equal(second!.match(/\.play\(/gu)?.length, 18);
  assert.match(first!, /AutoMovieMotionHumanStrike\.defend/u);
  for (const kind of ["sway", "parry", "cover", "check"])
    assert.ok(first!.includes(`kind: "${kind}"`), `the first exchange uses ${kind}`);
  assert.ok(second!.includes('import { firstExchange } from "./firstExchange";'));
  for (const kind of ["roll", "highBlock"])
    assert.ok(second!.includes(`kind: "${kind}"`), `the second exchange uses ${kind}`);
  assert.ok(second!.includes('of: "kr-ko", event: "impact"'));
  assert.ok(second!.includes('name: "gestureCheer"'));
  for (const beat of LANDING_FILM.beats) {
    const source: string = LANDING_FILM.modules[0]!.beats.includes(beat.anchor) ? first! : second!;
    assert.ok(source.includes(`${LANDING_FILM.file}#${beat.anchor} ${beat.text}`));
  }
});

test("Ren holds his guard and steps back in before the finishing feint", (): void => {
  const ren: IPlaygroundComposition.IPerformer = round().composition!.performers.find(
    ({ subject }: IPlaygroundComposition.IPerformer): boolean => subject === "red",
  )!;
  const beat: ILandingFilm.IBeat = LANDING_FILM.beats.find(
    ({ anchor }: ILandingFilm.IBeat): boolean => anchor === "s01-b04",
  )!;
  const [start, end]: [number, number] = beat.spans.red!;
  const actions: string[] = ren.actions.slice(start, end + 1).map(
    ({ name }: IPlaygroundComposition.IAction): string => name,
  );
  assert.deepEqual(actions, ["flinch", "strikeGuard", "step"]);
  assert.equal(ren.actions[end + 1]!.anchor, "kr-feint2");
});

test("the landing source refuses a screenplay that leaves an action between beats", (): void => {
  assert.throws((): readonly string[][] => landingFilmSource(round(), {
    ...LANDING_FILM,
    beats: LANDING_FILM.beats.map((beat: ILandingFilm.IBeat): ILandingFilm.IBeat => beat.anchor === "s01-b01"
      ? { ...beat, spans: { ...beat.spans, blu: [0, 2] } }
      : beat),
  }), /s01-b02 must start blu's chain at action 3/u);
});
