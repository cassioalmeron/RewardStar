import { useState } from 'react';
import { GameCell } from '../../../Components/game/GameCell';
import { StarIcon } from '../../../Components/icons';
import { DayOfWeek, WEEK_DAYS } from '../../../Types/DayOfWeek';
import { CompletionDays, GameItem, TaskCompletion, isDayComplete } from '../../../Types/Game';
import { LEVEL_POINTS, Level } from '../../../Types/Level';
import './styles.css';

const SAMPLE_ACTIVITIES: GameItem[] = [
  { id: 1, description: 'Bed', level: Level.Easy, monday: true, tuesday: true, wednesday: false, thursday: true, friday: true },
  { id: 2, description: 'Read', level: Level.Medium, monday: true, tuesday: true, wednesday: true, thursday: true, friday: true },
  { id: 3, description: 'Piano', level: Level.Hard, monday: true, tuesday: true, wednesday: true, thursday: true, friday: true },
];

const NO_COMPLETIONS: CompletionDays = { monday: false, tuesday: false, wednesday: false, thursday: false, friday: false };

export function DemoBoard() {
  const [completions, setCompletions] = useState<TaskCompletion>({});

  const handleToggle = (index: number, day: DayOfWeek) => {
    const { id } = SAMPLE_ACTIVITIES[index];
    setCompletions(previous => ({
      ...previous,
      [id]: { ...(previous[id] ?? NO_COMPLETIONS), [day]: true },
    }));
  };

  const points = SAMPLE_ACTIVITIES.reduce(
    (total, { id, level, ...activity }) =>
      total + WEEK_DAYS.filter(({ key }) => activity[key] && completions[id]?.[key]).length * LEVEL_POINTS[level],
    0,
  );

  return (
    <section className="demo-board" aria-labelledby="demo-board-title">
      <h2 id="demo-board-title" className="demo-board-title">Try it: tap a star</h2>
      <table className="demo-board-table">
        <colgroup>
          <col />
          {WEEK_DAYS.map(({ key }) => <col key={key} className="demo-board-day-col" />)}
        </colgroup>
        <thead>
          <tr>
            <th scope="col"><span className="visually-hidden">Activity</span></th>
            {WEEK_DAYS.map(({ key, shortLabel }) => <th key={key} scope="col">{shortLabel}</th>)}
          </tr>
        </thead>
        <tbody>
          {SAMPLE_ACTIVITIES.map((game, index) => (
            <tr key={game.id}>
              <th scope="row" className="demo-board-activity">{game.description}</th>
              {WEEK_DAYS.map(({ key, label }) => (
                <td key={key}>
                  <GameCell
                    game={game}
                    day={key}
                    dayLabel={label}
                    index={index}
                    onToggle={handleToggle}
                    isCompleted={Boolean(completions[game.id]?.[key])}
                    isLoading={false}
                  />
                </td>
              ))}
            </tr>
          ))}
          <tr>
            <td />
            {WEEK_DAYS.map(({ key, label }) => (
              <td key={key}>
                {isDayComplete(SAMPLE_ACTIVITIES, completions, key) && (
                  <span role="img" aria-label={`All activities done on ${label}`} className="demo-board-gold-star">
                    <StarIcon color="#facc15" size={32} />
                  </span>
                )}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
      <div className="demo-board-footer">
        <p className="demo-board-points" aria-live="polite">
          Points: <strong>{points}</strong>
        </p>
        <button type="button" className="demo-board-reset" onClick={() => setCompletions({})}>
          Reset
        </button>
      </div>
    </section>
  );
}
