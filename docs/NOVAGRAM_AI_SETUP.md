# NOVAGRAM AI setup

The AI assistant is available through a server-side endpoint. The OpenAI API key is never included in the browser bundle.

## Vercel environment variables

Set these in the Vercel project settings for the environments you use:

- `TELEGRAM_API_ID` — Telegram application ID from my.telegram.org.
- `TELEGRAM_API_HASH` — Telegram application hash from my.telegram.org.
- `OPENAI_API_KEY` — API key for the OpenAI project used by the site.
- `NOVAGRAM_AI_ACCESS_CODE` — a separate access code that users enter in NOVAGRAM settings. Do not reuse the OpenAI key.
- `NOVAGRAM_AI_MODEL` — optional model override. The default is `gpt-6.2-astra`.
- `BASE_URL` — canonical deployed site URL, for example `https://novagram-client.vercel.app/`.
- `APP_NAME` and `APP_TITLE` — optional branding overrides; defaults are NOVAGRAM.

Set the variables for Preview and Production as appropriate. Never put secrets in `.env.example`, client-side code, or a committed file. After changing environment variables, trigger a new deployment.

## Deploying to Vercel

1. Link the GitHub repository `Sashatop228980/telegram-tt` to a Vercel project.
2. Select the `novagram/foundation` branch for the initial preview, then configure the production branch deliberately before releasing production.
3. Use the repository root as the project root. Vercel builds with `npm run build:production` and serves `dist`.
4. Add the environment variables above in Project Settings → Environment Variables.
5. Redeploy after setting the Telegram credentials; the Vite build requires both Telegram API values.

The Vercel endpoint is `/api/novagram-ai`, implemented in `api/novagram-ai.mjs`. The Netlify deployment remains supported separately by `netlify/functions/novagram-ai.mjs` and `netlify.toml`.

## Using the assistant

1. Open Settings → General → NOVAGRAM AI assistant.
2. Enter the site access code and ask a question.
3. The conversation remains in page memory only. Use Clear chat to remove it.

The function accepts up to 12 messages, limits prompt size and output tokens, uses `store: false`, and applies a basic per-IP request limit per warm function instance. This in-memory limit is best-effort and is not a replacement for a persistent rate limiter on a public high-traffic deployment.

## Privacy and deployment notes

- The OpenAI key is read only from the server function environment.
- The access code is held in the current browser session's sessionStorage.
- Messages typed into the assistant are sent to the configured OpenAI project when Ask is pressed.
- Do not expose the access code publicly if the site is intended for private use.
