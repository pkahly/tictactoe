import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { EMPTY_BOARD, emptyCells, isTerminal, play, turn, winner } from '../src/game.js';

const OUTPUT = fileURLToPath(new URL('../data/minimax.json', import.meta.url));

// Positive favors X, negative favors O; quicker wins have larger magnitude.
function terminalScore(board) {
  const won = winner(board);
  if (!won) return 0;
  const magnitude = emptyCells(board).length + 1;
  return won === 'X' ? magnitude : -magnitude;
}

// Maps each reachable board to its minimax score and all optimal cells.
export function buildTree() {
  const tree = {};
  const visit = (board) => {
    if (tree[board]) return tree[board].score;
    if (isTerminal(board)) {
      tree[board] = { score: terminalScore(board), best: [] };
    } else {
      const cells = emptyCells(board);
      const scores = cells.map((cell) => visit(play(board, cell)));
      const score = turn(board) === 'X' ? Math.max(...scores) : Math.min(...scores);
      tree[board] = { score, best: cells.filter((_, i) => scores[i] === score) };
    }
    return tree[board].score;
  };
  visit(EMPTY_BOARD);
  return tree;
}

// One position per line, sorted, for stable diffs.
export function serialize(tree) {
  const lines = Object.keys(tree).sort()
    .map((board) => `${JSON.stringify(board)}:${JSON.stringify(tree[board])}`);
  return `{\n${lines.join(',\n')}\n}\n`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  writeFileSync(OUTPUT, serialize(buildTree()));
}
