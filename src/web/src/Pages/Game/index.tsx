import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Level, LEVEL_POINTS } from '../../Types/Level';
import { DayOfWeek, WEEK_DAYS, isPastDay, isUpcomingDay } from '../../Types/DayOfWeek';
import { CelebrationKind, GameItem, TaskCompletion, getCelebration, getOpenStarPoints, isDayComplete, isGameWon } from '../../Types/Game';
import { RewardType, REWARDS } from '../../Types/Reward';
import api from '../../services/api';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { StarIcon } from '../../Components/icons';
import { GameCell } from '../../Components/game/GameCell';
import { Celebration } from '../../Components/game/Celebration';
import ConfirmDialog from '../../Components/ui/ConfirmDialog';
import './styles.css';

const REWARD_CLASS: Record<RewardType, string> = {
  [RewardType.MMs]: 'mms',
  [RewardType.Bibs]: 'bibs',
  [RewardType.Caramel]: 'caramel'
};

const EMPTY_COMPLETION_DAYS = {
  monday: false,
  tuesday: false,
  wednesday: false,
  thursday: false,
  friday: false
};

const CELEBRATION_MESSAGES: Record<CelebrationKind, string> = {
  win: 'You won the game!',
  perfect: 'Perfect score! You completed every task!'
};

const TODAY_REFRESH_MS = 60_000;

const Game: React.FC = () => {
  const [games, setGames] = useState<GameItem[]>([]);
  const [completions, setCompletions] = useState<TaskCompletion>({});
  const [totalPoints, setTotalPoints] = useState<number>(0);
  const [balance, setBalance] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [showResetBalanceConfirm, setShowResetBalanceConfirm] = useState(false);
  const [resettingBalance, setResettingBalance] = useState(false);
  const [loadingCells, setLoadingCells] = useState<Set<string>>(new Set());
  const [loadingRewards, setLoadingRewards] = useState<Set<RewardType>>(new Set());
  const [celebration, setCelebration] = useState<CelebrationKind | null>(null);
  const [pendingMark, setPendingMark] = useState<{ index: number; day: DayOfWeek } | null>(null);
  const [pendingUnmark, setPendingUnmark] = useState<{ index: number; day: DayOfWeek } | null>(null);
  const [today, setToday] = useState(() => new Date());
  const openStarPointsRef = useRef(0);

  const loadGameData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [activitiesRes, stateRes] = await Promise.all([
        api.get('Game'),
        api.get('Game/state')
      ]);

      const state = stateRes.data;
      const loadedCompletions: TaskCompletion = state.completions || {};
      openStarPointsRef.current = getOpenStarPoints(activitiesRes.data, loadedCompletions);
      setGames(activitiesRes.data);
      setCompletions(loadedCompletions);
      setTotalPoints(state.totalPoints || 0);
      setBalance(state.balance || 0);
    } catch (err) {
      setError('Failed to load game data. Please try again.');
      toast.error('Failed to load game data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadGameData();
  }, [loadGameData]);

  useEffect(() => {
    const openStarPoints = getOpenStarPoints(games, completions);
    const kind = getCelebration(openStarPointsRef.current, openStarPoints);
    openStarPointsRef.current = openStarPoints;
    if (kind) {
      toast.success(CELEBRATION_MESSAGES[kind]);
      setCelebration(kind);
    }
  }, [games, completions]);

  useEffect(() => {
    const refreshToday = () => {
      const now = new Date();
      setToday(previous => (previous.getDay() === now.getDay() ? previous : now));
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') refreshToday();
    };

    const intervalId = setInterval(refreshToday, TODAY_REFRESH_MS);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  const saveDayMark = async (index: number, day: DayOfWeek) => {
    const game = games[index];
    const cellKey = `${game.id}-${day}`;

    setLoadingCells(prev => new Set(prev).add(cellKey));

    try {
      const response = await api.post('Game/toggle', {
        activityId: game.id,
        day: day
      });

      setCompletions(prev => ({
        ...prev,
        [game.id]: { ...(prev[game.id] ?? EMPTY_COMPLETION_DAYS), [day]: response.data.completed }
      }));
      setTotalPoints(response.data.totalPoints);
      setBalance(response.data.balance);
    } catch (err) {
      toast.error('Failed to save completion. Please try again.');
    } finally {
      setLoadingCells(prev => {
        const next = new Set(prev);
        next.delete(cellKey);
        return next;
      });
    }
  };

  const handleDayToggle = (index: number, day: DayOfWeek) => {
    if (isPastDay(day, new Date())) {
      setPendingMark({ index, day });
      return;
    }
    saveDayMark(index, day);
  };

  const confirmPendingMark = () => {
    if (!pendingMark) return;
    setPendingMark(null);
    saveDayMark(pendingMark.index, pendingMark.day);
  };

  const handleUnmark = (index: number, day: DayOfWeek) => {
    if (isGameWon(games, completions)) {
      toast.info('You already won this game, so stars can no longer be unmarked.');
      return;
    }
    setPendingUnmark({ index, day });
  };

  const confirmPendingUnmark = () => {
    if (!pendingUnmark) return;
    setPendingUnmark(null);
    saveDayMark(pendingUnmark.index, pendingUnmark.day);
  };

  const handleReset = () => {
    setShowResetConfirm(true);
  };

  const confirmReset = async () => {
    setShowResetConfirm(false);
    setLoading(true);
    setError(null);
    try {
      await api.post('Game/reset');
      await loadGameData();
      toast.success('Games reset successfully!');
    } catch (err) {
      setError('Error resetting game. Please try again.');
      toast.error('Error resetting game. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const confirmResetBalance = async () => {
    setShowResetBalanceConfirm(false);
    setResettingBalance(true);
    try {
      const response = await api.post('Game/reset-balance');
      setBalance(response.data.balance);
      toast.success('Balance reset successfully!');
    } catch {
      toast.error('Error resetting balance. Please try again.');
    } finally {
      setResettingBalance(false);
    }
  };

  const getDifficultyClass = (level: Level): string => {
    switch (level) {
      case Level.Easy:
        return 'difficulty-easy';
      case Level.Medium:
        return 'difficulty-medium';
      case Level.Hard:
        return 'difficulty-hard';
      default:
        return '';
    }
  };

  const isTaskCompleted = (gameId: number, day: DayOfWeek): boolean => {
    const gameCompletions = completions[gameId];
    return gameCompletions ? gameCompletions[day] : false;
  };

  const handleClaimReward = async (rewardType: RewardType, rewardName: string, cost: number) => {
    if (balance < cost) {
      toast.error(`Insufficient balance. You need ${cost} points but have ${balance}.`);
      return;
    }

    setLoadingRewards(prev => new Set(prev).add(rewardType));

    try {
      const response = await api.post('Game/claim', {
        rewardType: rewardType
      });
      setBalance(response.data.balance);
      toast.success(`Successfully claimed ${rewardName}! (-${cost} points)`);
    } catch (err) {
      toast.error(`Failed to claim ${rewardName}. Please try again.`);
    } finally {
      setLoadingRewards(prev => {
        const next = new Set(prev);
        next.delete(rewardType);
        return next;
      });
    }
  };

  if (loading && games.length === 0) {
    return (
      <div className="game-container">
        <h1>Week Game</h1>
        <div className="game-content">
          <p>Loading game data...</p>
        </div>
      </div>
    );
  }

  if (!loading && games.length === 0) {
    return (
      <div className="game-container">
        <h1>Week Game</h1>
        <div className="game-content">
          <p>No activities configured yet. Please set up your activities in the Activity page first.</p>
        </div>
      </div>
    );
  }

  const pendingDayLabel = WEEK_DAYS.find(({ key }) => key === pendingMark?.day)?.label;
  const pendingMarkMessage = pendingMark
    ? `${pendingDayLabel} has already passed. Mark "${games[pendingMark.index].description}" done on ${pendingDayLabel}?`
    : '';

  const unmarkedGame = pendingUnmark ? games[pendingUnmark.index] : null;
  const unmarkPoints = unmarkedGame ? LEVEL_POINTS[unmarkedGame.level] : 0;
  const unmarkDayLabel = WEEK_DAYS.find(({ key }) => key === pendingUnmark?.day)?.label;
  const pendingUnmarkMessage = unmarkedGame
    ? `Unmark "${unmarkedGame.description}" on ${unmarkDayLabel}? ${unmarkPoints} ${unmarkPoints === 1 ? 'point comes' : 'points come'} off Total Points and the balance.`
    : '';

  return (
    <div className="game-container">
      <ToastContainer />
      {celebration && <Celebration key={celebration} kind={celebration} onEnd={() => setCelebration(null)} />}
      <ConfirmDialog
        isOpen={showResetConfirm}
        message="Are you sure you want to reset all games? This action cannot be undone."
        confirmLabel="Reset"
        onConfirm={confirmReset}
        onCancel={() => setShowResetConfirm(false)}
      />
      <ConfirmDialog
        isOpen={showResetBalanceConfirm}
        message="Are you sure you want to reset your balance to 0? Your stars and Total Points stay as they are. This action cannot be undone."
        confirmLabel="Reset"
        onConfirm={confirmResetBalance}
        onCancel={() => setShowResetBalanceConfirm(false)}
      />
      <ConfirmDialog
        isOpen={pendingMark !== null}
        message={pendingMarkMessage}
        confirmLabel="Mark done"
        onConfirm={confirmPendingMark}
        onCancel={() => setPendingMark(null)}
      />
      <ConfirmDialog
        isOpen={pendingUnmark !== null}
        message={pendingUnmarkMessage}
        confirmLabel="Unmark"
        onConfirm={confirmPendingUnmark}
        onCancel={() => setPendingUnmark(null)}
      />
      <h1>Week Game</h1>
      <div className="game-content">
        <div className="button-container">
          <div className="points-display">
            Total Points: <span className="points-value">{totalPoints}</span>
          </div>
          <button
            onClick={handleReset}
            className="reset-button"
            disabled={loading}
          >
            {loading ? 'Loading...' : 'Reset Game'}
          </button>
        </div>
        {error && (
          <div className="error">{error}</div>
        )}
        <div className="game-table-scroll">
          <table className="game-table">
            <thead>
              <tr>
                <th>Description</th>
                {WEEK_DAYS.map(({ key, label, shortLabel }) => (
                  <th key={key}>
                    <span className="day-label-full">{label}</span>
                    <span className="day-label-short">{shortLabel}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {games.map((game, index) => (
                <tr key={game.id} className="game-row">
                  <td className={`game-select ${getDifficultyClass(game.level)}`}>
                    {game.description}
                  </td>
                  {WEEK_DAYS.map(({ key, label }) => {
                    const upcoming = isUpcomingDay(key, today);
                    return (
                      <td key={key}>
                        <GameCell
                          game={game}
                          day={key}
                          dayLabel={label}
                          index={index}
                          onToggle={handleDayToggle}
                          onUnmark={upcoming ? undefined : handleUnmark}
                          isCompleted={isTaskCompleted(game.id, key)}
                          isLoading={loadingCells.has(`${game.id}-${key}`)}
                          isDisabled={upcoming}
                        />
                      </td>
                    );
                  })}
                </tr>
              ))}
              <tr className="footer-row">
                <td></td>
                {WEEK_DAYS.map(({ key }) => (
                  <td key={key}>
                    {isDayComplete(games, completions, key) && <StarIcon color="#facc15" size={32} />}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>

        {/* Rewards Section */}
        <div className="rewards-section">
          <h2 className="rewards-title">Rewards</h2>

          {/* Balance Display */}
          <div className="balance-display">
            <div className="balance-text">
              Available Balance: <span className="balance-value">{balance}</span> points
            </div>
            <button
              onClick={() => setShowResetBalanceConfirm(true)}
              className="reset-button reset-balance-button"
              disabled={resettingBalance || balance === 0}
            >
              Reset Balance
            </button>
          </div>

          {/* Reward Claim Buttons */}
          <div className="reward-buttons">
            {REWARDS.map(({ type, name, cost }) => (
              <button
                key={type}
                onClick={() => handleClaimReward(type, name, cost)}
                className={`reward-button reward-button-${REWARD_CLASS[type]}`}
                disabled={balance < cost || loadingRewards.has(type)}
              >
                {loadingRewards.has(type)
                  ? <span className="spinner" />
                  : <>Claim {name}<br /><span className="reward-cost">({cost} points)</span></>
                }
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Game;
