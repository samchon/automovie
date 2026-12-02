# Source layout

## Source

Pair each source module by path with the document it realizes.

| Location | Owns |
| --- | --- |
| `src/entities/<kind>/<subject>/` | One subject |
| `src/composition/scenes/<film>/<scene>/` | One scene file's composition |
| `src/composition/scenes/catalog/<module>/` | Module case for review catalog |
| `src/composition/films/<film>.ts` | One delivered video |
| `src/composition/films/catalog.ts` | The review catalog, never delivered |
| `src/laws/<discipline>/` | Reusable custom actions, rules and tables |
| `src/interactions/<discipline>/` | A relation shared by several film scenes |
| `src/consequences/` | Commissioned effects and sound cues |
| `src/*.ts` | Page entries, capture subject list and film selector |
| `src/executable/` | The Node commands the production scripts run |
| `src/integrations/<provider>/` | Code for an adopted provider or local tool |
| `test/features/<source path>/` | Unit tests of the source at the same path |
| `public/` | Small fixed browser inputs |

Entities, scenes and films are every film's base. Add the laws, interactions and consequences folders only for the needs below, and create no empty folder.

### Entities

`<kind>` is `cast`, `crowds`, `props`, `sets`, `cameras` or `lights`. Keep the public `<Subject>.ts` class and its fragments in the subject's folder.

### Scenes and films

A scene realizes its screenplay file.

A film owns scene order, transitions, titles and subtitles. A direct 3D film also owns any commissioned or declared camera response, grade and sound. The delivered render follows the [delivery profile](../production/project-context.md#the-delivery-profile). A hint render follows the format its consumer needs.

Register every film in `src/composition/films/index.ts`. Derive `<film>` from its path under `docs/body/screenplay/` by replacing `/` with `--`, and `<scene>` from its file name without `.md`. Keep the film's media in `media/automovie/<film>/` under [media records](../production/media-records.md).

A catalog case is a function or public method its implementation module exports. It takes the parameters of the behavior or entity state it exhibits.

### Laws, interactions and consequences

Keep a custom template made from public commands and its playing in the composition while only that scene uses them. Put reusable custom templates and rules in `src/laws/<discipline>/`. Send missing package primitives to their package owner.

A relation stays in its scene until a second scene, a catalog case included, uses it.

Split `src/consequences/` into `effects/` for outcome effects and `sound/` for outcome sound cues.

### Hosts, commands and integrations

The production owns and maintains its scaffold copies of unpublished Node tooling.

`src/integrations/<provider>/` realizes the `docs/prompts/` generation requests for an adopted provider, such as a video-generation service. No film or scene calls it, because generation stays outside deterministic playback.

Record each adopted host or integration and its authority in [project context](../production/project-context.md).

Keep public setup and sample environment variables in the runtime `README.md` and `.env.example`, and secrets in the ignored `.env`.

### Records to code

Each settings or brief domain maps onto code:

| Domain | Becomes |
| --- | --- |
| Cast, crowds, props and sets | Entities of the same kind |
| Cinematography | Camera and light entities, and the film's look |
| World rules | Outcomes the screenplay decides under them |
| Sound palettes | Each shot's sound description |
| Weather and atmosphere | A set's state by story day |

For a generated film, carry each shot's sound description into its video requests. Derive ambience from the set's state when the commission includes sound.

A generated film carries its look in the video prompts' shared description. A direct 3D film carries it in its entities' detail materials and its grade.

## Imports

Import downward only: from hosts and commands to films, then scenes, then consequences, interactions and entities, then laws and installed packages. Tests may import any source folder.

A subject never imports another subject, because an interaction relates subjects by role. A scene never imports another scene, because a film orders scenes.

## Files

Each source file exports one declaration named as the file. Split a file by responsibility, never by line count.

Code that every production would need belongs in the installed packages, never in a production folder.

Add no production-specific rule to the lint configuration.
