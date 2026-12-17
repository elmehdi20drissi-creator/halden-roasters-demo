// Thin proxy between the website and n8n. No AI keys and no business data live here:
// the AI Agent, the help articles, the orders and the tickets are all in n8n + Airtable.
//
// Vercel → Settings → Environment Variables:
//   N8N_WEBHOOK_URL    (required) Production URL of the "Chat Webhook" node
//   N8N_FAQ_URL        (optional) Production URL of the "FAQ Webhook" node, for the help page
//   N8N_WEBHOOK_SECRET (optional) sent as the x-webhook-secret header so only this site can call n8n
//   ALLOWED_ORIGIN     (optional) lock the widget API to one domain when embedded elsewhere
//
// POST /api/chat  { messages:[{role,content}], sessionId }  → { reply, outcome, trace, tickets, citations }
// GET  /api/chat                                           → { articles:[{id,title,text}] }

const headers = () => {
  const h = { 'content-type': 'application/json' };
  if (process.env.N8N_WEBHOOK_SECRET) h['x-webhook-secret'] = process.env.N8N_WEBHOOK_SECRET;
  return h;
};

// Turn the agent's tool calls (returned by n8n) into the steps shown by "How it works".
function readSteps(steps, trace, tickets) {
  for (const s of steps || []) {
    const tool = String(s.tool || '');
    const obs = String(s.observation || '');
    if (tool.includes('help')) {
      const ids = [...new Set(obs.match(/KB-\d\d/g) || [])];
      trace.push({ kind: 'search', title: 'Read help articles from Airtable', detail: `${ids.length} articles` });
    } else if (tool.includes('order')) {
      trace.push({ kind: 'order', title: `Looked up order ${s.input?.order_id || ''}`.trim(), detail: /Order ID/i.test(obs) ? 'Order number and email matched' : 'No match: details withheld' });
    } else if (tool.includes('ticket')) {
      const num = (obs.match(/"Ticket"\s*:\s*(\d+)/) || [])[1];
      const t = { id: num ? 'T' + num : 'new', priority: s.input?.priority || 'normal', reason: s.input?.reason || '' };
      tickets.push(t);
      trace.push({ kind: 'ticket', title: `Created ticket ${t.id} in Airtable`, detail: `${t.priority} · ${t.reason}` });
    } else {
      trace.push({ kind: 'note', title: `Tool: ${tool}`, detail: obs.slice(0, 120) });
    }
  }
}

export default async function handler(req, res) {
  res.setHeader('cache-control', 'no-store');
  res.setHeader('access-control-allow-origin', process.env.ALLOWED_ORIGIN || '*');
  res.setHeader('access-control-allow-methods', 'GET, POST, OPTIONS');
  res.setHeader('access-control-allow-headers', 'content-type');
  if (req.method === 'OPTIONS') return res.status(204).end();

  if (req.method === 'GET') {
    const status = {
      N8N_WEBHOOK_URL: process.env.N8N_WEBHOOK_URL ? 'set (' + new URL(process.env.N8N_WEBHOOK_URL).pathname + ')' : 'MISSING: add it in Vercel, then redeploy',
      N8N_FAQ_URL: process.env.N8N_FAQ_URL ? 'set (' + new URL(process.env.N8N_FAQ_URL).pathname + ')' : 'missing (help page FAQ will not load)'
    };
    if (!process.env.N8N_FAQ_URL) return res.status(200).json({ articles: [], status });
    try {
      const r = await fetch(process.env.N8N_FAQ_URL, { headers: headers() });
      if (!r.ok) throw new Error('n8n ' + r.status);
      const d = await r.json();
      const o = Array.isArray(d) ? d[0] || {} : d;
      return res.status(200).json({ articles: o.articles || [], status });
    } catch (e) {
      console.error(e);
      return res.status(502).json({ error: 'Could not load articles from n8n: ' + String(e.message || e), status });
    }
  }

  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  if (!process.env.N8N_WEBHOOK_URL) return res.status(503).json({ error: 'N8N_WEBHOOK_URL is not set on Vercel (add it, then redeploy)' });

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  const messages = (Array.isArray(body.messages) ? body.messages : [])
    .filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string');
  const last = messages[messages.length - 1];
  if (!last || last.role !== 'user') return res.status(400).json({ error: 'Last message must be from the user' });

  const trace = [], tickets = [];
  const t0 = Date.now();
  let reply, outcome;
  try {
    const r = await fetch(process.env.N8N_WEBHOOK_URL, {
      method: 'POST',
      headers: headers(),
      // n8n keeps the conversation itself (Conversation Memory node, keyed by sessionId)
      body: JSON.stringify({ chatInput: last.content.slice(0, 1500), sessionId: String(body.sessionId || 'anon').slice(0, 64) })
    });
    if (!r.ok) throw new Error(`n8n ${r.status}: ${(await r.text()).slice(0, 160)}`);
    const d = await r.json();
    const o = Array.isArray(d) ? d[0] || {} : d;
    trace.push({ kind: 'note', title: 'Sent to the n8n workflow', detail: 'AI Agent with Airtable tools' });
    readSteps(o.steps, trace, tickets);
    reply = o.output || 'Sorry, I could not answer that. Could you rephrase?';
    outcome = tickets.length ? 'escalated' : 'answered';
  } catch (e) {
    console.error(e);
    reply = "Sorry, the assistant is unavailable right now. Please try again in a minute, or email hello@halden-roasters.example and we'll reply within 1 business day.";
    outcome = 'error';
    trace.push({ kind: 'note', title: 'n8n did not answer', detail: String(e.message || e).slice(0, 160) });
  }

  const cited = [...new Set((reply.match(/\[KB-\d\d\]/g) || []).map(s => s.slice(1, -1)))];
  trace.push({ kind: 'answer', title: 'Reply sent', detail: `${outcome}${cited.length ? ' · cites ' + cited.join(', ') : ''} · ${Date.now() - t0} ms` });
  res.status(200).json({ reply, engine: 'n8n', outcome, trace, tickets, citations: cited.map(id => ({ id, title: id })) });
}
