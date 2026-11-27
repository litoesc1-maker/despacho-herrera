// Proxy del chatbot: la llave vive en Netlify (ANTHROPIC_API_KEY), nunca en la página.
exports.handler = async (event) => {
  const H = { 'Content-Type': 'application/json' };
  if (event.httpMethod !== 'POST') return { statusCode: 405, headers: H, body: '{"error":"method"}' };
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return { statusCode: 500, headers: H, body: JSON.stringify({ error: 'Falta ANTHROPIC_API_KEY en Netlify' }) };
  if ((event.body || '').length > 400000) return { statusCode: 413, headers: H, body: '{"error":"too large"}' };
  let b;
  try { b = JSON.parse(event.body); } catch { return { statusCode: 400, headers: H, body: '{"error":"json"}' }; }
  if (!Array.isArray(b.messages)) return { statusCode: 400, headers: H, body: '{"error":"messages"}' };
  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model: 'claude-sonnet-4-6', max_tokens: 1000, system: String(b.system || '').slice(0, 300000), messages: b.messages.slice(-20) })
    });
    return { statusCode: r.status, headers: H, body: await r.text() };
  } catch (e) {
    return { statusCode: 502, headers: H, body: JSON.stringify({ error: 'no se pudo contactar a Anthropic' }) };
  }
};
