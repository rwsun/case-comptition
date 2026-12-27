// The bidding rules, with no page code. Each action changes the game object it is given.
//
// phase: 'next'   the popup is up, before an item starts
//        'bid'    players[turn] must outbid players[high] or pass; the starter opens at $1 or more and can't pass
//        'choice' the other player is at $0, so players[turn] takes the item for $1 or gives it away
//        'done'   all items are gone
// mode:  what the coming item will be: 'bid', 'choice', or 'auto' (it goes to players[turn] for `bid` dollars)
export const START_MONEY = 20, SLOTS = 5, ROUNDS = 10;

// Deals 10 random items from the pool. `skip` holds the last game's items, so a rematch brings new ones.
export function newGame(names, pool, { skip = [], random = Math.random } = {}) {
  const order = pool.filter(item => !skip.includes(item));
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const g = {
    players: names.map(name => ({ name, money: START_MONEY, items: [] })),
    order: order.slice(0, ROUNDS), index: 0, first: random() < 0.5 ? 0 : 1, last: null,
  };
  prepare(g);
  return g;
}

export const currentItem = g => g.order[g.index];
export const canBid = g => g.phase === 'bid' && g.players[g.turn].money > g.bid;
export const canPass = g => g.phase === 'bid' && g.high !== null;

function prepare(g) {
  g.high = null; g.bid = 0;
  if (g.index === g.order.length) { g.phase = 'done'; g.mode = null; g.turn = null; return; }
  g.phase = 'next';
  g.starter = (g.first + g.index) % 2; // switches every item, whoever won the last one
  const [a, b] = g.players;
  const full = g.players.findIndex(p => p.items.length === SLOTS);
  if (full >= 0) {
    g.mode = 'auto'; g.turn = 1 - full; g.bid = Math.min(1, g.players[g.turn].money);
  } else if (!a.money && !b.money) {
    g.mode = 'auto'; g.turn = g.starter;
  } else if (!a.money || !b.money) {
    g.mode = 'choice'; g.turn = a.money ? 0 : 1;
  } else {
    g.mode = 'bid'; g.turn = g.starter;
  }
}

function award(g, who, price) {
  const p = g.players[who], item = currentItem(g);
  p.money -= price;
  p.items.push({ item, price });
  g.last = { item, who, price };
  g.index++;
  prepare(g);
}

function need(g, phase) { if (g.phase !== phase) throw new Error(`Not allowed during "${g.phase}"`); }

export function begin(g) {
  need(g, 'next');
  if (g.mode === 'auto') award(g, g.turn, g.bid);
  else g.phase = g.mode;
}
export function raise(g, amount) {
  need(g, 'bid');
  if (!Number.isInteger(amount) || amount <= g.bid || amount > g.players[g.turn].money) throw new Error('Bid out of range');
  g.bid = amount; g.high = g.turn; g.turn = 1 - g.turn;
}
export function pass(g) {
  need(g, 'bid');
  if (!canPass(g)) throw new Error('The starter must bid');
  award(g, g.high, g.bid);
}
export function take(g) { need(g, 'choice'); award(g, g.turn, 1); }
export function give(g) { need(g, 'choice'); award(g, 1 - g.turn, 0); }
