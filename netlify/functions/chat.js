// Proxy del chatbot con Google Gemini (plan gratuito). La llave vive en Netlify: GEMINI_API_KEY
exports.handler = async (event) => {
  const H = { 'Content-Type': 'application/json' };
  if (event.httpMethod !== 'POST') return { statusCode: 405, headers: H, body: '{"error":"method"}' };
  const key = process.env.GEMINI_API_KEY;
  if (!key) return { statusCode: 500, headers: H, body: JSON.stringify({ error: 'Falta GEMINI_API_KEY en Netlify' }) };
  if ((event.body || '').length > 400000) return { statusCode: 413, headers: H, body: '{"error":"too large"}' };
  let b;
  try { b = JSON.parse(event.body); } catch { return { statusCode: 400, headers: H, body: '{"error":"json"}' }; }
  if (!Array.isArray(b.messages)) return { statusCode: 400, headers: H, body: '{"error":"messages"}' };
  const contents = b.messages.slice(-20).map(m => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: String(m.content || '').slice(0, 20000) }] }));
  try {
    const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + (process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite') + ':generateContent', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({ systemInstruction: { parts: [{ text: String(b.system || '').slice(0, 300000) }] }, contents, generationConfig: { maxOutputTokens: 2048 } })
    });
    const d = await r.json();
    if (!r.ok) return { statusCode: r.status, headers: H, body: JSON.stringify({ error: (d.error && d.error.message) || 'error de Gemini' }) };
    const text = (d.candidates && d.candidates[0] && d.candidates[0].content && d.candidates[0].content.parts || []).map(p => p.text || '').join('');
    return { statusCode: 200, headers: H, body: JSON.stringify({ content: [{ text }] }) };
  } catch (e) {
    return { statusCode: 502, headers: H, body: JSON.stringify({ error: 'no se pudo contactar a Gemini' }) };
  }
};
