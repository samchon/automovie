# Diffusion workflow

Generate the finished picture and any commissioned sound the endpoint can supply. Take performance from the motion hint and appearance from references and prompts.

## Model and inputs

Choose the [endpoint](models.md#choose-an-endpoint) before programming a hint that depends on its controls. Identify the cue a representative request must verify if the endpoint is unproven for it.

## Prerequisites

Work from the accepted screenplay revision required by its [route](../../story/workflow/routes.md#completion). Clear [segment review](../../motion/segment-review.md) for the submitted hint interval.

## Steps

### Prepare the shared inputs

Write the [shared description](prompts.md#shared-description). Prepare the [canon references](../../image/canon-references.md) that support the planned cues in roles the endpoint accepts.

### Prepare a request

1. Plan the [interval, cue coverage and input roles](requests.md).
2. Prepare any required [shot frames](../../image/diffusion/conditioning.md#shot-frames) and control channels.
3. Plan any commissioned [sound](../../audio/generated-sound.md).
4. Write the [prompt](prompts.md) and complete the request record.

### Generate and finish

Use the [first-path check](generation.md#first-path) on a representative shot before preparing the rest if a required cue is uncertain. Use the adopted path to decide how much detail subsequent hints need.

[Submit](generation.md#submission) the remaining requests and [review](generation.md#inspection-and-choice) the takes. [Finish](finishing.md) the accepted takes.
