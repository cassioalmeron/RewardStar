import { Level } from '../../../Types/Level';
import { DayOfWeek } from '../../../Types/DayOfWeek';
import { GameItem } from '../../../Types/Game';
import { StarIcon } from '../../icons';
import './styles.css';

interface GameCellProps {
  game: GameItem;
  day: DayOfWeek;
  dayLabel: string;
  index: number;
  onToggle: (index: number, day: DayOfWeek) => void;
  onUnmark?: (index: number, day: DayOfWeek) => void;
  isCompleted: boolean;
  isLoading: boolean;
  isDisabled?: boolean;
}

export function GameCell({ game, day, dayLabel, index, onToggle, onUnmark, isCompleted, isLoading, isDisabled = false }: GameCellProps) {
  if (game[day] === false) {
    return <span className="disabled-text">X</span>;
  }

  if (isLoading) {
    return <span className="spinner spinner-sm" />;
  }

  if (isCompleted) {
    let starColor = '#facc15';
    switch (game.level) {
      case Level.Easy:
        starColor = '#66bb6a';
        break;
      case Level.Medium:
        starColor = '#42a5f5';
        break;
      case Level.Hard:
        starColor = '#ffa726';
        break;
    }
    const star = <StarIcon color={starColor} size={32} />;
    if (!onUnmark) {
      return star;
    }
    return (
      <button
        onClick={() => onUnmark(index, day)}
        className="game-done-button"
        aria-label={`Unmark ${game.description} on ${dayLabel}`}
      >
        {star}
      </button>
    );
  }

  return (
    <button
      onClick={() => onToggle(index, day)}
      className="game-button"
      disabled={isDisabled}
      aria-label={`Mark ${game.description} done on ${dayLabel}`}
    >
      <StarIcon size={24} />
    </button>
  );
}
