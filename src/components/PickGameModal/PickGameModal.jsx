import { useGame } from '../../contexts/gamecontext';

const GAMES = [
  {
    value: 'sab',
    name: 'Steal A Brainrot',
    logo: '/assets/icons/sablogo.png',
  },
  {
    value: 'sd',
    name: 'Sniper Duels',
    logo: '/assets/icons/sdlogo.png',
  },
];

function PickGameModal(props) {
  const [, setGame] = useGame();

  function handlePickGame(gameValue) {
    setGame(gameValue);
    localStorage.removeItem('pendingGamePick');
    window.dispatchEvent(new Event('gameChanged'));
    props.onClose();
  }

  return (
    <div class="pgm-overlay">
      <div class="pgm-box">
        <h2 class="pgm-title">Pick a Game</h2>
        <p class="pgm-sub">Choose which game you want to play on</p>

        <div class="pgm-cards">
          {GAMES.map((game) => (
            <button class="pgm-card" onClick={() => handlePickGame(game.value)}>
              <img src={game.logo} alt={game.name} class="pgm-logo" />
              <span class="pgm-name">{game.name}</span>
            </button>
          ))}
        </div>
      </div>

      <style>{`
        .pgm-overlay {
          position: fixed;
          inset: 0;
          z-index: 10000;
          display: flex;
          align-items: center;
          justify-content: center;
          background: rgba(0, 0, 0, 0.7);
          backdrop-filter: blur(6px);
          -webkit-backdrop-filter: blur(6px);
          padding: 20px;
        }

        .pgm-box {
          background: #191c25;
          border: 1px solid #2a2d38;
          border-radius: 12px;
          padding: 32px 28px 28px;
          width: 100%;
          max-width: 460px;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 8px;
        }

        .pgm-title {
          color: #fff;
          font-family: 'Montserrat', sans-serif;
          font-size: 20px;
          font-weight: 700;
          margin: 0;
        }

        .pgm-sub {
          color: #6b6e80;
          font-family: 'Montserrat', sans-serif;
          font-size: 13px;
          font-weight: 500;
          margin: 0 0 16px;
        }

        .pgm-cards {
          display: flex;
          gap: 12px;
          width: 100%;
        }

        .pgm-card {
          flex: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 12px;
          padding: 24px 16px;
          background: #13151c;
          border: 1px solid #2a2d38;
          border-radius: 10px;
          cursor: pointer;
          transition: border-color 0.15s, background 0.15s;
        }

        .pgm-card:hover {
          border-color: #444752;
          background: #1a1d27;
        }

        .pgm-card:active {
          background: #13151c;
        }

        .pgm-logo {
          width: 52px;
          height: 52px;
          object-fit: contain;
        }

        .pgm-name {
          color: #fff;
          font-family: 'Montserrat', sans-serif;
          font-size: 13px;
          font-weight: 600;
          text-align: center;
          line-height: 1.3;
        }

        @media (max-width: 400px) {
          .pgm-cards {
            flex-direction: column;
          }
        }
      `}</style>
    </div>
  );
}

export default PickGameModal;
