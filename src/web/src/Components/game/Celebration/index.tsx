import React from 'react';
import { CelebrationKind } from '../../../Types/Game';
import { StarIcon } from '../../icons';
import './styles.css';

interface CelebrationProps {
  kind: CelebrationKind;
  onEnd: () => void;
}

const SPARK_COUNT = 24;

export function Celebration({ kind, onEnd }: CelebrationProps) {
  const handleAnimationEnd = (event: React.AnimationEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) onEnd();
  };

  return (
    <div className="celebration" aria-hidden="true" onAnimationEnd={handleAnimationEnd}>
      {kind === 'win' ? (
        <div className="celebration-win">
          <StarIcon color="#facc15" size={160} />
        </div>
      ) : (
        <div className="celebration-fireworks">
          {Array.from({ length: SPARK_COUNT }, (_, index) => (
            <span key={index} className="celebration-spark" />
          ))}
        </div>
      )}
    </div>
  );
}
