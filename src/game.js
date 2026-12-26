// A board is a 9-character string of 'X', 'O' and '.', in row-major order.
export const EMPTY_BOARD = '.........';

const LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];

export const emptyCells = (board) =>
  [...board].flatMap((mark, cell) => (mark === '.' ? [cell] : []));

export const turn = (board) => (emptyCells(board).length % 2 ? 'X' : 'O');

export const winningLine = (board) =>
  LINES.find(([a, b, c]) =>
    board[a] !== '.' && board[a] === board[b] && board[a] === board[c]) ?? null;

export function winner(board) {
  const line = winningLine(board);
  return line && board[line[0]];
}

export const isTerminal = (board) => winner(board) !== null || !board.includes('.');

export function play(board, cell) {
  if (board[cell] !== '.' || isTerminal(board)) {
    throw new Error(`Illegal move ${cell} on ${board}`);
  }
  return board.slice(0, cell) + turn(board) + board.slice(cell + 1);
}
