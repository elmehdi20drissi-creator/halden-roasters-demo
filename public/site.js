// Shared page script: product bag illustrations, cart drawer (demo, no checkout).
{
const PRODUCTS = [
  { id: 'guji', name: 'Ethiopia Guji', origin: 'Washed · Guji zone', notes: 'Jasmine, peach, bergamot. Bright and floral, great as filter.', price: 14.5, size: '250 g', c1: '#f2c14e', c2: '#2b1a14', tag: 'Best seller' },
  { id: 'huila', name: 'Colombia Huila', origin: 'Washed · Pitalito', notes: 'Red apple, caramel, cocoa. Round and sweet, works for everything.', price: 12.9, size: '250 g', c1: '#e86a4a', c2: '#2b1a14' },
  { id: 'nyeri', name: 'Kenya Nyeri', origin: 'SL28 / SL34 · Washed', notes: 'Blackcurrant, grapefruit, cane sugar. Juicy and bold.', price: 15.9, size: '250 g', c1: '#7a3b8f', c2: '#fff' },
  { id: 'cerrado', name: 'House Espresso', origin: 'Brazil Cerrado + Colombia', notes: 'Hazelnut, milk chocolate, low acidity. Built for milk drinks.', price: 11.5, size: '250 g', c1: '#2b1a14', c2: '#f6ede6', tag: 'Espresso' },
  { id: 'decaf', name: 'Peru Decaf', origin: 'Swiss Water process', notes: 'Brown sugar, almond, soft body. All the taste, none of the buzz.', price: 13.5, size: '250 g', c1: '#3f8f6b', c2: '#fff' },
  { id: 'sub', name: 'Monthly Subscription', origin: 'Two coffees, every month', notes: 'Our roasters pick two fresh coffees. Pause, skip or cancel any time.', price: 24, size: '2 × 250 g', c1: '#c8102e', c2: '#fff', tag: 'Free shipping' }
];

const bag = (p, w = 160) => `<svg viewBox="0 0 160 220" width="${w}" role="img" aria-label="${p.name} bag">
  <path d="M28 34 L132 34 L142 206 Q142 214 134 214 L26 214 Q18 214 18 206 Z" fill="#c9a56b"/>
  <path d="M28 34 L132 34 L142 206 Q142 214 134 214 L80 214 L80 34Z" fill="#000" opacity=".08"/>
  <rect x="24" y="12" width="112" height="26" rx="3" fill="#b38f55"/>
  <path d="M24 24h112" stroke="#8c6c3b" stroke-width="2" stroke-dasharray="4 4"/>
  <rect x="34" y="72" width="92" height="104" rx="6" fill="${p.c1}"/>
  <circle cx="80" cy="106" r="20" fill="${p.c2}" opacity=".9"/>
  <ellipse cx="80" cy="106" rx="7" ry="11" fill="${p.c1}" transform="rotate(25 80 106)"/>
  <path d="M77 96c4 4 2 14 6 20" stroke="${p.c2}" stroke-width="2" fill="none" transform="rotate(25 80 106)"/>
  <text x="80" y="146" text-anchor="middle" font-family="Archivo,sans-serif" font-weight="800" font-size="12" fill="${p.c2}">${p.name.split(' ')[0].toUpperCase()}</text>
  <text x="80" y="162" text-anchor="middle" font-family="Inter,sans-serif" font-size="8.5" fill="${p.c2}" opacity=".85">HALDEN ROASTERS</text>
  <path d="M30 40 L36 200" stroke="#fff" stroke-width="3" opacity=".25"/>
</svg>`;

const eur = n => n.toLocaleString('en-IE', { style: 'currency', currency: 'EUR' });
let cart = [];
try { cart = JSON.parse(localStorage.getItem('halden-cart')) || []; } catch {}
const saveCart = () => { try { localStorage.setItem('halden-cart', JSON.stringify(cart)); } catch {} };

function drawCart() {
  const n = cart.reduce((a, c) => a + c.q, 0);
  document.querySelectorAll('[data-count]').forEach(e => (e.textContent = n));
  const items = document.querySelector('#cartItems');
  if (!items) return;
  items.innerHTML = cart.length ? cart.map(c => { const p = PRODUCTS.find(x => x.id === c.id); return `<div class="it"><span>${p.name} × ${c.q}</span><b>${eur(p.price * c.q)}</b></div>`; }).join('') : '<p class="note">Your cart is empty.</p>';
  const total = cart.reduce((a, c) => a + PRODUCTS.find(x => x.id === c.id).price * c.q, 0);
  document.querySelector('#cartTotal').textContent = eur(total);
  document.querySelector('#ship').textContent = total >= 45 || !total ? 'Free shipping in France' : `${eur(45 - total)} away from free shipping in France`;
}

const grid = document.querySelector('#products');
if (grid) {
  grid.innerHTML = PRODUCTS.map(p => `<article class="card"><div class="pic">${bag(p)}</div><div class="body">${p.tag ? `<span class="tag">${p.tag}</span>` : ''}<h3>${p.name}</h3><div style="font-size:14px;color:var(--mute)">${p.origin} · ${p.size}</div><p class="notes">${p.notes}</p><div class="row"><span class="price">${p.id === 'sub' ? 'from ' : ''}${eur(p.price)}</span><button class="add" data-add="${p.id}">Add to cart</button></div></div></article>`).join('');
  grid.addEventListener('click', e => {
    const b = e.target.closest('[data-add]'); if (!b) return;
    const c = cart.find(x => x.id === b.dataset.add); c ? c.q++ : cart.push({ id: b.dataset.add, q: 1 });
    saveCart(); drawCart(); b.textContent = 'Added ✓'; b.classList.add('ok');
    setTimeout(() => { b.textContent = 'Add to cart'; b.classList.remove('ok'); }, 1200);
  });
}
const hb = document.querySelector('#heroBags');
if (hb) hb.innerHTML = [PRODUCTS[2], PRODUCTS[0], PRODUCTS[3]].map(p => bag(p)).join('');

const drawer = document.querySelector('#drawer');
document.querySelectorAll('[data-cart]').forEach(b => b.addEventListener('click', () => { drawer.hidden = false; drawCart(); drawer.querySelector('.close').focus(); }));
drawer?.querySelector('.close').addEventListener('click', () => (drawer.hidden = true));
document.addEventListener('keydown', e => { if (e.key === 'Escape' && drawer && !drawer.hidden) drawer.hidden = true; });
document.querySelectorAll('[data-chat]').forEach(b => b.addEventListener('click', e => { e.preventDefault(); window.SupportChat?.open(b.dataset.chat || undefined); }));
drawCart();
}
