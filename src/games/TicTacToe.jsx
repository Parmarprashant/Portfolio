import { useEffect, useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';

const LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

function getResult(board) {
  for (const line of LINES) {
    const [a, b, c] = line;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { winner: board[a], line };
    }
  }
  if (board.every(Boolean)) return { winner: 'draw', line: null };
  return null;
}

/** Minimax for O (the computer). Returns the best score and move index. */
function minimax(board, player) {
  const result = getResult(board);
  if (result) {
    const score = result.winner === 'draw' ? 0 : result.winner === 'O' ? 10 : -10;
    return { score, index: -1 };
  }

  let best = null;
  for (let i = 0; i < 9; i += 1) {
    if (board[i]) continue;
    const next = board.slice();
    next[i] = player;
    const { score } = minimax(next, player === 'O' ? 'X' : 'O');
    const candidate = { score, index: i };
    if (!best || (player === 'O' ? score > best.score : score < best.score)) {
      best = candidate;
    }
  }
  return best;
}

const EMPTY_BOARD = () => Array(9).fill(null);
const EMPTY_SCORE = { X: 0, O: 0, draws: 0 };

export default function TicTacToe() {
  const [mode, setMode] = useState('computer');
  const [board, setBoard] = useState(EMPTY_BOARD);
  const [turn, setTurn] = useState('X');
  const [score, setScore] = useState(EMPTY_SCORE);

  const result = useMemo(() => getResult(board), [board]);
  const computerThinking = mode === 'computer' && turn === 'O' && !result;

  const applyBoard = (nextBoard, player) => {
    const nextResult = getResult(nextBoard);
    setBoard(nextBoard);
    setTurn(player === 'X' ? 'O' : 'X');
    if (nextResult) {
      setScore((prev) => {
        if (nextResult.winner === 'draw') return { ...prev, draws: prev.draws + 1 };
        return { ...prev, [nextResult.winner]: prev[nextResult.winner] + 1 };
      });
    }
  };

  // Computer move
  useEffect(() => {
    if (mode !== 'computer' || turn !== 'O' || result) return undefined;

    const timer = window.setTimeout(() => {
      const boardNow = board;
      let index;
      if (boardNow.every((cell) => !cell)) {
        index = 4;
      } else {
        index = minimax(boardNow, 'O')?.index;
      }
      if (typeof index !== 'number' || index < 0 || boardNow[index]) return;

      const nextBoard = boardNow.slice();
      nextBoard[index] = 'O';
      const nextResult = getResult(nextBoard);
      setBoard(nextBoard);
      setTurn('X');
      if (nextResult) {
        setScore((prev) => {
          if (nextResult.winner === 'draw') return { ...prev, draws: prev.draws + 1 };
          return { ...prev, [nextResult.winner]: prev[nextResult.winner] + 1 };
        });
      }
    }, 420);

    return () => window.clearTimeout(timer);
  }, [board, mode, result, turn]);

  const handleSquare = (index) => {
    if (board[index] || result) return;
    if (mode === 'computer' && turn === 'O') return;

    const nextBoard = board.slice();
    nextBoard[index] = turn;
    applyBoard(nextBoard, turn);
  };

  const resetRound = () => {
    setBoard(EMPTY_BOARD());
    setTurn('X');
  };

  const changeMode = (nextMode) => {
    if (nextMode === mode) return;
    setMode(nextMode);
    setBoard(EMPTY_BOARD());
    setTurn('X');
    setScore(EMPTY_SCORE);
  };

  const statusText = result
    ? result.winner === 'draw'
      ? "It's a draw."
      : result.winner === 'X'
        ? mode === 'computer'
          ? 'You win!'
          : 'X wins!'
        : mode === 'computer'
          ? 'Computer wins.'
          : 'O wins!'
    : computerThinking
      ? 'Computer is thinking…'
      : mode === 'computer'
        ? 'Your turn — you are X'
        : `${turn}'s turn`;

  const modeButton = (value, label) => {
    const active = mode === value;
    return (
      <button
        type="button"
        aria-pressed={active}
        onClick={() => changeMode(value)}
        className={`inline-flex min-h-11 cursor-pointer items-center rounded-full border px-4 text-sm font-medium transition-colors duration-200 ${
          active
            ? 'border-ink bg-ink text-paper'
            : 'border-line text-ink-soft hover:border-ink hover:text-ink'
        }`}
      >
        {label}
      </button>
    );
  };

  const winningLine = result?.line ?? [];

  return (
    <div className="mx-auto w-full max-w-[360px]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-2" role="group" aria-label="Game mode">
          {modeButton('computer', 'vs Computer')}
          {modeButton('friends', '2 Players')}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2.5" role="grid" aria-label="Tic Tac Toe board">
        {board.map((value, index) => {
          const isWinning = winningLine.includes(index);
          const disabled =
            Boolean(value) ||
            Boolean(result) ||
            (mode === 'computer' && turn === 'O');

          return (
            <button
              key={index}
              type="button"
              role="gridcell"
              disabled={disabled}
              onClick={() => handleSquare(index)}
              aria-label={`Square ${index + 1}${value ? `, ${value}` : ', empty'}`}
              className={`flex aspect-square cursor-pointer items-center justify-center rounded-[16px] border font-display text-5xl leading-none transition-colors duration-150 disabled:cursor-default sm:text-6xl ${
                isWinning
                  ? 'border-ink bg-ink text-paper'
                  : 'border-line bg-paper-2 hover:border-line-strong'
              } ${!disabled && !value ? 'hover:bg-paper' : ''}`}
            >
              {value ? (
                <span
                  className={
                    isWinning ? '' : value === 'X' ? 'text-ink' : 'text-accent-text'
                  }
                >
                  {value}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-medium" aria-live="polite">
          {statusText}
        </p>
        <button
          type="button"
          onClick={resetRound}
          className="btn btn-outline btn-sm"
          aria-label="Start a new round"
        >
          <RotateCcw size={14} aria-hidden="true" />
          New round
        </button>
      </div>

      <p className="mt-3 text-sm text-ink-soft">
        {mode === 'computer'
          ? `You ${score.X} · Draws ${score.draws} · Computer ${score.O}`
          : `X ${score.X} · Draws ${score.draws} · O ${score.O}`}
      </p>
    </div>
  );
}
