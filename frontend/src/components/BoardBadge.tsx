import { BoardType } from '../types';

export function BoardBadge({ board }: { board: BoardType }) {
  const styles: Record<BoardType, string> = {
    CBSE: 'bg-sky-50 text-sky-700 border-sky-200',
    ICSE: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    State: 'bg-orange-50 text-orange-700 border-orange-200',
  };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${styles[board]}`}>
      {board} Board
    </span>
  );
}
