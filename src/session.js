import { EMPTY_BOARD, isTerminal, play, turn, winner } from './game.js';

/** @typedef {ReturnType<typeof newSession>} Session */

// On the board, 'X' is whoever moved first; `mark` is what the player sees as theirs.
export const newSession = (mark) => ({
  mark,
  board: EMPTY_BOARD,
  playerFirst: true,
  scores: { win: 0, loss: 0, draw: 0 },
});

const isPlayers = (session, boardMark) => (boardMark === 'X') === session.playerFirst;

export const isPlayerTurn = (session) => isPlayers(session, turn(session.board));

export function outcome(session) {
  if (!isTerminal(session.board)) return null;
  const won = winner(session.board);
  if (!won) return 'draw';
  return isPlayers(session, won) ? 'win' : 'loss';
}

export function move(session, cell) {
  const next = { ...session, board: play(session.board, cell) };
  const result = outcome(next);
  if (result) next.scores = { ...next.scores, [result]: next.scores[result] + 1 };
  return next;
}

export const nextGame = (session) =>
  ({ ...session, board: EMPTY_BOARD, playerFirst: !session.playerFirst });

export function cellMark(session, cell) {
  const boardMark = session.board[cell];
  if (boardMark === '.') return null;
  const other = session.mark === 'X' ? 'O' : 'X';
  return isPlayers(session, boardMark) ? session.mark : other;
}

export function computerCell(session, tree, random = Math.random) {
  const { best } = tree[session.board];
  return best[Math.floor(random() * best.length)];
}

// Returns null unless the saved text is a usable session.
export function parseSession(text, tree) {
  let session;
  try {
    session = JSON.parse(text);
  } catch {
    return null;
  }
  const valid = ['X', 'O'].includes(session?.mark)
    && Object.hasOwn(tree, session.board)
    && typeof session.playerFirst === 'boolean'
    && ['win', 'loss', 'draw'].every((key) => Number.isInteger(session.scores?.[key]));
  return valid ? session : null;
}
