# Video prompts

Describe identity, appearance, action, setting, light and commissioned sound where the submitted inputs leave them open. Preserve the positions, timing and camera the request's adherence keeps.

Use natural sentences for input roles, shared description, request and sound. Follow the chosen [model's guide](models.md) for its required format.

Take performance and framing from the staged scene and appearance from the adopted records. Return a missing realization choice to the film author. Refer a missing story decision under [concretization](../../story/correction/repair.md#concretization).

## Prompt parts

### Input roles

State each input's role, as its request plans it, in the model's wording, with what the request's adherence keeps. Name the hint video only there; elsewhere, describe the people and objects as they will appear in the finished film.

### Shared description

Write each person, place and prop once per wardrobe, makeup or wound state, from the record that owns it. Write the film's look once, from [project context](../../production/project-context.md).

Cite the [shared descriptions](../../production/media-records.md) in each request. Reuse their exact text, disable prompt rewriting and omit visible first-frame details if the guide requires it.

### Request paragraph

Match each depicted person or prop to its [scene identity](../../story/document-layout.md#scene-elements) in the request record. In the prompt, use the model's reference token where available and describe a distinguishing feature or starting position. Track the same subject through crossings and handovers.

Write missing action, reaction and camera information in beat order. Include a required expression or focus change that the submitted inputs leave open. Where supported, time prompt segments from the performed beat's frames.

### Sound

Write sound directions only for commissioned sound the model can produce. Use the documented dialogue notation, name speakers as in the shared description and separate dialogue, effects and ambience.

Leave the scene's score for [film sound](../../audio/film-sound.md#one-bed-and-one-score-per-scene). Keep music played on screen as the screenplay decides it when sound is commissioned.

## Wording

Describe what to show, not what to avoid, because a negated word still primes its concept. Use a negative field or exclusion wording only as the model's guide describes. An example is a model that adds music or subtitles unless told not to.

Keep duration, size, frame rate and seed in the request's settings, because prose such as "make it longer" changes nothing.

## Still frames

A model that takes only still frames gets no motion from the hint. Write one camera move per request, because a chain of moves is followed less reliably. Write its actions as countable steps, such as "takes three steps and stops at the rail".

## Pre-submission check

Compare the prompt with the submitted inputs. For moving inputs, inspect the start, middle, end and required changes within the interval.

- Identify each tracked subject or group unambiguously.
- Match the positions, order and camera the inputs are meant to carry.
- Stay within the model's length limit.
