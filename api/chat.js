// POST /api/chat  { messages:[{role:'user'|'assistant', content}], state:{} }
// Picks the engine from environment variables (set them in Vercel → Settings → Environment Variables):
//   N8N_WEBHOOK_URL   → forward the conversation to an n8n workflow (AI Agent node)
//   OPENAI_API_KEY    → OpenAI with tool calling (OPENAI_MODEL, default gpt-4o-mini)
//   ANTHROPIC_API_KEY → Claude with tool calling (ANTHROPIC_MODEL, default claude-haiku-5-5)
//   none              → built-in search + rules engine (works with no key, for demos)
//   CHAT_ENGINE       → force one: n8n | openai | anthropic | builtin
//   TICKET_WEBHOOK_URL→ optional: every handoff ticket is POSTed here (helpdesk, Slack, Airtable, n8n)
import { KB, RULES, TOOL_DEFS, runTool, builtIn } from '../lib/bot.js';

function pickEngine() {
  const f = (process.env.CHAT_ENGINE || '').toLowerCase();
  if (f) return f;
  if (process.env.N8N_WEBHOOK_URL) return 'n8n';
  if (process.env.OPENAI_API_KEY) return 'openai';
  if (process.env.ANTHROPIC_API_KEY) return 'anthropic';
  return 'builtin';
}

async function openai(ctx) {
  const msgs = [{ role: 'system', content: RULES() }, ...ctx.messages];
  const tools = TOOL_DEFS.map(t => ({ type: 'function', function: { name: t.name, description: t.description, parameters: t.schema } }));
  for (let i = 0; i < 6; i++) {
    const r = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
      body: JSON.stringify({ model: process.env.OPENAI_MODEL || 'gpt-4o-mini', messages: msgs, tools, temperature: 0.2 })
    });
    if (!r.ok) throw new Error(`OpenAI ${r.status}: ${(await r.text()).slice(0, 200)}`);
    const m = (await r.json()).choices[0].message;
    if (!m.tool_calls?.length) return m.content || '';
    msgs.push(m);
    for (const c of m.tool_calls) {
      let args = {};
      try { args = JSON.parse(c.function.arguments || '{}'); } catch {}
      const out = await runTool(c.function.name, args, ctx);
      msgs.push({ role: 'tool', tool_call_id: c.id, content: JSON.stringify(out) });
    }
  }
  return 'Sorry, I could not finish that. Could you rephrase?';
}

async function anthropic(ctx) {
  const msgs = ctx.messages.map(m => ({ role: m.role, content: m.content }));
  const tools = TOOL_DEFS.map(t => ({ name: t.name, description: t.description, input_schema: t.schema }));
  for (let i = 0; i < 6; i++) {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model: process.env.ANTHROPIC_MODEL || 'claude-haiku-5-5', max_tokens: 700, system: RULES(), messages: msgs, tools })
    });
    if (!r.ok) throw new Error(`Anthropic ${r.status}: ${(await r.text()).slice(0, 200)}`);
    const d = await r.json();
    const uses = d.content.filter(b => b.type === 'tool_use');
    if (d.stop_reason !== 'tool_use' || !uses.length) return d.content.filter(b => b.type === 'text').map(b => b.text).join('\n');
    msgs.push({ role: 'assistant', content: d.content });
    const results = [];
    for (const u of uses) results.push({ type: 'tool_result', tool_use_id: u.id, content: JSON.stringify(await runTool(u.name, u.input || {}, ctx)) });
    msgs.push({ role: 'user', content: results });
  }
  return 'Sorry, I could not finish that. Could you rephrase?';
}

async function n8n(ctx) {
  const last = ctx.messages[ctx.messages.length - 1].content;
  const r = await fetch(process.env.N8N_WEBHOOK_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ chatInput: last, message: last, sessionId: ctx.sessionId, history: ctx.messages })
  });
  if (!r.ok) throw new Error(`n8n ${r.status}`);
  const d = await r.json().catch(() => ({}));
  const o = Array.isArray(d) ? d[0] : d;
  ctx.trace.push({ kind: 'note', title: 'Handled by n8n workflow', detail: 'AI Agent node with the same tools' });
  if (o.ticket) ctx.tickets.push(o.ticket);
  return o.output || o.reply || o.text || 'Sorry, no answer came back.';
}

export default async function handler(req, res) {
  res.setHeader('cache-control', 'no-store');
  // CORS so the widget can be embedded on other domains (set ALLOWED_ORIGIN to lock it to one site)
  res.setHeader('access-control-allow-origin', process.env.ALLOWED_ORIGIN || '*');
  res.setHeader('access-control-allow-methods', 'GET, POST, OPTIONS');
  res.setHeader('access-control-allow-headers', 'content-type');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method === 'GET') return res.status(200).json({ engine: pickEngine(), kb: KB.map(({ id, t, b }) => ({ id, title: t, text: b })) });
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  const messages = (Array.isArray(body.messages) ? body.messages : [])
    .filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .slice(-14).map(m => ({ role: m.role, content: m.content.slice(0, 1500) }));
  if (!messages.length || messages[messages.length - 1].role !== 'user') return res.status(400).json({ error: 'Last message must be from the user' });

  const ctx = { messages, state: { ...(body.state || {}) }, trace: [], tickets: [], sessionId: String(body.sessionId || '').slice(0, 64) };
  let engine = pickEngine(), reply;
  const t0 = Date.now();
  try {
    if (engine === 'n8n') reply = await n8n(ctx);
    else if (engine === 'openai') reply = await openai(ctx);
    else if (engine === 'anthropic') reply = await anthropic(ctx);
    else { engine = 'builtin'; reply = await builtIn(messages[messages.length - 1].content, ctx); }
  } catch (e) {
    console.error(e);
    ctx.trace.push({ kind: 'note', title: `${engine} failed, used the built-in engine`, detail: String(e.message || e).slice(0, 160) });
    engine = 'builtin';
    reply = await builtIn(messages[messages.length - 1].content, ctx);
  }
  const cited = [...new Set((reply.match(/\[KB-\d\d\]/g) || []).map(s => s.slice(1, -1)))];
  const outcome = ctx.tickets.length ? 'escalated' : ctx.unknown ? 'unknown' : 'answered';
  ctx.trace.push({ kind: 'answer', title: 'Reply sent', detail: `${outcome}${cited.length ? ' · cites ' + cited.join(', ') : ''} · ${Date.now() - t0} ms` });
  res.status(200).json({
    reply, engine, outcome, state: ctx.state, trace: ctx.trace,
    tickets: ctx.tickets.map(({ transcript, ...t }) => t),
    citations: cited.map(id => { const k = KB.find(x => x.id === id); return k ? { id, title: k.t } : { id, title: id }; })
  });
}
