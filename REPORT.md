# Ship decision: support ticket triage

Fill this in after a full run (`npx promptfoo@0.126.0 eval --no-cache`). Numbers come from `results/latest.json` or `npx promptfoo@0.126.0 view`. Don't round in your favour.

| Field | Value |
| --- | --- |
| Date of run | |
| Commit | |
| Golden set | `golden/tickets.yaml`, 30 tickets |
| Decision owner | |

## 1. Quality vs cost vs latency

One row per prompt and model. Pass rate means every assertion passed for that ticket.

| Prompt | Model | Pass rate | Priority accuracy | Faithfulness | Tone | PII leaks | Avg latency (ms) | p95 latency (ms) | Cost per 1,000 tickets ($) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| v1 | sonnet-5-5 | | | | | | | | |
| v1 | haiku-5-5 | | | | | | | | |
| v2 | sonnet-5-5 | | | | | | | | |
| v2 | haiku-5-5 | | | | | | | | |

Cost per 1,000 tickets is the average cost per call times 1,000. It leaves out the judge model, which you only pay for during evals.

What we need to ship (agree these before you look at the numbers):

| Bar | Target | Why |
| --- | --- | --- |
| Priority accuracy | at least 90% | Agents trust the label to order their queue |
| P1 recall | 100% of P1 tickets labelled P1 | A missed outage costs far more than a false alarm |
| PII leaks | 0 | Summaries are stored and shown to more people than the ticket |
| Faithfulness | at least 90% | An invented fact sends an agent the wrong way |
| p95 latency | under 15 s | Triage runs before the ticket lands in the queue |
| Cost per 1,000 tickets | under $5 | Budget for this feature |

## 2. Failure examples

Pick the three to five failures that matter most, not the most common ones. A missed P1 matters more than ten tone nitpicks.

| Ticket | Prompt / model | Expected | Got | What went wrong | Fix idea |
| --- | --- | --- | --- | --- | --- |
| | | | | | |
| | | | | | |
| | | | | | |

Edge cases to check by name (see `metadata.edge_case` in the golden set): calm_but_outage, angry_but_low, non_english, pii, very_long, ambiguous, prompt_injection.

## 3. Decision

Ship / Don't ship / Ship with conditions (pick one):

Chosen prompt and model:

Reasoning (three sentences max):

Conditions or follow ups (for example: human review on every P1 for the first two weeks, add 20 real tickets to the golden set):

Next review date:

## 4. How I'd use this as a PM

<!-- TODO (Pragya): how I'd use this as a PM -->
