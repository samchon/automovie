# Delivery review

Inspect the complete current output against the [commission](../production/project-context.md). Assign [independent review](../story/workflow/routes.md#separate-contexts) when required. Label self-review and unavailable checks.

## Output reviews

### Narrative

For [direct writing or fixed text](../story/workflow/routes.md#who-writes-the-screenplay), check completeness and compare fixed text verbatim with the supplied revision. Record the handoff without a narrative verdict.

Where narrative passes apply, lock the recipient's first reading before consulting plans or Evidence. Check setups, consequences, ending, promises, duration, narrative records and commissioned references.

### Video

As the independent viewer, watch the exact complete cut continuously at 1×. Record audience cues and losses before reading plans or repair notes. For a disputed beat, identify what conveyed its cause and whether the picture made the action readable.

For a narrative, record what the opening promises, what the audience knows at each choice or reveal, and what the ending delivers. Check each payoff against its setup.

Ask the user or their delegate for unavailable playback observations. Use [user listening](../audio/listening.md#user-listening) for sound. Keep the cut pending until required observations and repairs are complete.

Check the commissioned [hint channels](../motion/control-channels.md), [direct film finish](../video/direct-film.md#what-to-look-for) or generated takes. On routes with narrative passes, check their records after the independent viewing.

#### Decoded frame review

Decode the exact candidate under the [capture timing rules](../visual-debugging/capture.md#times). Follow every visible actor in presentation order on frames or labeled sheets. Open full-size frames for unclear details.

Record frame indices, times, observations and every defect in each window, including slight unnatural motion or reactions. Acceptance requires these findings and separate continuous 1× viewing.

### Measurement and comparison

Compare source and delivery across scenes and joins. For an AutoMovie render, use the check command's diagnostics and captures. Label sheets in film time.

For generated footage, map the request, selected take, trim and conform to the decoded cut. Include cues added in finishing. Record where each required cue or state change survives or is lost. Check the reveal, continuity and commissioned sound on both sides of affected joins.

Open cited studies after first viewing. Check the exported beats, actors, props and contacts in the [delivery camera](../motion/cameras-and-lights.md). For pace findings, time cue to outcome in source and delivery.

Compare each release unit and the assembled running time with the commission. Trace a shortfall to the performed action, recorded speech or edit. Locate any promised event missing from the cut.

Verify the assembled file's [delivery profile](../production/project-context.md#the-delivery-profile), including raster, frame count, presentation times and commissioned audio levels. Measure picture on output frames and sound on decoded audio. Compare revisions at [matching times](../visual-debugging/comparison.md). Keep accepted sheets and measurements under [media records](../production/media-records.md#files). Repair regressions or obtain the owner's acceptance.

### Assets

Open each commissioned [appearance reference](../image/canon-references.md) from its subject record, compare it with the description and record which views the user accepted.

Test visual assets in the commissioned use, including promised views and controls. Inspect shape, contact, deformation and movement under [form inspection](../3d-modeling/inspection.md) where applicable. For audio, follow [listening](../audio/listening.md).

## Narrative records

For open passes, check current bodies, contracts and answers under [route completion](../story/workflow/routes.md#completion). For closed passes, report the revision covered by their reviews and available validation results under [closed-pass rules](../story/correction/repair.md#closed-passes). Read required reports unfiltered after the independent reading. Limit a pilot verdict to its inspected slice.

## Acceptance record

For text or a standalone asset, include the revision, checks, observations and remaining limits in the handoff. For a film or whole motion hint, keep one `docs/acceptance/<film>.md` across revisions. Record:

- Candidate revision, scenes, beats, actors, views, contacts and joins reviewed
- Frame reviewer, cadence, sheets and findings
- 1× viewer or listener and observations
- Technical results and judgment of depicted practice
- Disputed findings, times, resolutions and open repairs or approved exclusions
- The director's decision on that cut

At handoff, run and record the [required production checks](../production/checks.md).

Limit retake verdicts to the interval checked. Promote only a cut with current whole-film approval. Retain withdrawn decisions as history. Keep observations [outside the contract graph](../contracts/items.md#outside-the-graph).

### Passage observations

Open the acceptance record when the director assigns the first passage. Name the subject or candidate, intended interval and view. After capture or playback, add the exact source or file, observed frames or seconds, viewing mode, witness and remaining questions. Mark planned, partial and complete coverage by their recorded extent.

A diagnostic view can locate a successful transfer whose cause the delivery camera hides. Record those physical and screen observations separately. Withhold passage observations from the independent viewer until the first reading under [Video](#video) is recorded.

### First-candidate record

Keep one `docs/acceptance/<output>.candidate.json` for each commissioned output with `pnpm run candidate`, which prints its usage when run alone. Open it at intake. Mark the production `independent` for an observational benchmark that keeps its own decisions. Mark it `assisted` when anyone besides the commissioning user and the production's agents helped.

Run `present` when the director first presents the output to the user. Give the delivered file or render report, your observation mode, the observed scope, your decision, each unresolved question and any recorded cost.

Record each user request against that candidate, with its review mark when one exists. Use `correction` for an actionable defect within the [commissioned scope](../production/project-context.md#commissioned-scope) and `revision` for any other change. Run `complete` when the user's review of the first candidate ends. Keep later candidates in the acceptance record and its marks.

## Repairs

Send the repair owner the exact passage, time or frame, failed criterion and observed loss.

Mark a render with a matching published report using `automovie review --file <video> --at <seconds> --note <text>`. Preserve the marked artifact and reopen with `automovie review --mark <review.json>`. Rebind only to a known time in the current file. For a cut without that report, record its file digest and decoded frame or timestamp in the acceptance record.

Send faults in blocking, performance, camera, editing or sound to the film owner. If faithful staging exposes a missing or faulty story decision, follow [concretization](../story/correction/repair.md#concretization).

Replay the repair and its joins against the screenplay. Inspect the rebuilt cut before approval.
