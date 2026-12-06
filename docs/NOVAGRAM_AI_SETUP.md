# NOVAGRAM AI setup

The AI assistant is implemented as a Netlify Function so the OpenAI API key is never included in the browser bundle.

## Netlify environment variables

Set these in the Netlify site environment-variable settings:

- `OPENAI_API_KEY` — API key for the OpenAI project used by the site.
- `NOVAGRAM_AI_ACCESS_CODE` — a separate access code that users enter in NOVAGRAM settings. Do not reuse the OpenAI key.
- `NOVAGRAM_AI_MODEL` — optional model override. The default is `gpt-6.2-astra`.

After changing environment variables, trigger a new deploy so the function receives them.

## Using the assistant

1. Deploy this repository to Netlify with the repository root as the site base.
2. Open Settings → General → NOVAGRAM AI assistant.
3. Enter the site access code and ask a question.
4. The conversation remains in page memory only. Use Clear chat to remove it.

The function accepts up to 12 conversation turns, limits prompt size and output tokens, uses `store: false`, and applies a basic per-IP request limit per warm function instance. This in-memory limit is best-effort and is not a replacement for a persistent rate limiter on a public high-traffic deployment.

## Privacy and deployment notes

- The OpenAI key is read only from the Netlify function environment.
- The access code is held in the current browser session's sessionStorage.
- Messages typed into the assistant are sent to the configured OpenAI project when Ask is pressed.
- Do not expose the access code publicly if the site is intended for private use.
- If the project is deployed somewhere other than Netlify, the `/api/novagram-ai` endpoint must be implemented on that host using the same request/response contract.
