import { useGame } from '../../contexts/gamecontext';

const GAMES = [
  { value: 'sab', label: 'SAB' },
  // { value: 'amp', label: 'AMP' },
  // { value: 'mm2', label: 'MM2' },
  // { value: 'tap', label: 'TAP SIM' },
  { value: 'sd', label: 'SD' },
];

export default function GameSelector() {
  const [game, setGame] = useGame();

  return (
    <div class="buttonGroup">
      {GAMES.map((g) => (
        <button
          type="button"
          class={'gameButton' + (g.value === game() ? ' selected' : '')}
          onClick={() => {
            if (game() !== g.value) {
              setGame(g.value);
            }
          }}
        >
          {g.label}
        </button>
      ))}
      <style>{`
        .buttonGroup {
          display: flex;
          gap: 6px;
          background: #181a20;
          border-radius: 8px;
          padding: 0 8px;
          align-items: center;
          justify-content: center;
          height: 42px;
          width: fit-content;
        }
        @media (max-width: 768px) {
          .buttonGroup {
            width: 100%;
          }
        }
        .gameButton {
          padding: 4px 8px;
          border: none;
          border-radius: 6px;
          background: #23252f;
          color: #fff;
          font-size: 14px;
          font-weight: 500;
          cursor: pointer;
          min-width: 32px;
          font-family: "Montserrat", sans-serif;
          height: 28px;
        }
        .selected {
          background: #05b427;
        }
      `}</style>
    </div>
  );
}
