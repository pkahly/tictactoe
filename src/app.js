import { keepUpdated } from '../offline.js';
import { isTerminal, winningLine } from './game.js';
import {
  cellMark, computerCell, isPlayerTurn, move, newSession, nextGame, outcome, parseSession,
} from './session.js';

const STORAGE_KEY = 'tictactoe-session';
const COMPUTER_DELAY_MS = 450;
const RESULTS = { win: 'You win!', loss: 'Computer wins', draw: 'Draw' };
const SVG = 'http://www.w3.org/2000/svg';

const $ = (id) => document.getElementById(id);
const board = $('board');

/** @type {import('./session.js').Session | null} */
let session = null;
let computerTimer;

// Storage can be unavailable, e.g. when site data is blocked.
const storage = {
  load() {
    try { return localStorage.getItem(STORAGE_KEY); } catch { return null; }
  },
  save(value) {
    try {
      if (value) localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
      else localStorage.removeItem(STORAGE_KEY);
    } catch { /* The game still works without persistence. */ }
  },
};

function markIcon(mark) {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('class', `mark mark-${mark}`);
  svg.setAttribute('aria-hidden', 'true');
  const use = document.createElementNS(SVG, 'use');
  use.setAttribute('href', `#mark-${mark}`);
  svg.append(use);
  return svg;
}

const cells = Array.from({ length: 9 }, (_, cell) => {
  const button = document.createElement('button');
  button.className = 'cell';
  button.addEventListener('click', () => {
    if (session && !isTerminal(session.board) && isPlayerTurn(session) && !cellMark(session, cell)) {
      update(move(session, cell));
    }
  });
  board.append(button);
  return button;
});

function render() {
  $('start').hidden = Boolean(session);
  $('game').hidden = !session;
  if (!session) return;

  const result = outcome(session);
  const playerTurn = !result && isPlayerTurn(session);
  const line = winningLine(session.board) ?? [];

  cells.forEach((button, cell) => {
    const mark = cellMark(session, cell);
    if (button.dataset.mark !== (mark ?? '')) {
      button.dataset.mark = mark ?? '';
      button.replaceChildren(...(mark ? [markIcon(mark)] : []));
    }
    button.classList.toggle('winning', line.includes(cell));
    button.setAttribute('aria-label',
      `Row ${Math.floor(cell / 3) + 1}, column ${(cell % 3) + 1}: ${mark ?? 'empty'}`);
    button.setAttribute('aria-disabled', String(!playerTurn || Boolean(mark)));
  });
  board.classList.toggle('playable', playerTurn);
  board.classList.toggle('won', line.length > 0);

  $('status').textContent = result
    ? RESULTS[result]
    : playerTurn ? `Your turn, you're ${session.mark}` : 'Computer is thinking…';
  for (const [key, count] of Object.entries(session.scores)) $(`score-${key}`).textContent = count;

  $('next').classList.toggle('idle', !result);
  $('next-first').textContent = session.playerFirst ? 'Computer goes first' : 'You go first';
}

function update(next) {
  clearTimeout(computerTimer);
  session = next;
  storage.save(session);
  render();
  if (session && !outcome(session) && !isPlayerTurn(session)) {
    computerTimer = setTimeout(
      () => update(move(session, computerCell(session, tree))), COMPUTER_DELAY_MS);
  }
}

function setUpInstall() {
  const button = $('install');
  let prompt;
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    prompt = event;
    button.hidden = false;
  });
  button.addEventListener('click', () => {
    button.hidden = true;
    prompt.prompt();
  });
  window.addEventListener('appinstalled', () => { button.hidden = true; });
}

setUpInstall();

let tree;
try {
  const response = await fetch('data/minimax.json');
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  tree = await response.json();
} catch (error) {
  $('load-error').hidden = false;
  throw error;
}

for (const button of document.querySelectorAll('[data-pick]')) {
  button.addEventListener('click', () => update(newSession(button.dataset.pick)));
}
$('next').addEventListener('click', () => {
  if (outcome(session)) update(nextGame(session));
});
$('restart').addEventListener('click', () => update(null));

update(parseSession(storage.load(), tree));
keepUpdated();
