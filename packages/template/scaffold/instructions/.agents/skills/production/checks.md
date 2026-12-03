# Production checks

Define acceptance criteria for the commissioned outputs. For executable checks, create `src/executable/check.ts` with a default export of typed `IAutoMovieProductionCheck` targets from `@automovie/interface`. State each check's expectation, scope and evidence. List required IDs under `required[stage]`.

## First witness

Run the first relevant check with `pnpm run check --subject <id> --only <check> --run` as soon as the first staged passage provides its witness.

Import the measuring code statically from the check module and name that module as the check's `source`. The CLI binds the loaded source graph before the callback runs, so it refuses a `source` that the check module did not load. List every file the result depends on in `inputs`, including data outside the loaded graph. A directory input is refused.

Name the participant, effector, prop and interval in the check's `scope`. When the witness is missing, throw an error that names it instead of returning a number. Keep that criterion pending until the witness exists. When several conditions form one criterion, require them on the same effector at the same played occurrence. Locate an interrupted action from what played, not from its planned time. Use a [bounded capture](../visual-debugging/capture.md#times) for a picture question.

## Handoff

At handoff, run `pnpm run check --subject <id> --require <stage>`. Add `--run` to execute a needed measurement or refresh a configured capture. Record the result and keep the stage open until all required checks pass.

Run the check again when a change to its loaded source or inputs makes the stored result stale.

Use `kind: "delivery"` for an AutoMovie render with its published report. For an externally assembled cut, bind the executable check to the delivered file and measure its decoded streams against the profile. Record observed cue times in the film's acceptance record.

Use independent visual judgment where the stage requires it.
