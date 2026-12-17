/*! Syncoria support chat widget — drop-in for any website.
 * <script src="https://YOUR-SITE/widget/chat-widget.js"
 *         data-api="/api/chat" data-brand="Halden Roasters" data-color="#c8102e" defer></script>
 * Public API: window.SupportChat.open(optionalMessage), .close()
 */
(() => {
  if (window.SupportChat) return;
  const S = document.currentScript || {};
  const cfg = {
    api: S.dataset?.api || '/api/chat',
    brand: S.dataset?.brand || 'Support',
    color: S.dataset?.color || '#c8102e',
    greeting: S.dataset?.greeting || "Hi! I can help with orders, shipping, returns and subscriptions. If I can't, I'll pass you to the team.",
    chips: (S.dataset?.chips || 'Where is my order?|Shipping to Canada?|Can I return opened coffee?|My grinder arrived broken|Talk to a person').split('|')
  };
  const KEY = 'supportchat:' + location.host;
  const load = () => { try { return JSON.parse(sessionStorage.getItem(KEY)) || null; } catch { return null; } };
  const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify(st)); } catch {} };
  const st = load() || { open: false, msgs: [], state: {}, sid: Math.random().toString(36).slice(2), debug: false, seen: false };
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const host = document.createElement('div');
  host.id = 'support-chat-root';
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `<style>
  :host{all:initial}
  *{box-sizing:border-box;font-family:Inter,system-ui,-apple-system,Segoe UI,sans-serif}
  .fab{position:fixed;right:20px;bottom:20px;width:60px;height:60px;border-radius:50%;border:0;background:${cfg.color};color:#fff;cursor:pointer;box-shadow:0 8px 24px rgba(0,0,0,.22);display:grid;place-items:center;z-index:2147483000;transition:transform .15s}
  .fab:hover{transform:scale(1.06)}.fab:focus-visible{outline:3px solid #1d1310;outline-offset:3px}
  .fab svg{width:28px;height:28px}
  .dot{position:absolute;top:4px;right:4px;width:14px;height:14px;border-radius:50%;background:#18a058;border:2px solid #fff}
  .teaser{position:fixed;right:90px;bottom:30px;background:#fff;color:#1d1310;padding:10px 14px;border-radius:14px 14px 4px 14px;box-shadow:0 6px 20px rgba(0,0,0,.15);font-size:14px;max-width:240px;z-index:2147483000;cursor:pointer}
  .panel{position:fixed;right:20px;bottom:92px;width:390px;height:min(620px,calc(100vh - 120px));background:#fff;color:#1d1310;border-radius:18px;box-shadow:0 18px 60px rgba(0,0,0,.25);display:flex;flex-direction:column;overflow:hidden;z-index:2147483001}
    .panel[hidden],.fab.hide{display:none}
  @media(max-width:520px){.panel{inset:0;width:auto;height:100%;border-radius:0}}
  .hd{background:${cfg.color};color:#fff;padding:14px 16px;display:flex;align-items:center;gap:10px}
  .hd b{font-size:16px;display:block}.hd small{font-size:12px;opacity:.9}
  .hd .sp{flex:1}
  .ib{white-space:nowrap;background:rgba(255,255,255,.16);border:0;color:#fff;border-radius:10px;height:34px;min-width:34px;padding:0 10px;cursor:pointer;font-size:12px;font-weight:600}
  .ib[aria-pressed=true]{background:#fff;color:${cfg.color}}
  .av{width:34px;height:34px;border-radius:50%;background:#fff;display:grid;place-items:center;flex:none}
  .list{flex:1;overflow-y:auto;padding:16px;display:flex;flex-direction:column;gap:10px;background:#faf6f4}
  .m{max-width:85%;padding:9px 13px;border-radius:16px;font-size:14.5px;line-height:1.5;white-space:pre-wrap;overflow-wrap:anywhere}
  .u{align-self:flex-end;background:#2b1a14;color:#f6ede6;border-bottom-right-radius:4px}
  .b{align-self:flex-start;background:#fff;border:1px solid #eadfda;border-bottom-left-radius:4px}
  .c{display:inline-block;font-size:11px;font-weight:700;padding:0 6px;border-radius:6px;background:#fde8eb;color:${cfg.color};cursor:help}
  .tk{align-self:flex-start;max-width:85%;font-size:13px;background:#fff7e6;border:1px solid #f3d9a4;color:#6b4300;border-radius:12px;padding:8px 12px}
  .tr{align-self:flex-start;max-width:92%;font-size:12px;color:#5d4f49;background:#f1e9e5;border-radius:10px;padding:8px 10px;display:flex;flex-direction:column;gap:4px}
  .tr div{border-left:3px solid #b9a79f;padding-left:8px}.tr .search{border-color:#e8b04a}.tr .order{border-color:#3d8bfd}.tr .ticket{border-color:${cfg.color}}.tr .answer{border-color:#18a058}
  .tr b{font-weight:600;color:#2b1a14}
  .ty{align-self:flex-start;display:flex;gap:4px;padding:12px 14px;background:#fff;border:1px solid #eadfda;border-radius:16px}
  .ty i{width:7px;height:7px;border-radius:50%;background:#b9a79f;animation:b 1s infinite}.ty i:nth-child(2){animation-delay:.15s}.ty i:nth-child(3){animation-delay:.3s}
  @keyframes b{50%{transform:translateY(-4px);opacity:.5}}
  @media(prefers-reduced-motion:reduce){.ty i{animation:none}}
  .chips{display:flex;gap:6px;overflow-x:auto;padding:8px 12px;border-top:1px solid #eadfda;background:#fff}
  .chips button{flex:none;border:1px solid #eadfda;background:#fff;border-radius:99px;padding:7px 11px;font-size:13px;cursor:pointer;color:#1d1310}
  .chips button:hover{border-color:${cfg.color};color:${cfg.color}}
  form{display:flex;gap:8px;padding:10px 12px;border-top:1px solid #eadfda;background:#fff}
  input{flex:1;font-size:16px;padding:10px 12px;border:1px solid #d9ccc6;border-radius:12px;outline:none;color:#1d1310;background:#fff}
  input:focus{border-color:${cfg.color}}
  .send{border:0;background:${cfg.color};color:#fff;border-radius:12px;width:44px;cursor:pointer;display:grid;place-items:center}
  .send:disabled{opacity:.5}
  .ft{font-size:11px;color:#8a7b75;text-align:center;padding:0 0 8px;background:#fff}
  </style>
  <div class="panel" hidden role="dialog" aria-label="${esc(cfg.brand)} support chat">
    <div class="hd"><div class="av"><svg width="20" height="20" viewBox="0 0 40 40"><ellipse cx="20" cy="20" rx="9" ry="14" fill="${cfg.color}" transform="rotate(25 20 20)"/><path d="M15 9c6 5 4 16 10 22" stroke="#fff" stroke-width="2.5" fill="none" transform="rotate(25 20 20)"/></svg></div>
      <div><b>${esc(cfg.brand)}</b><small>Replies instantly</small></div><span class="sp"></span>
      <button class="ib dbg" title="Show what the bot searched and decided" aria-pressed="false">How it works</button>
      <button class="ib x" aria-label="Close chat">✕</button></div>
    <div class="list" aria-live="polite"></div>
    <div class="chips"></div>
    <form><input placeholder="Ask about an order, shipping, returns…" aria-label="Message" maxlength="1000"><button class="send" aria-label="Send"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.4"><path d="M4 12h15M13 6l6 6-6 6"/></svg></button></form>
    <div class="ft">AI answers from our help center · may hand you to a person</div>
  </div>
  <button class="fab" aria-label="Open support chat"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2"><path d="M4 5h16v11H9l-5 4z" stroke-linejoin="round"/></svg>${st.seen ? '' : '<span class="dot"></span>'}</button>`;
  document.body.appendChild(host);

  const $ = s => root.querySelector(s);
  const panel = $('.panel'), list = $('.list'), input = $('input'), fab = $('.fab'), dbg = $('.dbg'), sendBtn = $('.send');
  $('.chips').innerHTML = cfg.chips.map(c => `<button type="button">${esc(c)}</button>`).join('');
  let busy = false;

  const fmtBot = t => esc(t).replace(/\[(KB-\d\d)\]/g, (m, id) => `<span class="c" data-id="${id}">${id}</span>`);
  function render() {
    list.innerHTML = '';
    add('b', cfg.greeting, true);
    for (const m of st.msgs) {
      if (m.role === 'user') add('u', m.content, true);
      else if (m.role === 'assistant') add('b', m.content, true, m);
    }
    dbg.setAttribute('aria-pressed', String(st.debug));
  }
  function add(cls, text, quiet, meta) {
    if (cls === 'b' && meta?.trace && st.debug) {
      const tr = document.createElement('div'); tr.className = 'tr';
      tr.innerHTML = meta.trace.map(s => `<div class="${esc(s.kind)}"><b>${esc(s.title)}</b>${s.detail ? '<br>' + esc(s.detail) : ''}</div>`).join('') + `<div><b>Engine:</b> ${esc(meta.engine)}</div>`;
      list.appendChild(tr);
    }
    const d = document.createElement('div'); d.className = 'm ' + cls;
    if (cls === 'b') d.innerHTML = fmtBot(text); else d.textContent = text;
    if (meta?.citations) for (const c of d.querySelectorAll('.c')) { const k = meta.citations.find(x => x.id === c.dataset.id); if (k) c.title = k.title; }
    list.appendChild(d);
    if (meta?.tickets?.length) for (const t of meta.tickets) { const k = document.createElement('div'); k.className = 'tk'; k.textContent = `Ticket ${t.id} opened (${t.priority} priority). A team member will follow up by email.`; list.appendChild(k); }
    list.scrollTop = list.scrollHeight;
    if (!quiet) save();
  }
  function open(text) {
    panel.hidden = false; fab.classList.add('hide'); st.open = true; st.seen = true;
    fab.querySelector('.dot')?.remove(); root.querySelector('.teaser')?.remove();
    render(); save(); setTimeout(() => input.focus(), 50);
    if (text) send(text);
  }
  function close() { panel.hidden = true; fab.classList.remove('hide'); st.open = false; save(); fab.focus(); }

  async function send(text) {
    text = String(text || '').trim();
    if (!text || busy) return;
    busy = true; sendBtn.disabled = true;
    st.msgs.push({ role: 'user', content: text }); add('u', text);
    const ty = document.createElement('div'); ty.className = 'ty'; ty.innerHTML = '<i></i><i></i><i></i>'; list.appendChild(ty); list.scrollTop = list.scrollHeight;
    try {
      const r = await fetch(cfg.api, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ messages: st.msgs.map(({ role, content }) => ({ role, content })), state: st.state, sessionId: st.sid }) });
      if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error((j.error || 'Server error') + ' (HTTP ' + r.status + ')'); }
      const d = await r.json();
      st.state = d.state || {};
      const m = { role: 'assistant', content: d.reply, trace: d.trace, engine: d.engine, tickets: d.tickets, citations: d.citations };
      st.msgs.push(m); ty.remove(); add('b', d.reply, false, m);
    } catch (e) {
      ty.remove(); add('b', "Sorry, I can't connect right now. Please try again in a moment." + (st.debug ? '\n\nDetails: ' + e.message : ''), true);
      st.msgs.pop();
    }
    busy = false; sendBtn.disabled = false; input.focus();
  }

  fab.addEventListener('click', () => open());
  $('.x').addEventListener('click', close);
  dbg.addEventListener('click', () => { st.debug = !st.debug; save(); render(); });
  $('form').addEventListener('submit', e => { e.preventDefault(); const v = input.value; input.value = ''; send(v); });
  $('.chips').addEventListener('click', e => { const b = e.target.closest('button'); if (b) send(b.textContent); });
  root.addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden) close(); });

  if (st.open) open();
  else if (!st.seen) setTimeout(() => {
    if (!panel.hidden || st.seen) return;
    const t = document.createElement('div'); t.className = 'teaser'; t.textContent = 'Questions about an order or delivery? Ask me here.';
    t.addEventListener('click', () => open()); root.appendChild(t);
  }, 4000);

  window.SupportChat = { open, close, reset() { st.msgs = []; st.state = {}; save(); render(); } };
})();
