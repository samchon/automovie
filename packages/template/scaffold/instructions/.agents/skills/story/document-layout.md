# Document layout

## Documents

Create only locations the production uses. Select from layouts the installed Evidence package supports.

Commit instructions, bodies and Evidence answers. Keep review records local. Identify each current record by its inputs and record material conclusions there.

Follow [link direction](../prompting/structure.md#link-direction) in production documents. Cite a consumer by path and anchor in prose when provenance points back to it.

| Location, when used | Owns |
| --- | --- |
| `docs/instructions/*.md` | Requirements, source limits and delegated choices |
| `docs/body/settings/<domain>/<subject>.md` | One subject's facts per file |
| `docs/body/settings/outline/index.md` | Domain and file links, no facts |
| `docs/body/brief/<domain>/<subject>.md` | Short brief, one subject per file |
| `docs/body/treatments/NNN-event.md` | Events, causes, effects and reveals |
| `docs/body/scripts/NNN-part/NNN-episode.md` | Draft scenes and dialogue |
| `docs/body/screenplay/<film>/NNN-<scene>.md` | Final audiovisual scene text |
| `docs/research/index.md` | The source index |
| `docs/research/<discipline>/<topic>.md` | Studies of practices and styles |
| `references/` | Permitted study originals other than acquired media |
| Ignored `references/private/` | Originals with unconfirmed rights |
| `docs/contracts/work/...`, `docs/contracts/language/...` | Story contracts |
| `docs/contracts/work/discovery/results.md` | Discovery negatives |
| `docs/acceptance/<output>.md` | The output's tracked acceptance record |
| `docs/acceptance/catalog.md` | The catalog's accepted cases |
| `docs/evidence/construction/{units,files}/<layer>/...` | Evidence answers |
| Ignored `docs/review/draft/<layer>/<relative-file>.md` | Unit reviews |
| Ignored `docs/review/draft/<layer>/verdict/index.md` | Full verdict |

Number treatments by event order and keep the event files flat. Keep first-draft scripts with their release partitions and part indexes.

Keep separate construction answers for units and whole files.

Unit review files mirror the manuscript, and the current verdict covers the full population.

The verdict file also holds the findings and the author's decisions on them.

Group scenes by source film, planned or built, and give each scene a numbered file. The [film name](../development/source-layout.md#source) derives from the folder path. On the long route the file is `NNN-part/NNN-episode/NNN-<scene>.md`.

The research studies hold laws, limits and measurable targets. Their construction answers are whole-file answers, in `files/research/` of the evidence location.

The production's own story contracts supplement the shared ones and are cited as `work/...` and `language/...`.

Record the verdict and revision in the output's acceptance record. Link to each current verdict file included in the handoff. Give paths in plain text for verdicts kept locally. Use the catalog record for accepted cases. Project context owns `PROJECT.md`. [Media records](../production/media-records.md) own generation requests.

A part can group episodes by act, release block or another division suited to the format. For one continuous source film, keep its movements in one episode folder.

## Canon records

<!-- @reference `SETTINGS_DOMAINS` in `packages/evidence/src/narrative/internal/` supplies the order to `readSettingsFiles` and the domains to `createBriefFiles` and `createSettingsFiles`. -->

Give each settings or brief subject one file in its domain. Its production-relative path identifies the subject across scenes and films. Use H1 for the subject, H2 for facets and anchored H3s for facts and decisions. Cite the fact by path and [anchor](layers/notation.md#identities).

Use these folders for settings and brief domains. Evidence's settings reader uses the domain order below and sorts files by name within each folder. Name subject files in lower kebab case without numbering. Create only the domains and facets the work uses.

| Domain | What it holds |
| --- | --- |
| `world` | Rules, shown practices, defaults and tone |
| `cast` | Individual characters, their bodies, voices and relationships |
| `crowds` | Composition, arrangement, actions and reactions |
| `props` | Form, material, markings, handling and changes of state |
| `sets` | Shape, routes, levels, landmarks, dressing, use and state changes |
| `cinematography` | Framing grammar, camera movement and look |
| `sound` | Ambience and music palettes |

Without settings or a brief, use `docs/instructions/appearance-<subject>.md` for commissioned appearances. Preserve user-fixed interpretations. Embed commissioned canon references from `media/diffusion/images/<domain>/`. Report conflicts and resolve them at their owner.

### Scene elements

<!-- @reference The opening of [Knives Out](https://rian-johnson.com/pdfs/knives-out.pdf#page=2) describes the rooms along Fran's route. [ScreenSkills](https://www.screenskills.com/skills-checklists/scripted-film-and-tv/props-department/standby-props-skills/) covers prop continuity. [Movie Magic Scheduling](https://mms-docs.ep.com/Elements/ManagingElements.html) tracks named elements across scenes. -->

Identify places, people, props and groups in the [opening state](layers/notation.md#opening-state) or when they enter the action. Link each subject that has a record. Give a scene-local instance a stable name only when the action tracks it. A house key and a spare key may share a design but change hands separately. Describe other dressing and crowds collectively.

Keep identity through changes of holder, appearance or camera. Link new subjects to their brief or settings records when applicable. Instructions own shared subjects on routes without canon layers.

## Intake of existing work

Keep the supplied revision or retained reference. Record its identity, requirements, fixed quotations and limits on reinterpretation in the instructions. Apply the chosen writing route to authorized adaptations.

For a fixed screenplay, copy each identifiable scene verbatim to its screenplay file and record the source span. Refer ambiguous boundaries and missing text to the user.
