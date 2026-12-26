import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { EMPTY_BOARD, emptyCells, isTerminal, play, turn, winner } from '../src/game.js';
import { buildTree, serialize } from '../scripts/generate-tree.js';

const text = readFileSync(new URL('../data/minimax.json', import.meta.url), 'utf8');
const tree = JSON.parse(text);
const boards = Object.keys(tree);

test('checked-in tree matches the generator output', () => {
  assert.equal(text, serialize(buildTree()));
});

test('tree holds every reachable position', () => {
  assert.equal(boards.length, 5478);
  const terminal = boards.filter(isTerminal);
  assert.equal(terminal.filter((b) => winner(b) === 'X').length, 626);
  assert.equal(terminal.filter((b) => winner(b) === 'O').length, 316);
  assert.equal(terminal.filter((b) => winner(b) === null).length, 16);
});

test('expanding every move yields the full game tree', () => {
  const expand = (board) => {
    assert.ok(tree[board], `missing ${board}`);
    if (isTerminal(board)) return { nodes: 1, games: 1 };
    const total = { nodes: 1, games: 0 };
    for (const cell of emptyCells(board)) {
      const child = expand(play(board, cell));
      total.nodes += child.nodes;
      total.games += child.games;
    }
    return total;
  };
  assert.deepEqual(expand(EMPTY_BOARD), { nodes: 549946, games: 255168 });
});

test('perfect play from the empty board is a draw', () => {
  assert.equal(tree[EMPTY_BOARD].score, 0);
});

test('takes an immediate win, and blocks when none exists', () => {
  assert.deepEqual(tree['XX.OO....'].best, [2]);
  assert.deepEqual(tree['X.X.O....'].best, [1]);
});

test('terminal positions have no best move; all others have a legal one', () => {
  for (const board of boards) {
    const { best } = tree[board];
    if (isTerminal(board)) assert.deepEqual(best, []);
    else {
      assert.ok(best.length > 0, board);
      assert.ok(best.every((cell) => board[cell] === '.'), board);
    }
  }
});

for (const ai of 'XO') {
  test(`playing any best move as ${ai} never loses`, () => {
    const explore = (board) => {
      if (isTerminal(board)) {
        assert.ok([ai, null].includes(winner(board)), `lost at ${board}`);
        return;
      }
      const cells = turn(board) === ai ? tree[board].best : emptyCells(board);
      cells.forEach((cell) => explore(play(board, cell)));
    };
    explore(EMPTY_BOARD);
  });
}
