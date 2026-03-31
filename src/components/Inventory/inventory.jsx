import {
  createResource,
  createSignal,
  createEffect,
  For,
  Show,
} from 'solid-js';
import { getCents } from '../../util/balance';
import { useUser } from '../../contexts/usercontextprovider';
import { authedAPI, createNotification } from '../../util/api';
import SquareItem from '../Items/squareitem';
import Loader from '../Loader/loader';

function Inventory(props) {
  const [rate, setRate] = createSignal({ SAB: 0.5 });
  const [sliderValue, setSliderValue] = createSignal(rate().SAB);
  let rateUpdateTimeout = null;
  const [items, { mutate }] = createResource(
    () => props?.refetch?.toString(),
    fetchInventory
  );
  const [selectedItems, setSelectedItems] = createSignal([]);
  const [searchQuery, setSearchQuery] = createSignal('');

  function getCurrentRate(game) {
    return rate().SAB / 1000;
  }

  function toggleItemSelection(item) {
    setSelectedItems((prevSelectedItems) => {
      const isAlreadySelected = prevSelectedItems.some(
        (selectedItem) => selectedItem.itemId === item.itemId
      );

      if (isAlreadySelected) {
        return prevSelectedItems.filter(
          (selectedItem) => selectedItem.itemId !== item.itemId
        );
      }

      if (prevSelectedItems.length >= 20) {
        createNotification('error', 'You can only select up to 20 items.');
        return prevSelectedItems;
      }

      const isSameGame = prevSelectedItems.every(
        (selectedItem) => selectedItem.game === item.game
      );

      if (!isSameGame && prevSelectedItems.length > 0) {
        createNotification(
          'error',
          "You can't select items for different games!"
        );
        return prevSelectedItems;
      }

      return [...prevSelectedItems, item];
    });
  }

  function calculateTotalValue() {
    return selectedItems().reduce((total, item) => total + item.value, 0);
  }

  function getTotalAmount() {
    const items = selectedItems();
    if (!items.length) return { coins: 0 };

    const game = items[0].game;
    const rateValue = getCurrentRate(game);
    return {
      coins: calculateTotalValue() * rateValue,
    };
  }

  async function fetchInventory() {
    try {
      let res = await authedAPI('/user/inventory', 'GET', null);
      if (!res || !Array.isArray(res)) return mutate(null);
      return mutate(res);
    } catch (e) {
      console.log(e);
      return mutate([]);
    }
  }

  fetchInventory();

  const filteredItems = () => {
    const query = searchQuery().toLowerCase();
    return items()
      ?.filter((item) => {
        if (!query) return true;
        const nameMatches = item.game_name?.toLowerCase().includes(query);
        return nameMatches;
      })
      .sort((a, b) => b.value - a.value);
  };

  const isLoading = () => items.loading || items() === null || !items();

  const currentGame = () =>
    selectedItems().length > 0 ? selectedItems()[0].game : 'SAB';

  return (
    <>
      <div class="modal fadein" onClick={() => props.close()}>
        <div class="coinflip-create" onClick={(e) => e.stopPropagation()}>
          <div class="header">
            <p class="title">Inventory</p>
            <button class="close" onClick={() => props.close()}>
              ✕
            </button>
          </div>

          <div class="body">
            <div class="body__search">
              <input
                type="text"
                placeholder="Search items..."
                value={searchQuery()}
                onInput={(e) => setSearchQuery(e.target.value)}
                className="search-bar"
              />
            </div>
            <div class="items">
              <Show when={!isLoading()} fallback={<Loader />}>
                <For each={filteredItems()}>
                  {(item) => (
                    <SquareItem
                      value={item?.value}
                      isOnHold={item?.isOnHold}
                      img={item?.image_url}
                      name={item?.name}
                      game={item?.game}
                      active={selectedItems().some(
                        (selectedItem) => selectedItem.itemId === item.itemId
                      )}
                      click={() => toggleItemSelection(item)}
                    />
                  )}
                </For>
              </Show>
            </div>
          </div>

          <div class="footer">
            <div className="footer__block">
              <div class="selected info">
                <p style="white-space: nowrap;">
                  SELECTED {selectedItems().length}/20
                </p>
              </div>
            </div>

            <div className="footer__block">
              <div>
                <input
                  className="range"
                  type="range"
                  min={0.5}
                  step={0.01}
                  max={1.75}
                  value={sliderValue()}
                  onInput={(e) => {
                    const newRate = parseFloat(e.target.value);
                    if (!isNaN(newRate)) {
                      setSliderValue(newRate);
                      // debounce heavier updates to avoid jank while dragging
                      if (rateUpdateTimeout) clearTimeout(rateUpdateTimeout);
                      rateUpdateTimeout = setTimeout(() => {
                        setRate(() => ({ SAB: newRate }));
                      }, 80);
                    }
                  }}
                  onChange={(e) => {
                    const newRate = parseFloat(e.target.value);
                    if (!isNaN(newRate)) {
                      if (rateUpdateTimeout) clearTimeout(rateUpdateTimeout);
                      setRate(() => ({ SAB: newRate }));
                      setSliderValue(newRate);
                    }
                  }}
                />
              </div>

              <div className="cost">
                <img
                  className="dollar-icon"
                  src="/assets/icons/balance-coin.svg"
                  height="20"
                />
                <p>{`${sliderValue()} / 1k`}</p>
              </div>

              <div className="cost">
                <img
                  className="dollar-icon"
                  src="/assets/icons/balance-coin.svg"
                  height="20"
                />
                <p>
                  {Math.floor(getTotalAmount().coins)?.toLocaleString(
                    undefined,
                    {
                      minimumFractionDigits: 0,
                      maximumFractionDigits: 0,
                    }
                  )}
                  <span className="gray">
                    .{getCents(getTotalAmount().coins)}
                  </span>
                </p>
              </div>

              <button
                className="button-green join"
                onClick={async () => {
                  let res = await authedAPI(
                    '/trading/items/sell',
                    'POST',
                    JSON.stringify({
                      amount: getTotalAmount(),
                      items: selectedItems().map((item) => item.itemId),
                    }),
                    true
                  );

                  if (res.success) {
                    createNotification(
                      'success',
                      'Successfully listed your items on the marketplace!',
                      ''
                    );
                    props?.close();

                    // Refresh if on marketplace page
                    if (window.location.pathname === '/marketplace') {
                      setTimeout(() => {
                        window.location.reload();
                      }, 500);
                    }
                  }
                }}
              >
                Sell Items
              </button>
            </div>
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

        .coinflip-create {
          max-width: 900px;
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

        @media (max-width: 768px) {
          .coinflip-create {
            width: 95%;
          }
        }

        @media (max-width: 480px) {
          .coinflip-create {
            width: 100%;
            max-width: 100%;
            height: 100vh;
            max-height: 100vh;
            border-radius: 0;
            margin: 0;
            padding: 12px;
            overflow: auto;
          }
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

        .footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
          min-height: 70px;
          padding: 0 24px;
          background: #191c25;
          border-top: 1px solid #2a2d38;
        }

        @media (max-width: 575px) {
          .footer {
            flex-direction: column;
            padding: 12px;
            min-height: auto;
          }
        }

        @media (max-width: 575px) {
          .footer__block + .footer__block {
            margin-top: 12px;
          }
        }

        .footer__block {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 12px;
        }

        @media (max-width: 575px) {
          .footer__block {
            flex-direction: column;
          }
        }

        .info {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 10px 16px;
          background: #1f2229;
          border: 1px solid #2a2d38;
          border-radius: 8px;
          color: #ffffff;
          font-size: 12px;
          font-weight: 600;
        }

        .cost {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 10px 12px;
          background: #1f2229;
          border: 1px solid #2a2d38;
          border-radius: 8px;
          justify-content: flex-end;
          min-width: unset;
        }

        .cost p {
          margin: 0;
          min-width: 0;
          text-align: right;
          font-variant-numeric: tabular-nums;
          white-space: nowrap;
        }

        .dollar-icon {
          width: 18px;
          height: 18px;
          margin-right: 0;
          margin-top: 0;
          flex: 0 0 auto;
          display: inline-block;
          vertical-align: middle;
        }

        .selected-robux {
          width: 100%;
          height: 25px;
        }

        .robux-input {
          background: unset;
          border: unset;
          outline: unset;
          width: 30px;

          font-family: 'Montserrat', sans-serif;
          color: #fff;
          font-size: 12px;
          font-weight: 700;
        }

        .done {
          height: 30px;
          width: 95px;
        }

        .bar {
          height: 13px;
          width: 1px;
          background: #534f96;
          margin: 0 10px;
        }

        .title {
          color: #ffffff;
          font-size: 20px;
          font-weight: 600;
          display: flex;
          align-items: center;
          gap: 8px;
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

        @media (max-width: 768px) {
          .body {
            padding: 16px;
          }
        }

        @media (max-width: 480px) {
          .body {
            padding: 12px;
          }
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

        .items {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(110px, 1fr));
          gap: 15px;
          padding: 0;
          justify-content: stretch;
        }

        @media (max-width: 768px) {
          .items {
            gap: 12px;
          }
        }

        @media (max-width: 480px) {
          .items {
            gap: 8px;
          }
        }

        .min {
          margin-left: auto;
          display: flex;
          gap: 8px;
          align-items: center;
          font-weight: 700;
          font-size: 10px;
          color: #ada3ef;

          border-radius: 3px;
          background: rgba(90, 84, 153, 0.35);
          padding: 10px 12px;
        }

        .price {
          font-size: 12px;
          margin-top: -2px;
        }

        .color {
          display: flex;
          background: unset;
          outline: unset;
          border: unset;
          align-items: center;
          cursor: pointer;
          padding: unset;
        }

        .coin {
          z-index: 1;
        }

        .coinname {
          padding: 0 0 0 25px;
          line-height: 30px;

          font-size: 14px;
          font-weight: 600;

          color: rgba(255, 255, 255, 0.35);
          position: relative;
          z-index: 0;

          width: 85px;
          height: 30px;
          margin-left: -35px;

          transition: all 0.3s;
        }

        .coinname:before {
          position: absolute;
          top: 1px;
          left: 1px;
          content: '';
          height: calc(100% - 2px);
          width: calc(100% - 2px);
          z-index: -1;
        }

        .blue.active .coinname {
          color: #0077db;
        }

        .blue.active img {
          opacity: 0.25;
        }

        .red.active .coinname {
          color: #ff4343;
        }

        .red.active img {
          opacity: 0.25;
        }

        .coin {
          background: unset;
        }

        .robux-slider-container {
          margin-top: auto;
          border-radius: 3px;
          background:
            linear-gradient(
              0deg,
              rgba(255, 190, 24, 0.25) 0%,
              rgba(255, 190, 24, 0.25) 100%
            ),
            linear-gradient(230deg, #1a0e33 0%, #423c7a 100%);
          width: 100%;
          height: 25px;
          padding: 0 6px;

          display: flex;
          align-items: center;
        }

        .robux-container {
          height: 170px;

          border-radius: 7px;
          border: 1px solid rgba(82, 76, 147, 0.35);
          background: linear-gradient(
            230deg,
            rgba(26, 14, 51, 0.26) 0%,
            rgba(66, 60, 122, 0.26) 100%
          );

          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 6px;

          padding: 15px;
        }

        .coin-container {
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .spiral {
          position: absolute;
        }

        .range {
          -webkit-appearance: none;
          appearance: none;
          outline: none;
          border-radius: 25px;
          background: #2a2d38;
          max-width: 190px;
          height: 6px;
          width: 100%;
          cursor: pointer;
          display: block;
          margin: 0;
          touch-action: pan-x;
          will-change: transform, left;
          transform: translateZ(0);
          position: relative;
          -webkit-tap-highlight-color: transparent;
          -webkit-user-select: none;
          user-select: none;
        }

        .range::-webkit-slider-thumb {
          -webkit-appearance: none;
          appearance: none;
          width: 14px;
          height: 14px;
          background: #b8bcc8;
          cursor: pointer;
          border-radius: 50%;
          box-shadow: none;
          position: relative;
          /* center thumb vertically on track (track 6px, thumb 14px) */
          margin-top: -4px;
          transform: translateZ(0);
        }

        .range::-webkit-slider-thumb:hover {
          background: #ffffff;
        }

        .range::-moz-range-thumb {
          -webkit-appearance: none;
          appearance: none;
          width: 14px;
          height: 14px;
          background: #b8bcc8;
          cursor: pointer;
          border-radius: 50%;
          border: none;
          transform: translateZ(0);
        }

        .range::-moz-range-thumb:hover {
          background: #ffffff;
        }

        /* explicit track rules to avoid browser reflow during drag */
        .range::-webkit-slider-runnable-track {
          height: 6px;
          background: #2a2d38;
          border-radius: 25px;
          box-sizing: border-box;
        }

        .range:focus {
          outline: none;
        }

        .button-green {
          padding: 12px 24px;
          background: #05b429;
          color: #ffffff;
          border: none;
          border-radius: 8px;
          font-family: 'Montserrat', sans-serif;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          transition: transform 0.2s;
        }

        .button-green:hover {
          transform: translateY(-2px);
        }

        .join {
          width: 150px;
          height: 40px;
          position: relative;
          font-size: 14px;
        }

        .search-container {
          background-color: #191f3b;
          padding: 10px;
          border-radius: 10px;
          margin-top: 15px;
          width: 720px;
          max-width: 900px;
        }

        .body__search {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          margin-bottom: 20px;
        }

        .search-bar {
          flex: 1;
          height: 42px;
          border: 1px solid #2a2d38;
          border-radius: 8px;
          padding: 0 16px;
          font-size: 14px;
          color: #ffffff;
          background: #1f2229;
          font-family: 'Montserrat', sans-serif;
          outline: none;
          transition: border-color 0.2s;
        }

        .search-bar:focus {
          border-color: var(--primary-color);
        }

        .search-bar::placeholder {
          color: #737985;
        }

        .sort-by-game {
          min-height: 35px;
          min-width: 130px;
          max-width: 300px;
          border: none;
          border-radius: 4px;
          background-color: #262c52;
          color: #fff;
          font-size: 14px;
          cursor: pointer;
          font-family: 'Montserrat', sans-serif;
          text-align: center;
        }

        .dollar {
          display: flex;
          align: center;
        }

        .dollar-icon {
          margin-right: -5px;
          margin-top: 1px;
        }
        ::placeholder {
          color: #fff;
        }
      `}</style>
    </>
  );
}

export default Inventory;
