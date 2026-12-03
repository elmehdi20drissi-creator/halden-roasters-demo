// Shared support-bot logic: knowledge base, orders, search, tools and the built-in engine.
// In a client project, KB comes from their help center (vector DB) and ORDERS from Shopify/WooCommerce.

export const KB = [
  { id: 'KB-01', t: 'Shipping times and costs', k: 'ship shipping delivery deliver cost price how long days france europe eu uk united kingdom usa us canada international free threshold same day', b: 'France: 2–3 business days, €4.90, free over €45. EU: 3–6 business days, €9.90, free over €80. UK: 4–7 business days, €12.90, customs duties may apply. USA and Canada: 6–10 business days, €19.90. Orders placed before 13:00 Paris time ship the same day, Monday to Friday.' },
  { id: 'KB-02', t: 'Tracking your parcel', k: 'track tracking link parcel where colissimo dhl update status', b: 'A tracking link is emailed as soon as your order is packed. France ships with Colissimo, other countries with DHL. Tracking can take up to 24 hours to show the first update.' },
  { id: 'KB-03', t: 'Returns and refunds', k: 'return returns refund money back send back unopened opened exchange 30 days', b: 'Unopened items can be returned within 30 days of delivery. Refunds go to the original payment method within 5 business days after we receive the parcel. Return shipping is paid by the customer unless we made a mistake. Opened coffee cannot be returned for freshness reasons unless it is defective.' },
  { id: 'KB-04', t: 'Damaged or wrong item', k: 'damaged broken wrong item missing crushed leaking defective arrived replacement', b: 'Contact us within 7 days of delivery with a photo of the item and packaging. We send a free replacement or a full refund, and you do not need to send the item back.' },
  { id: 'KB-05', t: 'Change or cancel an order', k: 'change cancel cancellation modify address edit order mistake wrong address', b: 'Orders can be changed or cancelled within 1 hour of being placed, as long as they have not been packed. After shipping, use the returns process instead.' },
  { id: 'KB-06', t: 'Subscriptions', k: 'subscription subscribe pause skip cancel monthly billing renew plan', b: 'Pause, skip, change or cancel your subscription any time from your account before the next billing date shown there. Subscriptions are billed 3 days before each shipment.' },
  { id: 'KB-07', t: 'Grind options', k: 'grind ground whole bean espresso filter french press moka grinder', b: 'Choose whole bean, espresso, filter, French press or moka grind at checkout. We recommend whole bean for the best flavour. Coffee cannot be reground once shipped.' },
  { id: 'KB-08', t: 'Roast dates and freshness', k: 'fresh freshness roast date roasted when best before store storage expire', b: 'We roast on Mondays and Thursdays and ship within 4 days of roasting. Coffee tastes best 7 to 30 days after the roast date printed on the bag. Store it airtight, away from light and heat.' },
  { id: 'KB-09', t: 'Payment methods', k: 'pay payment card visa mastercard amex paypal apple pay vat tax charged invoice', b: 'We accept Visa, Mastercard, Amex, PayPal and Apple Pay. Your card is charged when the order is placed. Prices include VAT for EU customers. An invoice is attached to the confirmation email.' },
  { id: 'KB-10', t: 'Gift cards', k: 'gift card voucher present code balance', b: 'Gift cards come in €25, €50 and €100, are delivered by email and are valid for 12 months. They cannot be exchanged for cash.' },
  { id: 'KB-11', t: 'Equipment warranty', k: 'warranty guarantee grinder brewer machine kettle repair faulty equipment', b: 'Grinders and brewers carry a 2-year warranty. Contact support with your order number and a short description or video of the fault.' },
  { id: 'KB-12', t: 'Contact and opening hours', k: 'contact human person agent phone email hours open talk speak support team', b: 'Our team answers Monday to Friday, 9:00–18:00 Paris time, and replies within 1 business day.' }
];

export const ORDERS = [
  { id: 'HR-2051', email: 'lea.martin@example.com', status: 'Shipped', items: 'Ethiopia Guji 250 g whole bean × 2', country: 'France', carrier: 'Colissimo', tracking: '6A21984455120', shipped: '2026-12-01', eta: '2026-12-04' },
  { id: 'HR-2047', email: 'tom.becker@example.com', status: 'Delivered', items: 'Burr Grinder Mk2; Colombia Huila 1 kg espresso grind', country: 'Germany', carrier: 'DHL', tracking: 'JJD0003391882', delivered: '2026-11-28' },
  { id: 'HR-2063', email: 'sara.lopez@example.com', status: 'Processing', items: 'December subscription box', country: 'Spain', note: 'Roasting on Thursday, ships within 4 days' },
  { id: 'HR-2039', email: 'james.ward@example.com', status: 'Held in customs', items: 'Kenya Nyeri 500 g filter grind', country: 'United Kingdom', carrier: 'DHL', tracking: 'JJD0003370110', shipped: '2026-11-24' },
  { id: 'HR-2070', email: 'nina.rossi@example.com', status: 'Cancelled and refunded', items: 'Gift card €50', country: 'Italy' }
];

// ---------- search (BM25-style keyword search; swap for embeddings in production) ----------
const STOP = new Set("a an the i my me is are do does did to of for in on at it can you your we our and or how what when where why with be have has this that there from will would please hi hello im any".split(' '));
const tok = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').match(/[a-z0-9]+/g)?.filter(w => !STOP.has(w)) || [];
const DOCS = KB.map(d => ({ d, w: tok(`${d.t} ${d.k} ${d.k} ${d.b}`) }));
const DF = {};
DOCS.forEach(x => new Set(x.w).forEach(w => (DF[w] = (DF[w] || 0) + 1)));
const AVG = DOCS.reduce((a, x) => a + x.w.length, 0) / DOCS.length;

export function search(q, n = 3) {
  const qs = [...new Set(tok(q))];
  return DOCS.map(x => {
    let s = 0;
    for (const w of qs) {
      const f = x.w.filter(v => v === w || (w.length > 4 && v.startsWith(w.slice(0, 5)))).length;
      if (!f) continue;
      const idf = Math.log(1 + (DOCS.length - (DF[w] || 0) + 0.5) / ((DF[w] || 0) + 0.5));
      s += idf * f * 2.2 / (f + 1.2 * (0.25 + 0.75 * x.w.length / AVG));
    }
    return { id: x.d.id, title: x.d.t, text: x.d.b, score: +s.toFixed(2) };
  }).filter(r => r.score > 0).sort((a, b) => b.score - a.score).slice(0, n);
}

// ---------- tools ----------
const pd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };
const fmt = s => pd(s).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const todayUTC = () => { const d = new Date(); return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())); };

export function lookupOrder(id, email) {
  const norm = String(id || '').toUpperCase().replace(/^HR-?/, 'HR-');
  const o = ORDERS.find(x => x.id === norm);
  if (!o) return { found: false, message: 'No order with that number.' };
  if (!email || o.email !== String(email).trim().toLowerCase())
    return { found: true, verified: false, message: 'Email does not match this order. Do not reveal any details.' };
  const r = { found: true, verified: true, ...o };
  delete r.email;
  if (o.delivered) {
    const days = Math.round((todayUTC() - pd(o.delivered)) / 864e5);
    r.days_since_delivery = days;
    r.return_window_open = days <= 30;
  }
  return r;
}

export async function createTicket(a, ctx) {
  const t = {
    id: 'T' + Math.floor(1000 + Math.random() * 9000),
    summary: String(a.summary || '').slice(0, 500),
    priority: ['low', 'normal', 'high', 'urgent'].includes(a.priority) ? a.priority : 'normal',
    reason: String(a.reason || '').slice(0, 200),
    customer_email: a.customer_email || ctx.state.email || '',
    created_at: new Date().toISOString(),
    transcript: ctx.messages.slice(-10)
  };
  ctx.tickets.push(t);
  // Real handoff: send the ticket to a helpdesk, Slack, Airtable or an n8n workflow.
  if (process.env.TICKET_WEBHOOK_URL) {
    try {
      await fetch(process.env.TICKET_WEBHOOK_URL, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(t) });
      ctx.trace.push({ kind: 'ticket', title: 'Ticket sent to helpdesk webhook', detail: t.id });
    } catch { ctx.trace.push({ kind: 'note', title: 'Helpdesk webhook failed', detail: 'Ticket kept in the chat only' }); }
  }
  return { created: true, ticket_id: t.id, message: 'A human agent will reply within 1 business day (Mon–Fri 9–18 Paris).' };
}

export const RULES = () => `You are the customer support assistant for Halden Roasters, an online specialty coffee shop (a demo store). Rules:
- Answer ONLY from search_knowledge_base results. Cite each fact with its article id in square brackets, like [KB-03]. If the articles don't cover it, say you don't know and offer a human. Never invent policies, prices or dates.
- For any order question you need the order number (format HR-1234) AND the customer's email; ask for whichever is missing. Call lookup_order; if verified is false, share nothing about the order.
- Call create_ticket when the customer asks for a person, is frustrated, reports a damaged or wrong item, a customs or delivery problem needs action, or you cannot answer. Give them the ticket id and the team's hours.
- Be warm and brief: 1–4 short sentences, plain text, no markdown, no lists. Reply in the customer's language. Today is ${todayUTC().toDateString()}.`;

export const TOOL_DEFS = [
  { name: 'search_knowledge_base', description: 'Search the help center. Returns the top articles with id, title, text and relevance score.', schema: { type: 'object', properties: { query: { type: 'string' } }, required: ['query'] } },
  { name: 'lookup_order', description: 'Look up an order. Needs order_id (HR-1234) and the email the customer gave. Returns verified:false if the email does not match.', schema: { type: 'object', properties: { order_id: { type: 'string' }, email: { type: 'string' } }, required: ['order_id', 'email'] } },
  { name: 'create_ticket', description: 'Hand the conversation to a human agent in the helpdesk.', schema: { type: 'object', properties: { summary: { type: 'string', description: 'What the customer needs, with order number if known, so the agent need not ask again' }, priority: { type: 'string', enum: ['low', 'normal', 'high', 'urgent'] }, reason: { type: 'string' }, customer_email: { type: 'string' } }, required: ['summary', 'priority', 'reason'] } }
];

export async function runTool(name, input, ctx) {
  if (name === 'search_knowledge_base') {
    const h = search(input.query || '');
    ctx.trace.push({ kind: 'search', title: `Searched help articles: "${input.query}"`, detail: h.map(r => `${r.id} ${r.title} (${r.score})`).join(' · ') || 'No match' });
    return h.length ? h : { results: [], note: 'No matching article' };
  }
  if (name === 'lookup_order') {
    if (input.email) ctx.state.email = input.email;
    const r = lookupOrder(input.order_id, input.email);
    ctx.trace.push({ kind: 'order', title: `Looked up order ${input.order_id}`, detail: r.found ? (r.verified ? `${r.status} · email verified` : 'Email did not match: details withheld') : 'Not found' });
    return r;
  }
  if (name === 'create_ticket') {
    const r = await createTicket(input, ctx);
    ctx.trace.push({ kind: 'ticket', title: `Created ticket ${r.ticket_id}`, detail: `${input.priority} · ${input.reason}` });
    return r;
  }
  return { error: 'Unknown tool' };
}

// ---------- built-in engine: guardrails + search + tools, no AI key needed ----------
const HUMAN = /\b(human|person|agent|someone real|real person|speak to|talk to|manager|call me)\b/i;
const ANGRY = /\b(ridiculous|terrible|scam|unacceptable|furious|worst|angry|disgusting|lawyer)\b/i;
const DAMAGE = /\b(broken|damaged|crushed|leak(ing|ed)?|defective|smashed|wrong item|cracked)\b/i;

export async function builtIn(q, ctx) {
  const st = ctx.state, tr = ctx.trace;
  const idm = q.match(/\bHR-?\d{4}\b/i), em = q.match(/[\w.+-]+@[\w-]+\.[\w.]+/);
  if (idm && st.id && idm[0].toUpperCase() !== st.id.toUpperCase() && !em) st.email = '';
  if (idm) st.id = idm[0];
  if (em) st.email = em[0];
  tr.push({ kind: 'note', title: 'Guardrails', detail: `Frustrated: ${ANGRY.test(q) ? 'yes' : 'no'} · Asked for a person: ${HUMAN.test(q) ? 'yes' : 'no'} · Damage: ${DAMAGE.test(q) ? 'yes' : 'no'}` });

  if (HUMAN.test(q) || ANGRY.test(q)) {
    const angry = ANGRY.test(q);
    const t = await runTool('create_ticket', { summary: `Customer asked for a human. Last message: "${q.slice(0, 140)}"`, priority: angry ? 'high' : 'normal', reason: angry ? 'Frustrated customer' : 'Requested a person' }, ctx);
    return `Of course. I've passed this to our team (ticket ${t.ticket_id}), with a summary so you won't need to repeat yourself. They answer Monday to Friday, 9:00–18:00 Paris time, within 1 business day [KB-12].`;
  }
  if (DAMAGE.test(q)) {
    await runTool('search_knowledge_base', { query: q }, ctx);
    const t = await runTool('create_ticket', { summary: `Damaged or wrong item reported${st.id ? ' on ' + st.id : ''}: "${q.slice(0, 120)}"`, priority: 'high', reason: 'Damaged item, needs replacement approval' }, ctx);
    return `I'm sorry it arrived like that. Please reply with a photo of the item and the packaging, within 7 days of delivery. We'll send a free replacement or a full refund, and you won't need to return the item [KB-04]. I've opened ticket ${t.ticket_id} so the team can approve it quickly${st.id ? '.' : '. Could you share your order number (it starts with HR-)?'}`;
  }
  if (st.id && (idm || em || /order|parcel|package|return|where|track/i.test(q))) {
    const id = st.id.toUpperCase();
    if (!st.email) { tr.push({ kind: 'note', title: 'Verification', detail: 'Order number found but no email yet: ask before sharing anything' }); return `I can check ${id} for you. For security, what email address did you use for the order?`; }
    const r = await runTool('lookup_order', { order_id: st.id, email: st.email }, ctx);
    if (!r.found) { st.id = ''; return `I couldn't find an order numbered ${id}. Could you check the number in your confirmation email?`; }
    if (!r.verified) { st.email = ''; return `That email doesn't match order ${id}, so I can't share its details. Could you check the address you ordered with?`; }
    st.id = '';
    if (/return|refund|send back/i.test(q) && r.status === 'Delivered') {
      await runTool('search_knowledge_base', { query: 'return refund' }, ctx);
      return r.return_window_open
        ? `Yes. ${r.id} was delivered on ${fmt(r.delivered)}, ${r.days_since_delivery} days ago, so it's still within the 30-day return window. Unopened items are refunded within 5 business days after we receive them. Opened coffee can only be returned if it's defective [KB-03].`
        : `${r.id} was delivered ${r.days_since_delivery} days ago, which is past the 30-day return window [KB-03]. If something is wrong with it, tell me and I'll pass it to the team.`;
    }
    if (r.status === 'Shipped') return `${r.id} (${r.items}) shipped on ${fmt(r.shipped)} with ${r.carrier}, tracking ${r.tracking}. Expected delivery: ${fmt(r.eta)}. Tracking can take up to 24 hours to update [KB-02].`;
    if (r.status === 'Delivered') return `${r.id} was delivered on ${fmt(r.delivered)} (${r.carrier}, tracking ${r.tracking}).`;
    if (r.status === 'Processing') return `${r.id} is being prepared: ${r.note.toLowerCase()} [KB-08]. You'll get a tracking link by email as soon as it's packed [KB-02].`;
    if (r.status === 'Held in customs') {
      const t = await runTool('create_ticket', { summary: `${r.id} held in UK customs since ${fmt(r.shipped)}. Customer asked for an update.`, priority: 'normal', reason: 'Customs issue: a person must contact DHL' }, ctx);
      return `${r.id} shipped on ${fmt(r.shipped)} and is currently held by UK customs. Duties may apply for UK deliveries [KB-01]. I've asked the team to follow up with DHL for you (ticket ${t.ticket_id}).`;
    }
    return `${r.id} was cancelled and fully refunded to the original payment method.`;
  }
  const h = await runTool('search_knowledge_base', { query: q }, ctx);
  const top = Array.isArray(h) ? h[0] : null;
  if (!top || top.score < 1.6) {
    tr.push({ kind: 'note', title: 'Decision', detail: 'Best match too weak: say so instead of guessing' });
    ctx.unknown = true;
    return `I don't have reliable information about that, and I'd rather not guess. Would you like me to pass your question to our team? Just say "talk to a person".`;
  }
  const second = h[1] && h[1].score > top.score * 0.8 ? ` See also: ${h[1].title} [${h[1].id}].` : '';
  return `${top.text} [${top.id}]${second}`;
}
