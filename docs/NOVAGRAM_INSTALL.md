# NOVAGRAM: web version and installation

## Web deployment

The repository is configured for Netlify:
- Build command: `npm ci && npm run build:production`
- Publish directory: `dist`
- Node.js: `24.15.0`
- npm: `12`

Create a **new** Netlify site from GitHub repository `Sashatop228980/telegram-tt` and select branch `novagram/foundation`. Do not attach this repository to an existing school-network site.

Set these environment variables in the new Netlify site before the first deploy:

| Variable | Required | Purpose |
| --- | --- | --- |
| `TELEGRAM_API_ID` | Yes | Telegram app API ID from my.telegram.org |
| `TELEGRAM_API_HASH` | Yes | Telegram app API hash from my.telegram.org |
| `BASE_URL` | Recommended | The exact public Netlify site URL, including trailing slash |
| `APP_NAME` | Optional | `NOVAGRAM` |
| `APP_TITLE` | Optional | `NOVAGRAM` |
| `OPENAI_API_KEY` | Optional | Enables the NOVAGRAM AI server function |
| `NOVAGRAM_AI_ACCESS_CODE` | Optional | Private access code for the AI endpoint |

Keep Telegram credentials and the OpenAI key in the hosting provider's environment settings. Never put them into HTML, source files, or client-side variables.

The Vite build intentionally stops when Telegram API credentials are missing. After saving the variables, trigger a deploy from the selected branch. The live URL will be the site's Netlify URL.

## Install on a phone

NOVAGRAM is a Progressive Web App (PWA). After the web site is deployed over HTTPS:

- **iPhone/iPad:** open the NOVAGRAM URL in Safari → Share → Add to Home Screen → Add.
- **Android:** open the URL in Chrome → browser menu → Install app (or Add to Home screen).

The installed shortcut opens NOVAGRAM in its own app window. It uses the same Telegram account and cloud chats as the web version.

## Install on a computer

- **Windows/macOS/Linux:** open the deployed URL in Chrome or Edge and use the install icon in the address bar or the browser menu → Install NOVAGRAM.
- Native desktop installers are built by the GitHub Actions workflow **Build NOVAGRAM desktop apps**. It is started manually from the repository's Actions tab.

Before running that workflow, add these repository secrets under Settings → Secrets and variables → Actions → New repository secret:
- `TELEGRAM_API_ID`
- `TELEGRAM_API_HASH`

Also add the repository variable `NOVAGRAM_BASE_URL` with the deployed HTTPS site URL. The workflow then builds Windows, macOS and Linux packages and uploads them as downloadable workflow artifacts.

## Current limitations

- The PWA is the phone installation path; this repository does not yet produce signed App Store or Google Play packages.
- Desktop native installers have a build workflow, but are not published until that workflow is run successfully.
- A public site is not live merely because the source branch is pushed. A Netlify site must be created and connected once in the Netlify account.
