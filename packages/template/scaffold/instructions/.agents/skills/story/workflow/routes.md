# Story routes

## Recorded choices

### Choosing the route

Use the long route for causes, setups and payoffs that span many scenes or releases. Use the short route for films of a few minutes whose events fit in one screenplay, including shorts that share a world.

Record the route in `PROJECT.md`. In a workspace, `movies/shorts/<name>` takes the short route and `movies/series/<name>` the long route.

Asset-only work has no narrative: choose its form and scale through [direction](../planning/direction.md), and make the complete work unless the user authorizes a slice.

### Who writes the screenplay

At intake, use the user's explicit choice or ask which approach they want. Record their answer in `PROJECT.md`. Follow the chosen route in order. Changing or skipping a required stage needs the user's explicit direction. Creative delegation covers only the choices delegated.

| Choice | Narrative passes | Screenplay |
| --- | --- | --- |
| This workflow, recommended | The route's | Develop through those layers |
| Without this workflow | None | The writer [writes it directly](#direct-writing) |
| The user's, refined | The route's | Material, through [intake](../document-layout.md#intake-of-existing-work) |
| The user's, fixed | None | [Used exactly as given](#fixed-screenplay) |

### Direct writing

Settle [undelegated creative choices](../planning/requirements.md#asking-the-user) and record the [instructions](../planning/requirements.md#requirements). Write the screenplay directly from them.

### Fixed screenplay

[Take in the supplied revision](../document-layout.md#intake-of-existing-work) verbatim. Refer missing or unperformable story decisions under [concretization](../correction/repair.md#concretization).

## One chain

Trace commissioned video from settings or brief through screenplay, entities, needed motion laws, verified capabilities, scene compositions and film. With no narrative pass, use instructions in place of settings or brief.

Cite the preceding decisions each stage realizes.

## Separate contexts

Use separate contexts for the author, Evidence answerer and independent reviewer.

Start an authorized fresh context with the author's model. Pass the job and input paths without inherited conversation or memory. Report the task as unperformed if isolation is unavailable.

## Completion

For each Evidence pass, run the check with its required stages active in the production's saved `evidence.config.ts`. Read the unfiltered report. If it reports gaps, resolve them and rerun the check. Record the passing revision in `docs/acceptance/<output>.md` before saving the finished stages as disabled. Finish this handoff before independent review.

If an Evidence pass serves several outputs, record its closure once with the checked revision and all affected outputs. Link to the closure from their other acceptance records.

Check the reviewer's unit records and verdict against the revision read. Report later changes and open findings under [closed passes](../correction/repair.md#closed-passes).
