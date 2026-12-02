import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { LEVEL_POINTS, Level } from '../../Types/Level';
import { REWARDS } from '../../Types/Reward';
import { DemoBoard } from './DemoBoard';
import './styles.css';

const LEVELS = [Level.Easy, Level.Medium, Level.Hard].map(level => ({
  name: Level[level],
  points: LEVEL_POINTS[level],
}));

const EVERY_DAY_FEATURES = [
  { title: 'Plays on your phone', text: 'Open it on your phone and tap a star as soon as you finish.' },
  { title: 'Saved to your account', text: 'Your progress is stored on the server, so any device picks up where you left off.' },
  { title: 'Google or email', text: 'Sign in with your Google account, or with your email and a password.' },
  { title: 'Start a new week when you choose', text: 'Nothing resets on its own. Reset the game when you want a fresh week; your activities stay set up.' },
];

const formatPoints = (points: number) => `${points} ${points === 1 ? 'point' : 'points'}`;

export function Site() {
  const howItWorksRef = useRef<HTMLElement>(null);

  const steps = [
    { title: 'Set up your activities', text: 'Name each activity, pick Easy, Medium or Hard, and choose its weekdays.' },
    {
      title: 'Collect stars',
      text: `Tap the star when you finish. Easy pays ${LEVEL_POINTS[Level.Easy]} point, Medium ${LEVEL_POINTS[Level.Medium]} and Hard ${LEVEL_POINTS[Level.Hard]}. Finish everything on a day to earn that day's gold star.`,
    },
    { title: 'Claim rewards', text: 'Spend your balance on a reward.' },
  ];

  return (
    <div className="site">
      <header className="site-header">
        <Link to="/site" className="site-brand" aria-label="Reward Star">
          <span className="site-brand-star" aria-hidden="true">⭐</span>
          <span>Reward Star</span>
        </Link>
        <Link to="/login" className="site-signin">Sign in</Link>
      </header>

      <main className="site-main">
        <section className="site-hero" aria-labelledby="site-hero-title">
          <div className="site-hero-text">
            <p className="site-eyebrow">The Ultimate Life Game</p>
            <h1 id="site-hero-title">Procrastination runs away.</h1>
            <p className="site-lead">
              Plan the week's activities, tap a star each time you finish one, and trade your points for rewards.
            </p>
            <div className="site-hero-actions">
              <Link to="/register" className="site-cta">Create your account</Link>
              <button
                type="button"
                className="site-text-button"
                onClick={() => howItWorksRef.current?.scrollIntoView()}
              >
                See how it works <span aria-hidden="true">↓</span>
              </button>
            </div>
          </div>
          <div className="site-hero-demo">
            <DemoBoard />
          </div>
        </section>

        <section ref={howItWorksRef} className="site-section" aria-labelledby="site-how-title">
          <h2 id="site-how-title" className="site-section-title">How it works</h2>
          <ol className="site-steps">
            {steps.map(({ title, text }, index) => (
              <li key={title} className="site-card site-step">
                <span className="site-step-number" aria-hidden="true">{index + 1}</span>
                <h3>{title}</h3>
                <p>{text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="site-section" aria-labelledby="site-points-title">
          <h2 id="site-points-title" className="site-section-title">Points and rewards</h2>
          <h3 className="site-group-title">Points for each activity</h3>
          <ul className="site-tiers" aria-label="Points for each activity">
            {LEVELS.map(({ name, points }) => (
              <li key={name} className="site-card site-tier">
                <span className="site-tier-name">{name}</span>{' '}
                <span className="site-tier-value">{formatPoints(points)}</span>
              </li>
            ))}
          </ul>
          <h3 className="site-group-title">Rewards</h3>
          <ul className="site-tiers" aria-label="Rewards">
            {REWARDS.map(({ type, name, cost }) => (
              <li key={type} className="site-card site-tier">
                <span className="site-tier-name">{name}</span>{' '}
                <span className="site-tier-value">{formatPoints(cost)}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="site-section" aria-labelledby="site-every-day-title">
          <h2 id="site-every-day-title" className="site-section-title">Made for every day</h2>
          <ul className="site-features">
            {EVERY_DAY_FEATURES.map(({ title, text }) => (
              <li key={title} className="site-card">
                <h3>{title}</h3>
                <p>{text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="site-section site-closing" aria-labelledby="site-closing-title">
          <h2 id="site-closing-title" className="site-section-title">Ready for your first star?</h2>
          <Link to="/register" className="site-cta">Create your account</Link>
          <p className="site-closing-signin">
            Already playing? <Link to="/login">Sign in</Link>
          </p>
        </section>
      </main>

      <footer className="site-footer">
        <p>Reward Star</p>
      </footer>
    </div>
  );
}
