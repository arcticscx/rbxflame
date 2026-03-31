import {
  createSignal,
  createResource,
  Show,
  For,
  onMount,
  onCleanup,
  createEffect,
} from 'solid-js';
import { authedAPI } from '../../util/api';
import Loader from '../Loader/loader';
import { useWebsocket } from '../../contexts/socketprovider';

function SDDeposit(props) {
  const [bots, setBots] = createSignal([]);
  const [botsLoading, setBotsLoading] = createSignal(true);
  const [socket] = useWebsocket();
  const [showDisclaimerModal, setShowDisclaimerModal] = createSignal(false);
  const [dontShowDisclaimer, setDontShowDisclaimer] = createSignal(false);
  const [countdown, setCountdown] = createSignal(5);
  const [selectedBot, setSelectedBot] = createSignal(null);

  // Countdown timer for disclaimer confirmation
  createEffect(() => {
    if (showDisclaimerModal() && countdown() > 0) {
      const timer = setTimeout(() => {
        setCountdown(countdown() - 1);
      }, 1000);
      return () => clearTimeout(timer);
    } else if (!showDisclaimerModal()) {
      setCountdown(5); // Reset when modal closes
    }
  });

  // Fetch available SD bots
  const fetchBots = async () => {
    const res = await authedAPI(
      '/trading/items/bot-system/available-bots?game=SD',
      'GET',
      null
    );
    if (!res.error) {
      setBots(res.bots || []);
    }
    setBotsLoading(false);
  };

  // Socket.io listeners for real-time bot status updates
  onMount(() => {
    fetchBots();

    // Listen for bot status changes
    if (socket()) {
      const handleBotStatusUpdate = (data) => {
        setBots((prev) =>
          prev.map((bot) => {
            if (bot.robloxId === data.botId) {
              return {
                ...bot,
                status: data.status,
                isOnline: data.status === 'online',
                lastHeartbeat: new Date().toISOString(),
              };
            }
            return bot;
          })
        );
      };

      socket().on('botStatusUpdate', handleBotStatusUpdate);

      onCleanup(() => {
        if (socket()) {
          socket().off('botStatusUpdate', handleBotStatusUpdate);
        }
      });
    }

    // Poll for updates every 30 seconds
    const interval = setInterval(fetchBots, 30000);
    onCleanup(() => clearInterval(interval));
  });

  const joinPrivateServer = (bot) => {
    // Check if user has disabled the disclaimer modal
    const hideDisclaimer =
      localStorage.getItem('hideSDDepositDisclaimer') === 'true';
    if (hideDisclaimer) {
      if (bot.privateServerUrl) {
        window.open(bot.privateServerUrl, '_blank');
      }
    } else {
      setSelectedBot(bot);
      setShowDisclaimerModal(true);
    }
  };

  const confirmDisclaimer = () => {
    // Save preference if checkbox is checked
    if (dontShowDisclaimer()) {
      localStorage.setItem('hideSDDepositDisclaimer', 'true');
    }
    setShowDisclaimerModal(false);
    const bot = selectedBot();
    if (bot?.privateServerUrl) {
      window.open(bot.privateServerUrl, '_blank');
    }
  };

  return (
    <>
      <div class="sd-deposit-container">
        <Show when={botsLoading()}>
          <div class="loading-container">
            <Loader />
          </div>
        </Show>

        <Show when={!botsLoading()}>
          <Show
            when={bots().length > 0}
            fallback={
              <div class="no-bots">
                <p>No bots available at the moment. Please try again later.</p>
              </div>
            }
          >
            <div class="bots-grid">
              <For each={bots()}>
                {(bot) => (
                  <div class="bot-card">
                    <div class="bot-avatar">
                      <img
                        src={bot.image_url || '/assets/icons/anon.svg'}
                        alt={bot.name}
                      />
                    </div>

                    <div class="bot-info">
                      <h3 class="bot-name">{bot.name}</h3>
                      <p class="bot-status">
                        <span
                          class="dot"
                          classList={{ offline: !bot.isOnline }}
                        />
                        {bot.isOnline ? 'Online' : 'Offline'}
                      </p>
                    </div>

                    <button
                      class="join-btn"
                      onClick={() => joinPrivateServer(bot)}
                      disabled={!bot.isOnline || !bot.privateServerUrl}
                    >
                      {bot.isOnline ? 'Join Game' : 'Offline'}
                    </button>
                  </div>
                )}
              </For>
            </div>
          </Show>
        </Show>

        {/* Disclaimer Modal */}
        <Show when={showDisclaimerModal()}>
          <div
            class="modal-backdrop"
            onClick={() => setShowDisclaimerModal(false)}
          >
            <div class="disclaimer-modal" onClick={(e) => e.stopPropagation()}>
              <div class="modal-header">
                <p class="modal-title">Deposit Requirements</p>
                <button
                  class="modal-close"
                  onClick={() => setShowDisclaimerModal(false)}
                >
                  ✕
                </button>
              </div>
              <div class="disclaimer-intro">
                Please read these requirements carefully before depositing.
              </div>
              <div class="disclaimer-list">
                <div class="disclaimer-item">
                  <div class="disclaimer-number">1</div>
                  <div class="disclaimer-content">
                    <div class="disclaimer-title">
                      Collectible & Secret Rarity Skins Only
                    </div>
                    <div class="disclaimer-desc">
                      Only skins with Collectible or Secret rarity are accepted
                    </div>
                  </div>
                </div>
                <div class="disclaimer-item">
                  <div class="disclaimer-number">2</div>
                  <div class="disclaimer-content">
                    <div class="disclaimer-title">All Knives Accepted</div>
                    <div class="disclaimer-desc">
                      Any knife rarity can be deposited
                    </div>
                  </div>
                </div>
                <div class="disclaimer-item">
                  <div class="disclaimer-number">3</div>
                  <div class="disclaimer-content">
                    <div class="disclaimer-title">
                      Minimum 100 Gems Required
                    </div>
                    <div class="disclaimer-desc">
                      Your deposit must include at least 100 gems
                    </div>
                  </div>
                </div>
              </div>
              <div class="disclaimer-actions">
                <button
                  class="disclaimer-confirm-btn"
                  onClick={confirmDisclaimer}
                  disabled={countdown() > 0}
                >
                  {countdown() > 0
                    ? `Read Requirements (${countdown()}s)`
                    : 'I Understand'}
                </button>
                <label class="disclaimer-checkbox">
                  <input
                    type="checkbox"
                    checked={dontShowDisclaimer()}
                    onChange={(e) => setDontShowDisclaimer(e.target.checked)}
                  />
                  <span>Don't show this again</span>
                </label>
              </div>
            </div>
          </div>
        </Show>
      </div>

      <style jsx>{`
        .sd-deposit-container {
          padding: 20px;
          max-width: 900px;
          margin: 0 auto;
        }

        .loading-container {
          display: flex;
          justify-content: center;
          align-items: center;
          padding: 60px 20px;
        }

        .no-bots {
          text-align: center;
          padding: 40px 20px;
          color: #9ca3af;
        }

        .bots-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
          gap: 20px;
        }

        .bot-card {
          background: rgba(255, 255, 255, 0.03);
          border: 1px solid rgba(255, 255, 255, 0.08);
          border-radius: 12px;
          padding: 20px;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 15px;
          transition: all 0.2s ease;
        }

        .bot-card:hover {
          background: rgba(255, 255, 255, 0.05);
          border-color: rgba(255, 255, 255, 0.12);
          transform: translateY(-2px);
        }

        .bot-avatar {
          position: relative;
          width: 80px;
          height: 80px;
        }

        .bot-avatar img {
          width: 100%;
          height: 100%;
          border-radius: 50%;
          object-fit: cover;
          border: 2px solid rgba(255, 255, 255, 0.1);
        }

        .dot {
          position: relative;
          width: 8px;
          height: 8px;
          flex-shrink: 0;
        }

        .dot:before {
          content: '';
          position: relative;
          display: block;
          width: 200%;
          height: 200%;
          box-sizing: border-box;
          margin-left: -50%;
          margin-top: -50%;
          border-radius: 50%;
          background-color: #00d828;
          animation: pulse-ring 1.25s cubic-bezier(0.215, 0.61, 0.355, 1)
            infinite;
        }

        .dot:after {
          content: '';
          position: absolute;
          left: 0;
          top: 0;
          display: block;
          width: 100%;
          height: 100%;
          background-color: #00d828;
          border-radius: 50%;
          box-shadow: 0 0 8px rgba(0, 0, 0, 0.3);
          animation: pulse-dot 1.25s
            cubic-bezier(0.455, 0.03, 0.515, 0.955) -0.4s infinite;
        }

        .dot.offline {
          width: 4px;
          height: 4px;
        }

        .dot.offline:before,
        .dot.offline:after {
          background-color: #ef4444;
          animation: none;
          box-shadow: none;
          border-radius: 50%;
        }

        @keyframes pulse-ring {
          0% {
            transform: scale(0.33);
          }
          80%,
          100% {
            opacity: 0;
          }
        }

        @keyframes pulse-dot {
          0% {
            transform: scale(0.8);
          }
          50% {
            transform: scale(1);
          }
          100% {
            transform: scale(0.8);
          }
        }

        .bot-info {
          text-align: center;
          flex: 1;
        }

        .bot-name {
          font-size: 16px;
          font-weight: 600;
          color: #fff;
          margin-bottom: 5px;
        }

        .bot-status {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 13px;
          color: #9ca3af;
        }

        .join-btn {
          width: 100%;
          padding: 10px 20px;
          border: none;
          border-radius: 8px;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s ease;
          background: #05b427;
          color: white;
        }

        .join-btn:disabled {
          background: rgba(255, 255, 255, 0.1);
          color: #6b7280;
          cursor: not-allowed;
        }

        /* Disclaimer Modal */
        .modal-backdrop {
          position: fixed;
          top: 0;
          left: 0;
          width: 100vw;
          height: 100vh;
          background: rgba(0, 0, 0, 0.6);
          backdrop-filter: blur(8px);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 2000;
          animation: fadeIn 0.2s ease;
        }

        @keyframes fadeIn {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }

        @keyframes slideUp {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .disclaimer-modal {
          background: #191c25;
          border: 1px solid #2a2d38;
          border-radius: 12px;
          width: 90%;
          max-width: 520px;
          max-height: 80vh;
          overflow-y: auto;
          padding: 24px;
          animation: slideUp 0.3s cubic-bezier(0.25, 0.46, 0.45, 0.94);
          box-shadow: 0 20px 40px rgba(0, 0, 0, 0.5);
        }

        .modal-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 16px;
        }

        .modal-title {
          color: #ffffff;
          font-family: 'Montserrat', sans-serif;
          font-size: 18px;
          font-weight: 700;
          margin: 0;
        }

        .modal-close {
          background: none;
          border: none;
          color: #737985;
          font-size: 24px;
          cursor: pointer;
          padding: 0;
          width: 32px;
          height: 32px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 6px;
          transition: all 0.2s;
        }

        .modal-close:hover {
          background: #2a2d38;
          color: #ffffff;
        }

        .disclaimer-intro {
          color: #737985;
          font-family: 'Montserrat', sans-serif;
          font-size: 13px;
          margin: 0 0 12px 0;
          line-height: 1.5;
        }

        .disclaimer-list {
          display: flex;
          flex-direction: column;
          gap: 12px;
          margin-bottom: 24px;
        }

        .disclaimer-item {
          display: flex;
          gap: 14px;
          padding: 16px;
          background: #1f2229;
          border: 1px solid #2a2d38;
          border-radius: 8px;
          transition: all 0.2s;
        }

        .disclaimer-item:hover {
          background: #23262d;
          border-color: #34373e;
        }

        .disclaimer-number {
          width: 28px;
          height: 28px;
          border-radius: 6px;
          background: #2a2d38;
          color: #ffffff;
          display: flex;
          align-items: center;
          justify-content: center;
          font-family: 'Montserrat', sans-serif;
          font-size: 13px;
          font-weight: 700;
          flex-shrink: 0;
        }

        .disclaimer-content {
          flex: 1;
        }

        .disclaimer-title {
          color: #ffffff;
          font-family: 'Montserrat', sans-serif;
          font-size: 13px;
          font-weight: 700;
          margin-bottom: 4px;
        }

        .disclaimer-desc {
          color: #737985;
          font-family: 'Montserrat', sans-serif;
          font-size: 12px;
          margin: 0;
        }

        .disclaimer-actions {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .disclaimer-confirm-btn {
          width: 100%;
          padding: 14px;
          background: #05b427;
          border: none;
          border-radius: 8px;
          color: #ffffff;
          font-family: 'Montserrat', sans-serif;
          font-size: 13px;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.2s;
        }

        .disclaimer-confirm-btn:hover:not(:disabled) {
          transform: translateY(-2px);
        }

        .disclaimer-confirm-btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
          background: #2a2d38;
        }

        .disclaimer-checkbox {
          display: flex;
          align-items: center;
          gap: 10px;
          cursor: pointer;
          user-select: none;
          justify-content: center;
          color: #a8adb8;
          font-size: 13px;
          font-family: 'Montserrat', sans-serif;
          transition: color 0.2s;
        }

        .disclaimer-checkbox input[type='checkbox'] {
          appearance: none;
          -webkit-appearance: none;
          width: 19px;
          height: 19px;
          background: #22252d;
          border: 1px solid #34373e;
          border-radius: 3px;
          cursor: pointer;
          position: relative;
          transition: all 0.3s;
          flex-shrink: 0;
        }

        .disclaimer-checkbox input[type='checkbox']:checked {
          background: rgba(34, 197, 94, 0.15);
          border: 1px solid #22c55e;
        }

        .disclaimer-checkbox input[type='checkbox']:checked::after {
          content: '';
          position: absolute;
          left: 50%;
          top: 50%;
          transform: translate(-50%, -50%);
          width: 9px;
          height: 7px;
          background-image: url("data:image/svg+xml,%3Csvg width='9' height='7' viewBox='0 0 9 7' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M3.44629 6.86513C3.36035 6.95167 3.24317 7 3.12139 7C2.99962 7 2.88244 6.95167 2.7965 6.86513L0.201966 4.26582C-0.0673219 3.99609-0.0673219 3.5588 0.201966 3.28953L0.526857 2.9641C0.796145 2.69436 1.23224 2.69436 1.50153 2.9641L3.12139 4.58665L7.49847 0.202302C7.76776-0.0674338 8.20431-0.0674338 8.47314 0.202302L8.79803 0.527733C9.06732 0.797469 9.06732 1.23475 8.79803 1.50403L3.44629 6.86513Z' fill='%2322c55e'/%3E%3C/svg%3E");
          background-repeat: no-repeat;
          background-position: center;
        }

        .disclaimer-checkbox:hover {
          color: #ffffff;
        }

        @media (max-width: 768px) {
          .bots-grid {
            grid-template-columns: 1fr;
          }

          .sd-deposit-container {
            padding: 15px;
          }

          .disclaimer-modal {
            width: 95%;
            padding: 20px;
          }
        }
      `}</style>
    </>
  );
}

export default SDDeposit;
