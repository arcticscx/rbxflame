import { createSignal, For, Show, onMount } from 'solid-js';
import { useSearchParams } from '@solidjs/router';
import CryptoDeposit from './crypto';
import SABDeposit from './sab';
import SDDeposit from './sd';
import CardDeposit from './card';
import { useGame } from '../../contexts/gamecontext';

const METHODS = [
  {
    name: 'SAB',
    displayName: 'Steal A Brainrot',
    img: '/assets/icons/sablogo.png',
    tab: 'in-game',
    color: '#9c27b0',
  },
  {
    name: 'SD',
    displayName: 'Sniper Duels',
    img: '/assets/icons/sdlogo.png',
    tab: 'in-game',
    color: '#de5519',
  },
  {
    name: 'CARD',
    displayName: 'Card Deposit',
    img: '/assets/icons/card.png',
    tab: 'fiat',
    color: '#10b981',
  },
  {
    name: 'BITCOIN',
    displayName: 'Bitcoin',
    img: '/assets/icons/cryptos/BTC.png',
    tab: 'crypto',
    color: '#f7931a',
  },
  {
    name: 'ETHEREUM',
    displayName: 'Ethereum',
    img: '/assets/icons/cryptos/ETH.png',
    tab: 'crypto',
    color: '#627eea',
  },
  {
    name: 'LITECOIN',
    displayName: 'Litecoin',
    img: '/assets/icons/cryptos/LTC.png',
    tab: 'crypto',
    color: '#345d9d',
  },
  {
    name: 'USDC',
    displayName: 'USD Coin',
    img: '/assets/icons/cryptos/USDC.png',
    tab: 'crypto',
    color: '#2775ca',
  },
  {
    name: 'USDT',
    displayName: 'Tether',
    img: '/assets/icons/cryptos/USDT.png',
    tab: 'crypto',
    color: '#26a17b',
  },
  {
    name: 'DOGECOIN',
    displayName: 'Dogecoin',
    img: '/assets/icons/cryptos/DOGE.png',
    tab: 'crypto',
    color: '#c2a633',
  },
  {
    name: 'SOLANA',
    displayName: 'Solana',
    img: '/assets/icons/cryptos/SOL.png',
    tab: 'crypto',
    color: '#14f195',
  },
  {
    name: 'TRON',
    displayName: 'Tron',
    img: '/assets/icons/cryptos/TRON.png',
    tab: 'crypto',
    color: '#ff060a',
  },
  {
    name: 'MONERO',
    displayName: 'Monero',
    img: '/assets/icons/cryptos/XMR.png',
    tab: 'crypto',
    color: '#ff6600',
  },
];

function DepositModal(props) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [tab, setTab] = createSignal('all');
  const [selectedType, setSelectedType] = createSignal(null);
  const [game] = useGame();

  // Auto-select SAB if specified in props
  onMount(() => {
    if (props.initialType === 'sab') {
      setSelectedType('sab');
      setTab('in-game');
    }
  });

  function switchTabs(newTab) {
    setSelectedType(null);
    setTab(newTab);
  }

  function changeType(name) {
    const lowerName = name.toLowerCase();
    setSelectedType(lowerName);
    // Set search params when SAB is selected
    if (lowerName === 'sab') {
      setSearchParams({ modal: 'sab' });
    }
  }

  function handleBackToMethods() {
    setSelectedType(null);
    // Clear search params when going back
    if (searchParams.modal === 'sab') {
      setSearchParams({ modal: undefined });
    }
  }

  const depositComponent = {
    sab: () => <SABDeposit type="deposit" onClose={handleBackToMethods} />,
    sd: () => <SDDeposit type="deposit" onClose={handleBackToMethods} />,
    card: () => <CardDeposit />,
    bitcoin: () => (
      <CryptoDeposit currency="BTC" img="/assets/icons/cryptos/BTC.png" />
    ),
    ethereum: () => (
      <CryptoDeposit currency="ETH" img="/assets/icons/cryptos/ETH.png" />
    ),
    litecoin: () => (
      <CryptoDeposit currency="LTC" img="/assets/icons/cryptos/LTC.png" />
    ),
    usdc: () => (
      <CryptoDeposit currency="USDC" img="/assets/icons/cryptos/USDC.png" />
    ),
    usdt: () => (
      <CryptoDeposit currency="USDT" img="/assets/icons/cryptos/USDT.png" />
    ),
    dogecoin: () => (
      <CryptoDeposit currency="DOGE" img="/assets/icons/cryptos/DOGE.png" />
    ),
    solana: () => (
      <CryptoDeposit currency="SOL" img="/assets/icons/cryptos/SOL.png" />
    ),
    tron: () => (
      <CryptoDeposit currency="TRX" img="/assets/icons/cryptos/TRON.png" />
    ),
    monero: () => (
      <CryptoDeposit currency="XMR" img="/assets/icons/cryptos/XMR.png" />
    ),
  };

  return (
    <>
      <div class="modal" onClick={() => props.close()}>
        <div class="deposit-modal" onClick={(e) => e.stopPropagation()}>
          <div class="header">
            <p class="title">Deposit Funds</p>
            <button class="close" onClick={() => props.close()}>
              ✕
            </button>
          </div>

          <div class="body">
            <Show when={!selectedType()}>
              <div class="tab-nav">
                <button
                  class={'tab-btn' + (tab() === 'all' ? ' active' : '')}
                  onClick={() => switchTabs('all')}
                >
                  All Methods
                </button>
                <button
                  class={'tab-btn' + (tab() === 'in-game' ? ' active' : '')}
                  onClick={() => switchTabs('in-game')}
                >
                  In-Game
                </button>
                <button
                  class={'tab-btn' + (tab() === 'crypto' ? ' active' : '')}
                  onClick={() => switchTabs('crypto')}
                >
                  Crypto
                </button>
                <button
                  class={'tab-btn' + (tab() === 'fiat' ? ' active' : '')}
                  onClick={() => switchTabs('fiat')}
                >
                  Fiat
                </button>
              </div>

              <div class="methods-grid">
                <For
                  each={METHODS?.filter((method) => {
                    // Filter by tab
                    if (tab() !== 'all' && method.tab !== tab()) return false;

                    // Hide SAB for non-SAB games
                    if (method.name === 'SAB' && game() !== 'sab') return false;

                    // Hide SD for non-SD games
                    if (method.name === 'SD' && game() !== 'sd') return false;

                    return true;
                  })}
                >
                  {(method) => (
                    <div
                      class={`method-card ${method.name === 'SAB' ? 'sab-card' : ''} ${method.name === 'SD' ? 'sd-card' : ''}`}
                      onClick={() => changeType(method.name)}
                    >
                      <div
                        class={`method-icon ${method.name === 'SAB' ? 'sab-icon' : ''} ${method.name === 'SD' ? 'sd-icon' : ''}`}
                      >
                        <img src={method.img} alt={method.displayName} />
                      </div>
                      <div class="method-info">
                        <h3>{method.displayName}</h3>
                        <span class="method-badge">
                          {method.tab.replace('-', ' ')}
                        </span>
                      </div>
                    </div>
                  )}
                </For>
              </div>
            </Show>

            <Show when={selectedType()}>
              <div class="deposit-content">
                <button class="back-btn" onClick={handleBackToMethods}>
                  ← Back to methods
                </button>
                {depositComponent[selectedType()]?.()}
              </div>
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
          backdrop-filter: blur(5px);
          background: rgba(0, 0, 0, 0.4);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1000;
        }

        .deposit-modal {
          max-width: 900px;
          width: 90%;
          height: fit-content;
          min-height: 340px;
          max-height: 90vh;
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
          font-weight: 300;
        }

        .close:hover {
          background-color: rgba(154, 160, 193, 0.1);
          color: #ffffff;
        }

        .body {
          flex: 1;
          overflow: auto;
          padding: 24px;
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

        .body::-webkit-scrollbar-thumb:hover {
          background: #404559;
        }

        .tab-nav {
          display: flex;
          gap: 8px;
          margin-bottom: 20px;
        }

        .tab-btn {
          flex: 1;
          padding: 12px 16px;
          background: #1f2229;
          border: 1px solid #2a2d38;
          border-radius: 8px;
          color: #737985;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s;
          font-family: 'Montserrat', sans-serif;
        }

        .tab-btn:hover {
          background: #23262d;
          color: #ffffff;
          border-color: #34373e;
        }

        .tab-btn.active {
          background: rgba(var(--primary-color-rgb), 0.15);
          border-color: var(--primary-color);
          color: var(--primary-color);
        }

        .methods-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
          gap: 12px;
        }

        .method-card {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 16px;
          background: #1f2229;
          border: 1px solid #2a2d38;
          border-radius: 8px;
          cursor: pointer;
          transition: all 0.2s;
        }

        .method-card:hover {
          background: #23262d;
          border-color: #34373e;
          transform: translateY(-2px);
        }

        .method-icon {
          width: 48px;
          height: 48px;
          border-radius: 8px;
          background: rgba(0, 0, 0, 0.3);
          border: 1px solid #2a2d38;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .method-icon img {
          width: 32px;
          height: 32px;
          object-fit: contain;
        }

        .sab-icon img,
        .sd-icon img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          border-radius: 8px;
        }

        .method-info {
          flex: 1;
        }

        .method-info h3 {
          margin: 0 0 4px;
          font-size: 15px;
          font-weight: 600;
          color: #ffffff;
          font-family: 'Montserrat', sans-serif;
        }

        .method-badge {
          display: inline-block;
          padding: 2px 8px;
          background: rgba(var(--primary-color-rgb), 0.15);
          color: var(--primary-color);
          font-size: 11px;
          font-weight: 600;
          border-radius: 4px;
          text-transform: uppercase;
          font-family: 'Montserrat', sans-serif;
        }

        .back-btn {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 10px 16px;
          background: #1f2229;
          border: 1px solid #2a2d38;
          border-radius: 8px;
          color: #b8bcc8;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s;
          margin-bottom: 20px;
          font-family: 'Montserrat', sans-serif;
        }

        .back-btn:hover {
          background: #23262d;
          color: #ffffff;
          border-color: #34373e;
        }

        .deposit-content {
          animation: fadeIn 0.3s ease;
        }

        @keyframes fadeIn {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }

        @media (max-width: 768px) {
          .deposit-modal {
            width: 95%;
          }

          .body {
            padding: 16px;
          }

          .methods-grid {
            grid-template-columns: 1fr;
          }
        }

        @media (max-width: 480px) {
          .deposit-modal {
            width: 100%;
            max-width: 100%;
            border-radius: 0;
          }

          .body {
            padding: 12px;
          }

          .tab-nav {
            flex-wrap: wrap;
          }

          .tab-btn {
            font-size: 13px;
            padding: 10px 12px;
          }
        }
      `}</style>
    </>
  );
}

export default DepositModal;
