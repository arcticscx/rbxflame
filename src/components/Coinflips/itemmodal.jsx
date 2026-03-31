import { createSignal, onMount, Show } from 'solid-js';
import { useSearchParams } from '@solidjs/router';
import { authedAPI } from '../../util/api';
import { getRarity } from '../../util/rarity.jsx';

function ItemModal() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [itemData, setItemData] = createSignal(null);
  const [loading, setLoading] = createSignal(true);
  const [chartData, setChartData] = createSignal(null);

  function close() {
    setSearchParams({ itemModal: null });
  }

  function formatNumber(number) {
    if (typeof number !== 'number' || isNaN(Number(number))) {
      return '0';
    }

    if (Math.abs(number) < 1000) {
      return number.toLocaleString();
    } else if (Math.abs(number) < 1000000) {
      return (number / 1000).toFixed(1) + 'k';
    } else if (Math.abs(number) < 1000000000) {
      return (number / 1000000).toFixed(1) + 'm';
    } else {
      return (number / 1000000000).toFixed(1) + 'b';
    }
  }

  onMount(async () => {
    const gameName = searchParams.itemModal;
    if (!gameName) return;

    try {
      const response = await authedAPI(
        `/coinflip/item-stats?game_name=${encodeURIComponent(gameName)}`,
        'GET',
        null,
        false
      );
      if (response.success) {
        setItemData(response.data);
        setChartData(response.chartData);
      }
    } catch (error) {
      console.error('Failed to fetch item data:', error);
    } finally {
      setLoading(false);
    }
  });

  return (
    <>
      <div class="modal" onClick={close}>
        <div class="modal-box" onClick={(e) => e.stopPropagation()}>
          <div class="modal-header">
            <h3>Item Statistics</h3>
            <button class="close-button" onClick={close}>
              ×
            </button>
          </div>

          <Show
            when={!loading()}
            fallback={
              <div class="modal-body">
                <div class="loading-spinner">Loading...</div>
              </div>
            }
          >
            <Show when={itemData()}>
              <div class="modal-body">
                {/* Item Info Section */}
                <div
                  class={`item-display ${getRarity(itemData().value, itemData().game)}`}
                >
                  <div class="item-image-container">
                    <img
                      src={itemData().image_url}
                      alt={itemData().name}
                      class="item-image"
                      style={{
                        height:
                          itemData().game.toLowerCase() === 'dahood'
                            ? '60px'
                            : '80px',
                      }}
                    />
                  </div>
                </div>

                <div class="item-info">
                  <h4 class="item-name">{itemData().name}</h4>
                  <div class="item-game">{itemData().game}</div>
                  <div class="item-value">
                    <img src="/assets/icons/coin.svg" height="16" alt="coin" />
                    <span>{formatNumber(itemData().value)}</span>
                  </div>
                </div>

                {/* Stats Section */}
                <div class="stats-section">
                  <div class="stat-card">
                    <div class="stat-label">Total Bets</div>
                    <div class="stat-value">{itemData().totalBets || 0}</div>
                  </div>
                  <div class="stat-card">
                    <div class="stat-label">Total Volume</div>
                    <div class="stat-value">
                      <img
                        src="/assets/icons/coin.svg"
                        height="14"
                        alt="coin"
                      />
                      {formatNumber(itemData().totalVolume || 0)}
                    </div>
                  </div>
                  <div class="stat-card">
                    <div class="stat-label">Times Won</div>
                    <div class="stat-value green">
                      {itemData().timesWon || 0}
                    </div>
                  </div>
                  <div class="stat-card">
                    <div class="stat-label">Times Lost</div>
                    <div class="stat-value red">
                      {itemData().timesLost || 0}
                    </div>
                  </div>
                </div>

                {/* Chart Section */}
                <Show when={chartData() && chartData().length > 0}>
                  <div class="chart-section">
                    <h5 class="chart-title">Betting Volume (Last 7 Days)</h5>
                    <div class="chart-container">
                      <div class="chart-bars">
                        {chartData().map((day, index) => {
                          const maxVolume = Math.max(
                            ...chartData().map((d) => d.volume),
                            1
                          );
                          const height = (day.volume / maxVolume) * 100;
                          return (
                            <div class="chart-bar-wrapper" key={index}>
                              <div
                                class="chart-bar"
                                style={{ height: `${height}%` }}
                                title={`${day.date}: ${formatNumber(day.volume)}`}
                              >
                                <span class="bar-value">
                                  {formatNumber(day.volume)}
                                </span>
                              </div>
                              <div class="chart-label">{day.date}</div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </Show>
              </div>
            </Show>
          </Show>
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

        .modal-box {
          width: 100%;
          max-width: 450px;
          background: #191c25;
          border: 1px solid #34373e;
          border-radius: 12px;
          color: #fff;
          display: flex;
          flex-direction: column;
          box-shadow: 0 20px 40px rgba(0, 0, 0, 0.5);
          position: relative;
          animation: bounceIn 0.4s cubic-bezier(0.25, 0.46, 0.45, 0.94);
          max-height: 85vh;
          overflow-y: auto;
        }

        .modal-box::-webkit-scrollbar {
          width: 8px;
        }

        .modal-box::-webkit-scrollbar-track {
          background: #1f2229;
          border-radius: 0 12px 12px 0;
        }

        .modal-box::-webkit-scrollbar-thumb {
          background: #34373e;
          border-radius: 4px;
        }

        .modal-box::-webkit-scrollbar-thumb:hover {
          background: #404559;
        }

        .modal-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 16px 20px;
          border-bottom: 1px solid #404559;
        }

        .modal-header h3 {
          margin: 0;
          color: #ffffff;
          font-size: 18px;
          font-weight: 600;
          font-family: 'Montserrat', sans-serif;
        }

        .close-button {
          background: none;
          border: none;
          color: #b8bcc8;
          cursor: pointer;
          font-size: 24px;
          width: 28px;
          height: 28px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 4px;
          transition: background-color 0.2s;
        }

        .close-button:hover {
          background-color: rgba(154, 160, 193, 0.1);
        }

        .modal-body {
          padding: 16px 20px 20px 20px;
          display: flex;
          flex-direction: column;
          gap: 14px;
        }

        .loading-spinner {
          text-align: center;
          color: #b8bcc8;
          padding: 40px;
          font-size: 14px;
        }

        .item-display {
          background: #1f2229;
          border: 2px solid #2a2d38;
          border-radius: 10px;
          padding: 16px;
          display: flex;
          align-items: center;
          justify-content: center;
          position: relative;
          overflow: hidden;
        }

        .item-display.gray {
          border-color: rgba(169, 181, 210, 0.5);
          box-shadow: inset 0 0 40px rgba(169, 181, 210, 0.1);
        }

        .item-display.blue-col {
          border-color: rgba(0, 119, 219, 0.6);
          box-shadow: inset 0 0 40px rgba(0, 119, 219, 0.15);
        }

        .item-display.pink {
          border-color: rgba(220, 95, 222, 0.6);
          box-shadow: inset 0 0 40px rgba(220, 95, 222, 0.15);
        }

        .item-display.red {
          border-color: rgba(248, 35, 35, 0.6);
          box-shadow: inset 0 0 40px rgba(248, 35, 35, 0.15);
        }

        .item-display.gold {
          border-color: rgba(255, 153, 1, 0.7);
          box-shadow: inset 0 0 40px rgba(255, 153, 1, 0.2);
        }

        .item-image-container {
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .item-image {
          max-width: 100%;
          object-fit: contain;
        }

        .item-info {
          text-align: center;
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .item-name {
          margin: 0;
          color: #ffffff;
          font-size: 17px;
          font-weight: 700;
          font-family: 'Montserrat', sans-serif;
        }

        .item-game {
          color: #b8bcc8;
          font-size: 12px;
          font-weight: 500;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }

        .item-value {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 5px;
          margin-top: 2px;
        }

        .item-value span {
          color: #05b427;
          font-size: 16px;
          font-weight: 700;
          font-family: 'Montserrat', sans-serif;
        }

        .stats-section {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 10px;
        }

        .stat-card {
          background: #1f2229;
          border: 1px solid #2a2d38;
          border-radius: 8px;
          padding: 12px;
          display: flex;
          flex-direction: column;
          gap: 6px;
          text-align: center;
        }

        .stat-label {
          color: #b8bcc8;
          font-size: 11px;
          font-weight: 500;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }

        .stat-value {
          color: #ffffff;
          font-size: 18px;
          font-weight: 700;
          font-family: 'Montserrat', sans-serif;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 5px;
        }

        .stat-value.green {
          color: #22c55e;
        }

        .stat-value.red {
          color: #ff4343;
        }

        .chart-section {
          background: #1f2229;
          border: 1px solid #2a2d38;
          border-radius: 8px;
          padding: 14px;
        }

        .chart-title {
          margin: 0 0 12px 0;
          color: #ffffff;
          font-size: 13px;
          font-weight: 600;
          font-family: 'Montserrat', sans-serif;
        }

        .chart-container {
          height: 140px;
          display: flex;
          align-items: flex-end;
        }

        .chart-bars {
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
          width: 100%;
          height: 100%;
          gap: 8px;
        }

        .chart-bar-wrapper {
          flex: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 8px;
          height: 100%;
        }

        .chart-bar {
          width: 100%;
          background: linear-gradient(180deg, #05b427 0%, #048a1e 100%);
          border-radius: 4px 4px 0 0;
          position: relative;
          min-height: 4px;
          transition: all 0.3s ease;
          cursor: pointer;
          display: flex;
          align-items: flex-start;
          justify-content: center;
          padding-top: 4px;
        }

        .chart-bar:hover {
          opacity: 0.8;
        }

        .bar-value {
          font-size: 10px;
          font-weight: 600;
          color: white;
          text-shadow: 0 1px 2px rgba(0, 0, 0, 0.5);
          display: none;
        }

        .chart-bar:hover .bar-value {
          display: block;
        }

        .chart-label {
          color: #737985;
          font-size: 10px;
          font-weight: 500;
          text-align: center;
          margin-top: auto;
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

        @media (max-width: 768px) {
          .modal-box {
            max-width: 95%;
            max-height: 95vh;
          }

          .stats-section {
            grid-template-columns: 1fr;
          }

          .chart-label {
            font-size: 9px;
          }
        }
      `}</style>
    </>
  );
}

export default ItemModal;
