# Production checks

Define acceptance criteria for the commissioned outputs. For executable checks, create `src/executable/check.ts` with a default export of typed `IAutoMovieProductionCheck` targets from `@automovie/interface`. State each check's expectation, scope and evidence. List required IDs under `required[stage]`.

## First witness

Run the first relevant check with `pnpm run check --subject <id> --only <check> --run` as soon as the evidence it measures exists.

Import the measuring code statically from the check module and name that module as the check's `source`. The CLI binds the loaded source graph before the callback runs, so it refuses a `source` that the check module did not load. List every file the result depends on in `inputs`, including data outside the loaded graph. A directory input is refused.

Name the subject and conditions in the check's `scope`. Include the relevant part, view or interval where the criterion depends on it. If the witness is missing, throw an error that identifies it. The CLI records a failure and the stage stays open until the check passes.

For a single motion criterion with concurrent conditions, check them on the same effector at the played occurrence. Locate an interrupted action by its played time. Use a [bounded capture](../visual-debugging/capture.md#times) for a picture question.

## Handoff

At handoff, run `pnpm run check --subject <id> --require <stage>`. Add `--run` to execute a needed measurement or refresh a configured capture. Record the result and keep the stage open until all required checks pass.

Run the check again when a change to its loaded source or inputs makes the stored result stale.

Use `kind: "delivery"` for an AutoMovie render with its published report. For an externally assembled cut, bind the executable check to the delivered file and measure its decoded streams against the profile. Record observed cue times in the film's acceptance record.

Use independent visual judgment where the stage requires it.
