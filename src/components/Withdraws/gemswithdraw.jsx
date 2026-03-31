import { createSignal, Show, For, onMount, onCleanup } from 'solid-js';
import { useUser } from '../../contexts/usercontextprovider';
import { authedAPI, createNotification } from '../../util/api';
import Loader from '../Loader/loader';
import { useWebsocket } from '../../contexts/socketprovider';

const MIN_WITHDRAW = 10;

function GemsWithdrawModal(props) {
  const [user] = useUser();
  const [bots, setBots] = createSignal([]);
  const [botsLoading, setBotsLoading] = createSignal(true);
  const [socket] = useWebsocket();

  // Step 0 = amount entry, Step 1 = join a bot
  const [step, setStep] = createSignal(0);
  const [amount, setAmount] = createSignal('');
  const [submitting, setSubmitting] = createSignal(false);
  const [pendingId, setPendingId] = createSignal(null);
  const [error, setError] = createSignal('');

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

  onMount(async () => {
    // Check if there's already a pending withdrawal
    const res = await authedAPI('/trading/gems-withdraw/pending', 'GET', null);
    if (res?.pending) {
      setPendingId(res.pending.id);
      setStep(1);
    }

    fetchBots();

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
        if (socket()) socket().off('botStatusUpdate', handleBotStatusUpdate);
      });
    }

    const interval = setInterval(fetchBots, 30000);
    onCleanup(() => clearInterval(interval));
  });

  const handleWithdraw = async () => {
    setError('');
    const parsed = parseInt(amount(), 10);
    if (!parsed || parsed < MIN_WITHDRAW) {
      return setError(`Minimum withdrawal is ${MIN_WITHDRAW} gems`);
    }
    if (parsed > (user()?.sd_gems || 0)) {
      return setError('Insufficient gems balance');
    }

    setSubmitting(true);
    const res = await authedAPI('/trading/gems-withdraw', 'POST', {
      amount: parsed,
    });
    setSubmitting(false);

    if (res?.error) return setError(res.error);

    setPendingId(res.withdrawalId);
    setStep(1);
    createNotification(
      'success',
      'Withdrawal request created! Join a bot to receive your gems.'
    );
  };

  const cancelWithdrawal = async () => {
    if (!pendingId()) return;
    const res = await authedAPI(
      `/trading/gems-withdraw/${pendingId()}`,
      'DELETE',
      null
    );
    if (res?.success) {
      setPendingId(null);
      setStep(0);
      setAmount('');
      createNotification('success', 'Withdrawal cancelled and gems refunded.');
    }
  };

  const joinPrivateServer = (bot) => {
    if (bot.privateServerUrl) {
      window.open(bot.privateServerUrl, '_blank');
    }
  };

  const balance = () => user()?.sd_gems || 0;

  return (
    <>
      <div class="modal fadein" onClick={() => props.close()}>
        <div class="gems-modal" onClick={(e) => e.stopPropagation()}>
          <div class="header">
            <p class="title">Withdraw SD Gems</p>
            <button class="close" onClick={() => props.close()}>
              ✕
            </button>
          </div>

          <div class="body">
            <div class="balance-bar">
              <span class="balance-label">Your Gems Balance</span>
              <div class="balance-value">
                <img src="/assets/icons/gem.svg" height="18" alt="gem" />
                <span>{balance().toLocaleString()}</span>
              </div>
            </div>

            {/* STEP 0 — amount entry */}
            <Show when={step() === 0}>
              <div class="withdraw-form">
                <p class="form-label">
                  Amount to withdraw{' '}
                  <span class="min-notice">(min {MIN_WITHDRAW})</span>
                </p>
                <div class="amount-row">
                  <input
                    type="number"
                    class="amount-input"
                    placeholder={`Min ${MIN_WITHDRAW} gems`}
                    min={MIN_WITHDRAW}
                    max={balance()}
                    value={amount()}
                    onInput={(e) => setAmount(e.target.value)}
                  />
                  <button
                    class="max-btn"
                    onClick={() => setAmount(String(balance()))}
                  >
                    MAX
                  </button>
                </div>
                <Show when={error()}>
                  <p class="error-msg">{error()}</p>
                </Show>
                <button
                  class="withdraw-btn"
                  disabled={
                    submitting() ||
                    !amount() ||
                    parseInt(amount()) < MIN_WITHDRAW
                  }
                  onClick={handleWithdraw}
                >
                  {submitting() ? 'Processing...' : 'Withdraw'}
                </button>
              </div>
            </Show>

            {/* STEP 1 — join a bot */}
            <Show when={step() === 1}>
              <div class="step-info">
                <div>
                  <p class="step-info-title">Withdrawal Pending</p>
                  <p class="step-info-sub">
                    Join any online SD bot below to receive your gems in-game
                    via trade.
                  </p>
                </div>
              </div>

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
                      <p>
                        No bots available right now. Please try again shortly.
                      </p>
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
            </Show>
          </div>
        </div>
      </div>

      <style jsx>{`
        .modal {
          position: fixed;
          top: 0;
          left: 0;
          width: 100vw;
          height: 100vh;
          background: rgba(0, 0, 0, 0.4);
          backdrop-filter: blur(5px);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1000;
        }

        .gems-modal {
          max-width: 700px;
          width: 90%;
          height: fit-content;
          min-height: 340px;
          max-height: 85vh;
          background: #191c25;
          border: 1px solid #34373e;
          display: flex;
          flex-direction: column;
          border-radius: 12px;
          overflow: hidden;
          animation: bounceIn 0.4s cubic-bezier(0.25, 0.46, 0.45, 0.94);
          box-shadow: 0 20px 40px rgba(0, 0, 0, 0.5);
        }

        @keyframes bounceIn {
          0% {
            transform: scale(0.5);
            opacity: 0;
          }
          60% {
            transform: scale(1.02);
            opacity: 1;
          }
          80% {
            transform: scale(0.98);
          }
          100% {
            transform: scale(1);
            opacity: 1;
          }
        }

        .header {
          width: 100%;
          min-height: 70px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0 24px;
          background: #191c25;
          border-bottom: 1px solid #2a2d38;
        }

        .title {
          color: #ffffff;
          font-family: 'Montserrat', sans-serif;
          font-size: 18px;
          font-weight: 600;
          margin: 0;
        }

        .close {
          background: none;
          border: none;
          color: #b8bcc8;
          cursor: pointer;
          font-size: 18px;
          width: 28px;
          height: 28px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 6px;
          transition: all 0.2s;
        }

        .close:hover {
          background-color: rgba(154, 160, 193, 0.1);
          color: #ffffff;
        }

        .body {
          flex: 1;
          overflow-y: auto;
          padding: 24px;
          display: flex;
          flex-direction: column;
          gap: 20px;
        }

        .body::-webkit-scrollbar {
          width: 8px;
        }
        .body::-webkit-scrollbar-track {
          background: #1f2229;
        }
        .body::-webkit-scrollbar-thumb {
          background: #34373e;
          border-radius: 4px;
        }

        .balance-bar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 14px 18px;
          background: #1f2229;
          border: 1px solid #2a2d38;
          border-radius: 10px;
        }

        .balance-label {
          font-size: 13px;
          font-weight: 600;
          color: #b8bcc8;
        }

        .balance-value {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 16px;
          font-weight: 700;
          color: #ffffff;
        }

        .loading-container {
          display: flex;
          justify-content: center;
          align-items: center;
          padding: 40px 20px;
        }

        .no-bots {
          text-align: center;
          padding: 40px 20px;
          color: #737985;
        }

        .withdraw-form {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .form-label {
          color: #b8bcc8;
          font-size: 13px;
          font-weight: 600;
          margin: 0;
        }

        .min-notice {
          color: #737985;
          font-weight: 400;
        }

        .amount-row {
          display: flex;
          gap: 8px;
        }

        .amount-input {
          flex: 1;
          background: #1f2229;
          border: 1px solid #2a2d38;
          border-radius: 8px;
          padding: 12px 16px;
          color: #ffffff;
          font-family: 'Montserrat', sans-serif;
          font-size: 15px;
          font-weight: 600;
          outline: none;
          transition: border-color 0.2s;
        }

        .amount-input:focus {
          border-color: #34373e;
        }

        .amount-input::placeholder {
          color: #737985;
          font-weight: 400;
        }

        /* hide number arrows */
        .amount-input::-webkit-outer-spin-button,
        .amount-input::-webkit-inner-spin-button {
          -webkit-appearance: none;
          margin: 0;
        }

        .max-btn {
          padding: 0 16px;
          background: #2a2d38;
          border: 1px solid #34373e;
          border-radius: 8px;
          color: #b8bcc8;
          font-family: 'Montserrat', sans-serif;
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.2s;
          white-space: nowrap;
        }

        .max-btn:hover {
          background: #34373e;
          color: #ffffff;
        }

        .error-msg {
          color: #ef4444;
          font-size: 12px;
          font-weight: 600;
          margin: 0;
        }

        .withdraw-btn {
          width: 100%;
          padding: 13px;
          background: #05b427;
          border: none;
          border-radius: 8px;
          color: #ffffff;
          font-family: 'Montserrat', sans-serif;
          font-size: 14px;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.2s;
        }

        .withdraw-btn:hover:not(:disabled) {
          transform: translateY(-2px);
          background: #06c92c;
        }

        .withdraw-btn:disabled {
          opacity: 0.45;
          cursor: not-allowed;
        }

        .step-info {
          display: flex;
          align-items: center;
          gap: 14px;
          padding: 14px 18px;
          background: rgba(222, 85, 25, 0.08);
          border: 1px solid rgba(222, 85, 25, 0.3);
          border-radius: 10px;
        }

        .step-info-title {
          color: #ff8c32;
          font-size: 14px;
          font-weight: 700;
          margin: 0 0 4px;
        }

        .step-info-sub {
          color: #9ca3af;
          font-size: 12px;
          margin: 0;
          line-height: 1.5;
        }

        .bots-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
          gap: 16px;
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
          justify-content: center;
          gap: 8px;
          font-size: 13px;
          color: #9ca3af;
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

        .join-btn {
          width: 100%;
          padding: 10px 20px;
          border: none;
          border-radius: 8px;
          font-size: 14px;
          font-weight: 600;
          font-family: 'Montserrat', sans-serif;
          cursor: pointer;
          transition: all 0.2s ease;
          background: #05b427;
          color: white;
        }

        .join-btn:hover:not(:disabled) {
          transform: translateY(-2px);
        }

        .join-btn:disabled {
          background: rgba(255, 255, 255, 0.1);
          color: #6b7280;
          cursor: not-allowed;
        }

        @media (max-width: 768px) {
          .bots-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </>
  );
}

export default GemsWithdrawModal;
