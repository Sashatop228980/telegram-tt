const WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 12;
const requestsByIp = new Map();

function json(statusCode, body) {
  return new Response(JSON.stringify(body), {
    status: statusCode,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

export default async function novagramAi(request) {
  if (request.method !== 'POST') {
    return json(405, { error: 'Method not allowed' });
  }

  const accessCode = process.env.NOVAGRAM_AI_ACCESS_CODE;
  const apiKey = process.env.OPENAI_API_KEY;
  if (!accessCode || !apiKey) {
    return json(503, { error: 'NOVAGRAM AI is not configured on the server yet.' });
  }

  if (request.headers.get('x-novagram-access-code') !== accessCode) {
    return json(401, { error: 'Incorrect AI access code.' });
  }

  const forwardedFor = request.headers.get('x-nf-client-connection-ip')
    || request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
    || 'unknown';
  const now = Date.now();
  const entry = requestsByIp.get(forwardedFor);
  if (entry && now - entry.startedAt < WINDOW_MS && entry.count >= MAX_REQUESTS_PER_WINDOW) {
    return json(429, { error: 'Too many AI requests. Try again in a minute.' });
  }
  if (!entry || now - entry.startedAt >= WINDOW_MS) {
    requestsByIp.set(forwardedFor, { startedAt: now, count: 1 });
  } else {
    entry.count += 1;
  }

  let prompt;
  try {
    const body = await request.json();
    prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
  } catch {
    return json(400, { error: 'Invalid request body.' });
  }

  if (!prompt) return json(400, { error: 'Enter a question first.' });
  if (prompt.length > 12_000) return json(413, { error: 'The prompt is too long.' });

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
        input: prompt,
        max_output_tokens: 1200,
        store: false,
      }),
    });

    const result = await response.json();
    if (!response.ok) {
      return json(response.status >= 500 ? 502 : 400, {
        error: result.error?.message || 'The AI provider could not complete the request.',
      });
    }

    const answer = (result.output || [])
      .filter((item) => item.type === 'message')
      .flatMap((item) => item.content || [])
      .filter((item) => item.type === 'output_text')
      .map((item) => item.text)
      .join('\n')
      .trim();

    if (!answer) return json(502, { error: 'The AI provider returned an empty answer.' });
    return json(200, { answer });
  } catch {
    return json(502, { error: 'Could not connect to the AI provider.' });
  }
}
