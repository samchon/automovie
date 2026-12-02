# Direct film speech

## Faces and speech

<!-- @reference `IAutoMovieDialogueLipSync` in `@automovie/interface`, `measureDialogueLipSync` in `@automovie/render`, and `renderVideoImplementation` in `@automovie/cli` define measurement and publication. -->

Use the face controls the representation provides. Take accepted speech from [acquisition](../../audio/acquisition.md). Record the available phoneme chunks or a named forced alignment with the take.

For synthesized `sound.lines`, the film's `speak` receives the mouth samples that capture and render use. In `seek` and `seekShot`, apply them over each speaking actor's expression. Read them on the film clock, including during transitions.

For live recordings or a finished mix, align the required mouth motion to the adopted audio in film time. The automatic line sampler reads only synthesized `sound.lines` with receipts.

| Representation | Apply |
| --- | --- |
| Polygon man or Human | `jaw` from loudness |
| A model with the mapped face controls | `visemes` or loudness through `aa` |

Check the speaker-to-actor bindings and enabled face channels on the selected model. The lip-sync report measures recorded mouth signals. The render command blocks publication on a measured failure.

Read unmeasured reasons in `IAutoMovieDialogueLipSync`. For `mouth-not-drawn`, inspect the seek functions. For `speaker-not-bound`, inspect `sound.speakers`. For measured lag, compare the phoneme times and start frame with the displayed mouth.

Inspect the displayed mouth across a closure and opening where the line uses them. Watch and [listen](../../audio/listening.md#listening-and-acceptance) to verify the speaker and synchronization, including lines with no measurement.
