import test from 'node:test';
import assert from 'node:assert/strict';
import { EMPTY_BOARD, emptyCells, isTerminal, play, turn, winner, winningLine } from '../src/game.js';

test('X moves first and turns alternate', () => {
  assert.equal(turn(EMPTY_BOARD), 'X');
  assert.equal(turn('X........'), 'O');
  assert.equal(turn('XO.......'), 'X');
});

test('play places the current player\'s mark', () => {
  assert.equal(play(EMPTY_BOARD, 4), '....X....');
  assert.equal(play('....X....', 0), 'O...X....');
});

test('play rejects illegal moves', () => {
  assert.throws(() => play('X........', 0));
  assert.throws(() => play(EMPTY_BOARD, 9));
  assert.throws(() => play('XXXOO....', 8));
});

test('emptyCells lists open cells', () => {
  assert.deepEqual(emptyCells('XOXOXOO.X'), [7]);
});

test('winner detects all eight lines for both players', () => {
  const lines = ['012', '345', '678', '036', '147', '258', '048', '246'];
  for (const mark of 'XO') {
    for (const line of lines) {
      const board = [...EMPTY_BOARD].map((c, i) => (line.includes(i) ? mark : c)).join('');
      assert.equal(winner(board), mark, board);
    }
  }
  assert.equal(winner(EMPTY_BOARD), null);
  assert.equal(winner('XXO......'), null);
});

test('isTerminal is true for wins and full boards only', () => {
  assert.equal(isTerminal('XXXOO....'), true);
  assert.equal(isTerminal('XOXXOOOXX'), true);
  assert.equal(isTerminal('XX.OO....'), false);
});

test('winningLine returns the winning cells', () => {
  assert.deepEqual(winningLine('XOO.X...X'), [0, 4, 8]);
  assert.equal(winningLine(EMPTY_BOARD), null);
});
