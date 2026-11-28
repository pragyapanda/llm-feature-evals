# llm-feature-evals

A starter template for testing an LLM feature against a golden set before you ship it, built on [promptfoo](https://github.com/promptfoo/promptfoo).

## Start here

Picture a support team that uses AI to read each customer ticket, write a short summary and set a priority from P1 (drop everything) to P4 (it can wait). One day someone rewords the prompt (the written instructions the AI follows), or switches to a cheaper model (the AI system doing the work). Did it get worse? Are outages now marked low priority? You don't want customers to be the ones who tell you.

An eval is a test exam for the AI with an answer key. Here the exam is 30 sample tickets, and each one comes with the correct priority and the facts the summary must keep. Every run checks quality, cost and speed. If scores drop below an agreed bar, the change is blocked automatically, the same way a failing test stops broken code from shipping.

This repo is that exam, ready to copy. It compares two versions of the instructions on two models and shows the scores side by side.

One question from the exam:

| Ticket | Answer key | A weak prompt might say | Result |
| --- | --- | --- | --- |
| A polite "no rush" note saying none of their 40 staff can log in | P1, and the summary mentions 40 staff | P3, because the tone is calm | Fail |

Who it's for: product managers and engineers shipping an AI feature who want proof it still works after every change.

## Why PMs need evals

"It looked good when I tried it" isn't a launch bar. An LLM feature can pass a demo and still mislabel a calm outage report as low priority or paste a customer's card number into a summary. An eval turns your acceptance criteria into tests you can rerun on every prompt change, so you compare versions and models on numbers instead of vibes, and you see the cost and latency of each option next to its quality.

## How it works: the example feature

Quillfern (an invented scheduling and invoicing app) wants to summarise each support ticket and give it a priority from P1 to P4. This repo compares two prompts across two models:

| | Sonnet 5.5 | Haiku 5.5 |
| --- | --- | --- |
| v1: plain instructions | ✓ | ✓ |
| v2: adds a priority rubric plus rules on tone, PII, language and injected instructions | ✓ | ✓ |

That's 4 combinations times 30 tickets, so 120 model calls per run plus the judge calls.

## Quick start

You need Node 22.22 or later and an Anthropic API key.

```bash
git clone https://github.com/pragyapanda/llm-feature-evals.git
cd llm-feature-evals
export ANTHROPIC_API_KEY=your_key_here    # or put it in a .env file, which is gitignored

npx promptfoo@0.126.0 eval --no-cache     # run everything
npx promptfoo@0.126.0 view                # browse results side by side
node scripts/check-pass-rate.mjs          # the same pass rate gate CI uses
```

Try a cheap smoke test first: `npx promptfoo@0.126.0 eval --no-cache --filter-first-n 2` runs only the first two tickets.

## What each file does

| File | Purpose |
| --- | --- |
| `golden/tickets.yaml` | 30 invented tickets. Each has the expected priority, facts the summary must keep, and PII it must never repeat. Covers angry but low priority, calm but outage, Spanish, German, French and Portuguese tickets, PII, a very long ticket, vague tickets and a prompt injection. |
| `prompts/v1.txt` | Baseline prompt: summarise and pick P1 to P4, reply in JSON. |
| `prompts/v2.txt` | Same task plus a written priority rubric and six rules. The difference you're testing. |
| `prompts/output-schema.json` | JSON schema for the reply (`summary`, `priority`, `reason`). Sent as structured output so every reply parses. |
| `promptfooconfig.yaml` | Wires it together: prompts, models, tests and six checks on every ticket (see below). |
| `eval-threshold.json` | The minimum overall pass rate CI accepts. |
| `scripts/check-pass-rate.mjs` | Reads `results/latest.json`, prints a table per prompt and model, fails if the pass rate is under the threshold. |
| `.github/workflows/eval.yml` | Runs the eval on pull requests that touch prompts, tests or config, and writes the table to the job summary. |
| `REPORT.md` | Template for the ship decision: quality vs cost vs latency, worst failures, the call. |

The six checks on every ticket:

1. Priority matches the golden label exactly (JavaScript on the JSON output).
2. None of the ticket's PII strings appear in the output (JavaScript string match).
3. Faithfulness: the summary keeps the must include facts and invents nothing (LLM judge).
4. Tone: neutral and professional whatever the customer's tone (LLM judge).
5. Latency under 15 seconds per call.
6. Cost under $0.01 per call.

The judge is Sonnet 5.5, pinned in the config so grades don't shift when promptfoo changes its default. LLM judges make mistakes too. Read a sample of their reasons before you trust a faithfulness score.

## How the pass rate threshold is set

CI fails when the overall pass rate across all four combinations drops below `min_pass_rate` in `eval-threshold.json`.

The committed value of 0.8 is a placeholder, not a measured number. To set a real one:

1. Run the full eval on `main` three times with `--no-cache`.
2. Take the lowest of the three pass rates. Model output varies between runs, so a single run overstates what you can count on.
3. Subtract a margin for that noise (we suggest 3 to 5 points), and commit the result.
4. When a pull request genuinely improves quality, raise the number in the same pull request so the gain can't quietly slip away later. Lowering it should need a written reason in the pull request.

It's one number on purpose. If you need per metric gates (for example "zero PII leaks, always"), add them to `scripts/check-pass-rate.mjs`, it's short.

## CI setup

Add `ANTHROPIC_API_KEY` as a repository secret (Settings, Secrets and variables, Actions). Pull requests from forks don't get secrets, so on those the job skips with a notice instead of failing. A full run costs a few dollars at most at current prices; the cost column in the job summary covers the feature calls, and the judge calls come on top.

## Adapting it to your own feature

1. Replace `golden/tickets.yaml` with 30 to 50 real examples of your feature's input, with personal data removed. Label them with someone who'd own the outcome, not just whoever's free. Include the cases you're scared of.
2. Rewrite `prompts/v1.txt` as your current prompt and `prompts/v2.txt` as the change you want to test. Keep the variable name (`{{ticket}}`) in sync with the vars in your golden file.
3. Change `prompts/output-schema.json` to the fields your feature returns.
4. Swap the assertions in `promptfooconfig.yaml`. Use exact checks (JavaScript, regex) wherever there's a right answer and LLM judges only where there isn't.
5. Set latency and cost thresholds from your product requirements, then set the pass rate threshold as described above.
6. Fill in `REPORT.md` before you decide.

## Built with Claude Code

This repo was drafted with [Claude Code](https://claude.com/claude-code).

## License

MIT, see [LICENSE](LICENSE). promptfoo is also MIT licensed. Every company, person and ticket in the golden set is invented.
