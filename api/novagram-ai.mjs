const WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 12;
const requestsByIp = new Map();

function sendJson(res, statusCode, body) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

export default async function novagramAi(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return sendJson(res, 405, { error: 'Method not allowed' });
  }

  const accessCode = process.env.NOVAGRAM_AI_ACCESS_CODE;
  const apiKey = process.env.OPENAI_API_KEY;
  if (!accessCode || !apiKey) {
    return sendJson(res, 503, { error: 'NOVAGRAM AI is not configured on the server yet.' });
  }

  if (req.headers['x-novagram-access-code'] !== accessCode) {
    return sendJson(res, 401, { error: 'Incorrect AI access code.' });
  }

  const forwardedFor = req.headers['x-forwarded-for'];
  const clientIp = (Array.isArray(forwardedFor) ? forwardedFor[0] : forwardedFor)?.split(',')[0]?.trim()
    || req.headers['x-real-ip']
    || 'unknown';
  const now = Date.now();
  const entry = requestsByIp.get(clientIp);
  if (entry && now - entry.startedAt < WINDOW_MS && entry.count >= MAX_REQUESTS_PER_WINDOW) {
    return sendJson(res, 429, { error: 'Too many AI requests. Try again in a minute.' });
  }
  if (!entry || now - entry.startedAt >= WINDOW_MS) {
    requestsByIp.set(clientIp, { startedAt: now, count: 1 });
  } else {
    entry.count += 1;
  }

  const body = req.body;
  const messages = Array.isArray(body?.messages)
    ? body.messages.filter((item) => (
      item && (item.role === 'user' || item.role === 'assistant')
      && typeof item.content === 'string' && item.content.trim()
    )).slice(-12).map((item) => ({ role: item.role, content: item.content.trim() }))
    : [];

  if (!messages.length || messages[messages.length - 1].role !== 'user') {
    return sendJson(res, 400, { error: 'Enter a question first.' });
  }
  if (messages.some((item) => item.content.length > 12_000)
    || messages.reduce((total, item) => total + item.content.length, 0) > 24_000) {
    return sendJson(res, 413, { error: 'The conversation is too long. Clear it and try again.' });
  }

  try {
    const response = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: process.env.NOVAGRAM_AI_MODEL || 'gpt-6.2-astra',
        instructions: 'You are NOVAGRAM AI, an assistant built into a Telegram client. Reply in the language used by the user. Help with questions, explanations, translation, rewriting and summaries. Be accurate and concise.',
        input: messages,
        max_output_tokens: 1200,
        store: false,
      }),
    });

    const result = await response.json();
    if (!response.ok) {
      return sendJson(res, response.status >= 500 ? 502 : 400, {
        error: result.error?.message || 'The AI provider could not complete the request.',
      });
    }

    const answer = (result.output || [])
      .filter((item) => item.type === 'message')
      .flatMap((item) => item.content || [])
      .filter((item) => item.type === 'output_text')
      .map((item) => item.text)
      .join('\\n')
      .trim();

    if (!answer) return sendJson(res, 502, { error: 'The AI provider returned an empty answer.' });
    return sendJson(res, 200, { answer });
  } catch {
    return sendJson(res, 502, { error: 'Could not connect to the AI provider.' });
  }
}
