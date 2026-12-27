import { genres, slug } from './data.mjs';
import { SLOTS, newGame, currentItem, canBid, canPass, begin, raise, pass, take, give } from './rules.mjs';

const screen = document.getElementById('screen'), dialog = document.getElementById('next'), live = document.getElementById('live');
const DEFAULTS = ['Player One', 'Player Two'];
const ui = { view: 'names', names: ['', ''], genre: null, sub: null, error: '', draft: 0, votes: [0, 0], revealed: false };
let game = null;

const esc = s => s.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const names = () => ui.names.map((n, i) => n || DEFAULTS[i]);
const price = n => (n ? `$${n}` : 'free');

// ---------- Photos: a labeled box stands in for any photo that doesn't load ----------
const missing = new Set();
const src = item => `/games/images/${ui.sub.id}/${slug(item)}.webp`;
const initials = item => item.replace(/ \(.*\)/, '').split(/[\s-]+/).map(w => w[0]).join('');
const placeholder = (item, small) => `<div class="photo missing" role="img" aria-label="${esc(item)} (no photo yet)">${small ? esc(initials(item)) : `${esc(item)}<small>No photo yet</small>`}</div>`;
const photo = (item, small = false) => missing.has(src(item)) ? placeholder(item, small)
  : `<img class="photo" src="${src(item)}" alt="${esc(item)}" data-item="${esc(item)}" data-small="${small ? 1 : ''}">`;
document.addEventListener('error', e => {
  const img = e.target;
  if (!(img instanceof HTMLImageElement) || !img.dataset.item) return;
  missing.add(img.getAttribute('src'));
  img.outerHTML = placeholder(img.dataset.item, !!img.dataset.small);
}, true);

// ---------- Screens ----------
const button = (action, label, { value = '', off = false, cls = '', aria = '' } = {}) =>
  `<button type="button" data-action="${action}" data-value="${value}" class="${cls}"${aria ? ` aria-label="${esc(aria)}"` : ''}${off ? ' disabled' : ''}>${esc(label)}</button>`;

const views = {
  names: () => `<div class="setup"><h1>$20 Draft</h1>
    <form class="panel">
      ${[0, 1].map(i => `<label>${DEFAULTS[i]}<input name="p${i}" maxlength="16" autocomplete="off" placeholder="Name" value="${esc(ui.names[i])}"></label>`).join('')}
      ${ui.error ? `<p class="yellow" role="alert">${esc(ui.error)}</p>` : ''}
      <button>Continue</button>
    </form><a href="/games/credits.html">Photo credits</a></div>`,
  genre: () => `<div class="setup"><h1>Pick a genre</h1>
    <div class="panel">${genres.map((g, i) => button('genre', g.name, { value: i })).join('')}</div>${button('back', 'Back')}</div>`,
  sub: () => `<div class="setup"><h1>${esc(ui.genre.name)}</h1>
    <div class="panel">${ui.genre.subgenres.map((s, i) => button('sub', s.name, { value: i })).join('')}</div>${button('back', 'Back')}</div>`,
  bidding: () => `<div class="halves">${half(0)}${half(1)}</div>`,
  end: () => `<div class="halves teams">${team(0)}${team(1)}</div>
    <div class="finish">
      ${ui.revealed ? `<h2 class="yellow" role="status">${esc(result())}</h2>` : button('reveal', 'Show winner', { off: !(ui.votes[0] + ui.votes[1]) })}
      <div>${button('rematch', 'Rematch')}${button('category', 'New Category')}</div>
    </div>`,
};

function status(i) {
  const g = game, mine = g.turn === i;
  if (g.phase === 'next') return '';
  if (g.phase === 'choice') return mine ? 'Your turn' : 'Out of money';
  if (g.high === i) return `<span class="green">Highest bid</span>`;
  return mine ? 'Your turn' : '';
}

function half(i) {
  const g = game, p = g.players[i], item = currentItem(g), mine = g.phase !== 'next' && g.turn === i;
  const bidding = mine && canBid(g), text = status(i);
  const shown = bidding ? ui.draft : g.phase === 'bid' && g.high === i ? g.bid : 0;
  return `<section class="half${mine ? ' active' : ''}" data-half="${i}" tabindex="-1" aria-label="${esc(p.name)}">
    <h2>${esc(p.name)}</h2>
    <p class="money green">$${p.money} left</p>
    <div class="big">${photo(item)}<p>${esc(item)}</p></div>
    <p class="status">${text.startsWith('<span') ? text : esc(text)}</p>
    <div class="bid">
      ${button('minus', '-', { cls: 'step', off: !bidding || ui.draft <= g.bid + 1, aria: 'Lower bid by $1' })}
      <output>$${shown}</output>
      ${button('plus', '+', { cls: 'step plus', off: !bidding || ui.draft >= p.money, aria: 'Raise bid by $1' })}
    </div>
    <div class="actions${g.phase === 'choice' && mine ? ' choice' : ''}">${g.phase === 'choice' && mine
      ? button('take', 'Take it for $1') + button('give', `Pass it to ${g.players[1 - i].name}`)
      : button('bid', 'Bid', { off: !bidding }) + button('pass', 'Pass', { off: !(mine && canPass(g)) })}</div>
    <ul class="slots" aria-label="Items won">${Array.from({ length: SLOTS }, (_, n) => {
      const won = p.items[n];
      return won ? `<li title="${esc(won.item)}">${photo(won.item, true)}<span>${esc(won.item)}</span></li>` : '<li><div class="empty"></div></li>';
    }).join('')}</ul>
  </section>`;
}

function popup() {
  const g = game, item = currentItem(g), me = g.players[g.turn].name;
  const before = g.last ? `${g.players[g.last.who].name} got ${g.last.item} ${g.last.price ? `for $${g.last.price}` : 'for free'}` : '';
  const note = g.mode === 'bid' ? `${g.players[g.starter].name} starts`
    : g.mode === 'choice' ? `${me} decides`
    : `${me} gets it ${g.bid ? 'for $1' : 'for free'}`;
  return `<div class="next">${before ? `<p class="green">${esc(before)}</p>` : ''}<h2 id="next-title">Next: ${esc(item)}</h2>${photo(item)}<p>${esc(note)}</p>
    ${button('begin', g.mode === 'bid' ? 'Start bidding' : 'Continue')}</div>`;
}

const team = i => {
  const p = game.players[i], won = ui.revealed && ui.votes[i] > ui.votes[1 - i];
  return `<section class="half${won ? ' active' : ''}" aria-label="${esc(p.name)}'s team">
    <h2>${esc(p.name)}</h2><p class="money green">$${p.money} left</p>
    <ul class="team">${p.items.map(w => `<li>${photo(w.item)}${esc(w.item)}<br><span class="yellow">${price(w.price)}</span></li>`).join('')}</ul>
    ${button('vote', `Vote for ${p.name}`, { value: i })}
    <p class="votes">${ui.votes[i]} ${ui.votes[i] === 1 ? 'vote' : 'votes'}</p>
  </section>`;
};
function result() {
  const [a, b] = ui.votes;
  if (a === b) return `It's a tie, ${a} to ${b}`;
  return `${game.players[a > b ? 0 : 1].name} wins, ${Math.max(a, b)} to ${Math.min(a, b)}`;
}

// ---------- Drawing ----------
function render() {
  // Keep keyboard focus on the same control; if it is now off, move to the side whose turn it is.
  const was = screen.contains(document.activeElement) ? document.activeElement : null;
  const key = was?.dataset.action && `[data-action="${was.dataset.action}"][data-value="${was.dataset.value}"]:enabled`;
  const side = was?.closest('[data-half]')?.dataset.half;
  screen.innerHTML = views[ui.view]();
  if (key) (screen.querySelector((side ? `[data-half="${side}"] ` : '') + key) || screen.querySelector('.half.active, button, input'))?.focus({ preventScroll: true });

  if (ui.view === 'bidding' && game.phase === 'next') {
    dialog.innerHTML = popup();
    if (!dialog.open) dialog.showModal();
    dialog.querySelector('button').focus();
  }
  live.textContent = ui.view === 'bidding' && game.phase === 'bid' ? `${game.high === null ? '' : `${game.players[game.high].name} bid $${game.bid}. `}${game.players[game.turn].name}'s turn.` : '';
}

const show = view => { ui.view = view; ui.error = ''; render(); scrollTo(0, 0); };
function start() {
  const { items } = ui.sub;
  game = newGame(names(), items, { skip: game?.order.filter(item => items.includes(item)) });
  ui.votes = [0, 0]; ui.revealed = false;
  show('bidding');
}
function play(action, ...args) {
  action(game, ...args);
  ui.draft = game.bid + 1;
  if (game.phase === 'done') show('end'); else render();
}

const actions = {
  back: () => show(ui.view === 'sub' ? 'genre' : 'names'),
  genre: v => { ui.genre = genres[v]; show('sub'); },
  sub: v => { ui.sub = ui.genre.subgenres[v]; start(); },
  begin: () => dialog.close(),
  plus: () => { ui.draft++; render(); },
  minus: () => { ui.draft--; render(); },
  bid: () => play(raise, ui.draft),
  pass: () => play(pass),
  take: () => play(take),
  give: () => play(give),
  vote: v => { ui.votes[v]++; render(); },
  reveal: () => { ui.revealed = true; render(); },
  rematch: start,
  category: () => show('genre'),
};
document.addEventListener('click', e => {
  const b = e.target.closest('button[data-action]');
  if (b && !b.disabled) actions[b.dataset.action](b.dataset.value);
});
// The popup's button and the Escape key both close it, and closing it starts the item.
dialog.addEventListener('close', () => play(begin));
document.addEventListener('submit', e => {
  e.preventDefault();
  ui.names = [0, 1].map(i => e.target.elements[`p${i}`].value.trim());
  const [a, b] = names();
  if (a.toLowerCase() === b.toLowerCase()) { ui.error = 'Please use two different names.'; render(); } else show('genre');
});

render();
