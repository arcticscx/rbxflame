import { getUserLevel } from '../../resources/levels';
import { createEffect, createSignal } from 'solid-js';

function Level(props) {
  const [level, setLevel] = createSignal(0);

  createEffect(() => {
    setLevel(getUserLevel(props?.xp));
  });

  function levelToColor(level) {
    if (level < 2) return '';
    if (level < 26) {
      return 'lime';
    }
    if (level < 51) {
      return 'cyan';
    }
    if (level < 76) {
      return 'amber';
    }
    if (level < 85) {
      return 'crimson';
    }
    if (level < 99) {
      return 'violet';
    }
    if (level >= 100) {
      return 'sunset';
    }
    return 'violet';
  }

  return (
    <>
      <div
        class={
          'level ' + levelToColor(level()) + (props?.blend ? ' blend' : '')
        }>
        <p>{level()}</p>
      </div>

      <style jsx>{`
        .level {
          font-weight: 600;
          font-size: 11px;
          color: rgba(255, 255, 255, 0.9);
          font-family: 'Montserrat', sans-serif;

          background: rgba(143, 141, 161, 0.3);
          border: 1px solid rgba(143, 141, 161, 0.4);
          padding: 0 7px;
          height: 20px;
          border-radius: 4px;

          display: flex;
          align-items: center;
          gap: 3px;
          margin: auto;
        }

        .level p {
          margin: 0;
        }

        .level.green {
          background: rgba(86, 182, 107, 0.2);
          border: 1px solid rgba(86, 182, 107, 0.4);
        }

        .level.lime {
          background: rgba(106, 153, 78, 0.25);
          border: 1px solid rgba(106, 153, 78, 0.5);
          color: #a3d977;
        }

        .level.cyan {
          background: rgba(32, 116, 137, 0.25);
          border: 1px solid rgba(32, 116, 137, 0.5);
          color: #5fbbd6;
        }

        .level.amber {
          background: rgba(184, 119, 31, 0.25);
          border: 1px solid rgba(184, 119, 31, 0.5);
          color: #fbbf67;
        }

        .level.crimson {
          background: rgba(159, 39, 39, 0.25);
          border: 1px solid rgba(159, 39, 39, 0.5);
          color: #f87171;
        }

        .level.violet {
          background: rgba(109, 71, 178, 0.25);
          border: 1px solid rgba(109, 71, 178, 0.5);
          color: #c4a7ff;
        }

        .level.sunset {
          background: rgba(184, 84, 38, 0.25);
          border: 1px solid rgba(184, 84, 38, 0.5);
          color: #fb923c;
        }
      `}</style>
    </>
  );
}

export default Level;
