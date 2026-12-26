import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { EMPTY_BOARD, emptyCells } from '../src/game.js';
import {
  cellMark, computerCell, isPlayerTurn, move, newSession, nextGame, outcome, parseSession,
} from '../src/session.js';

const tree = JSON.parse(readFileSync(new URL('../data/minimax.json', import.meta.url), 'utf8'));
const playCells = (session, cells) => cells.reduce(move, session);

test('a new session starts with the player going first', () => {
  const session = newSession('O');
  assert.equal(session.mark, 'O');
  assert.equal(session.board, EMPTY_BOARD);
  assert.equal(isPlayerTurn(session), true);
  assert.deepEqual(session.scores, { win: 0, loss: 0, draw: 0 });
});

test('who goes first alternates while the chosen mark is kept', () => {
  for (const mark of 'XO') {
    let session = newSession(mark);
    for (const playerFirst of [true, false, true, false]) {
      assert.equal(isPlayerTurn(session), playerFirst);
      assert.equal(session.mark, mark);
      session = nextGame(session);
    }
  }
});

test('cells show the chosen mark for the player regardless of who went first', () => {
  for (const [mark, other] of ['XO', 'OX']) {
    const first = playCells(newSession(mark), [0, 1]);
    assert.deepEqual([0, 1, 2].map((c) => cellMark(first, c)), [mark, other, null]);
    const second = playCells(nextGame(newSession(mark)), [0, 1]);
    assert.deepEqual([0, 1, 2].map((c) => cellMark(second, c)), [other, mark, null]);
  }
});

test('outcomes are from the player\'s side and are tallied once', () => {
  const firstMoverWins = [0, 3, 1, 4, 2];
  const draw = [0, 1, 2, 4, 3, 5, 7, 6, 8];

  const won = playCells(newSession('O'), firstMoverWins);
  assert.equal(outcome(won), 'win');
  assert.deepEqual(won.scores, { win: 1, loss: 0, draw: 0 });

  const lost = playCells(nextGame(won), firstMoverWins);
  assert.equal(outcome(lost), 'loss');
  assert.deepEqual(lost.scores, { win: 1, loss: 1, draw: 0 });

  const drawn = playCells(nextGame(lost), draw);
  assert.equal(outcome(drawn), 'draw');
  assert.deepEqual(drawn.scores, { win: 1, loss: 1, draw: 1 });

  assert.equal(outcome(nextGame(drawn)), null);
});

test('the player can never win a session, with either mark or turn order', () => {
  for (const start of [newSession('X'), nextGame(newSession('O'))]) {
    for (const random of [() => 0, () => 0.999]) {
      const explore = (session) => {
        const result = outcome(session);
        if (result) return assert.notEqual(result, 'win', session.board);
        const cells = isPlayerTurn(session)
          ? emptyCells(session.board) : [computerCell(session, tree, random)];
        cells.forEach((cell) => explore(move(session, cell)));
      };
      explore(start);
    }
  }
});

test('computerCell picks among all best moves', () => {
  const session = nextGame(newSession('X'));
  assert.equal(computerCell(session, tree, () => 0), 0);
  assert.equal(computerCell(session, tree, () => 0.999), 8);
});

test('parseSession round-trips saved sessions and rejects bad data', () => {
  const session = playCells(newSession('O'), [4]);
  assert.deepEqual(parseSession(JSON.stringify(session), tree), session);
  for (const bad of [null, '', 'nope', '{}', 'null',
    JSON.stringify({ ...session, board: 'XXXXXXXXX' }),
    JSON.stringify({ ...session, mark: 'Z' }),
    JSON.stringify({ ...session, scores: null })]) {
    assert.equal(parseSession(bad, tree), null, String(bad));
  }
});
