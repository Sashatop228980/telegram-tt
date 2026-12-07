# NOVAGRAM AI setup

The AI assistant uses a server-side function. The OpenAI API key is never included in the browser bundle.

## Netlify environment variables

For the Netlify site that deploys `novagram/foundation`, open **Site configuration → Environment variables** and add:

- `OPENAI_API_KEY` — API key from your OpenAI API project.
- `NOVAGRAM_AI_ACCESS_CODE` — a separate private access code that users enter in NOVAGRAM settings. Do not reuse the OpenAI API key.
- `NOVAGRAM_AI_MODEL` — optional model override. If omitted, the function uses `gpt-6.2-astra`.

The Telegram credentials remain build-time variables:

- `TELEGRAM_API_ID`
- `TELEGRAM_API_HASH`

Never put any secret in `.env.example`, client-side code, or a committed file. After adding or changing environment variables, trigger a new deploy so the function receives them.

## Netlify deployment

1. Make sure the Netlify site is connected to the GitHub repository `Sashatop228980/telegram-tt` and deploys branch `novagram/foundation`.
2. Use the repository root as the base directory.
3. The build command is `npm ci && npm run build:production`; the publish directory is `dist`.
4. The server function is `netlify/functions/novagram-ai.mjs`, exposed as `/api/novagram-ai` through `netlify.toml`.
5. Redeploy after setting the Telegram build variables or AI function variables.

The Vercel deployment is also supported by `api/novagram-ai.mjs` and `vercel.json`.

## Using the assistant

1. Open **Settings → NOVAGRAM** (or **Settings → General → NOVAGRAM AI assistant**).
2. Enter the site access code and ask a question.
3. The conversation remains in page memory only. Use **Clear chat** to remove it.

The function accepts up to 12 messages, limits prompt size and output tokens, uses `store: false`, and applies a basic per-IP request limit per warm function instance. This in-memory limit is best-effort and is not a replacement for a persistent rate limiter on a public high-traffic deployment.

## Privacy and limitations

- The OpenAI API key is read only from the server function environment.
- The access code is held in the current browser session's `sessionStorage`.
- Text entered into the assistant is sent to the configured OpenAI project only when Ask is pressed.
- Do not expose the access code publicly if the site is intended for private use.
