import {
  createResource,
  createSignal,
  createEffect,
  For,
  Show,
} from 'solid-js';
import { getCents } from '../../util/balance';
import { authedAPI, createNotification } from '../../util/api';
import SquareItem from '../Items/squareitem';
import Loader from '../Loader/loader';

function CreateCoinflip(props) {
  const [coin, setCoin] = createSignal('orange');
  const [items, { mutate }] = createResource(
    () => props?.refetch?.toString(),
    fetchInventory
  );
  const [selectedItems, setSelectedItems] = createSignal([]);
  const [searchQuery, setSearchQuery] = createSignal('');
  const [selectedAmount, setSelectedAmount] = createSignal(null);

  createEffect(() => {
    selectedItems();
  });

  function toggleItemSelection(item) {
    setSelectedItems((prevSelectedItems) => {
      const isItemAlreadySelected = prevSelectedItems.some(
        (selected) => selected.itemId === item.itemId
      );

      if (isItemAlreadySelected) {
        return prevSelectedItems.filter(
          (selected) => selected.itemId !== item.itemId
        );
      } else {
        if (prevSelectedItems.length < 20) {
          return [
            ...prevSelectedItems,
            { itemId: item.itemId, value: item.value },
          ];
        } else {
          return prevSelectedItems;
        }
      }
    });
  }

  function isActive(item) {
    const currentSelectedItems = selectedItems();
    return currentSelectedItems.some(
      (selectedItem) => selectedItem.itemId === item.itemId
    );
  }

  function calculateTotalValue(items) {
    return items().reduce((total, item) => total + item.value, 0);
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
      ?.filter((item) => item.name.toLowerCase().includes(query))
      .sort((a, b) => b.value - a.value);
  };

  const isLoading = () =>
    items.loading || items() === null || !items() || !items;

  const amounts = [1, 5, 10, 15];

  return (
    <>
      <div class="modal fadein" onClick={() => props.close()}>
        <div class="coinflip-create" onClick={(e) => e.stopPropagation()}>
          <div class="header">
            <p class="title">Create Coinflip</p>
            <button class="close" onClick={() => props.close()}>
              ✕
            </button>
          </div>

          <div class="body">
            <div class={'body__search'}>
              <input
                type="text"
                placeholder="Search items..."
                value={searchQuery()}
                onInput={(e) => setSearchQuery(e.target.value)}
                className="search-bar"
              />
              <div class="max-amount-selection">
                {amounts.map((amount) => (
                  <button
                    class={`${
                      selectedAmount() === amount
                        ? 'selection selected'
                        : 'selection'
                    }`}
                    onClick={() => setSelectedAmount(amount)}
                    data-amount={amount}
                  >
                    {amount}x
                  </button>
                ))}
              </div>
            </div>
            <div class="items">
              <Show when={!isLoading()} fallback={<Loader />}>
                <For each={filteredItems()}>
                  {(item, index) => (
                    <SquareItem
                      value={item?.value}
                      isOnHold={item?.isOnHold}
                      img={item?.image_url}
                      name={item?.name}
                      game={item?.game}
                      active={isActive(item)}
                      click={() => toggleItemSelection(item)}
                    />
                  )}
                </For>
              </Show>
            </div>
            {/*<For each={[]}>{(i, index) => null}</For>*/}
          </div>

          <div class="footer">
            <div className={'footer__block'}>
              <button
                className={`color orange ${coin() === 'orange' ? 'active' : ''}`}
                onClick={() => setCoin('orange')}
              >
                <img
                  className="coin"
                  src="/assets/icons/orangecoin.png"
                  height="44"
                  width="44"
                />
                <div className="coinname">
                  <p>Fire</p>
                </div>
              </button>

              <button
                className={`color blue ${coin() === 'blue' ? 'active' : ''}`}
                onClick={() => setCoin('blue')}
              >
                <img
                  className="coin"
                  src="/assets/icons/bluecoin.png"
                  height="44"
                  width="44"
                />
                <div className="coinname">
                  <p>Ice</p>
                </div>
              </button>
            </div>
            <div className="footer__block">
              <div className="cost">
                <img src="/assets/icons/coin.svg" height="16" alt="" />
                <p>
                  {Math.floor(
                    calculateTotalValue(selectedItems)
                  )?.toLocaleString(undefined, {
                    minimumFractionDigits: 0,
                    maximumFractionDigits: 0,
                  })}
                  <span className="gray">
                    .{getCents(calculateTotalValue(selectedItems))}
                  </span>
                </p>
              </div>
              <button
                className="button-green create"
                onClick={async () => {
                  let res = await authedAPI(
                    '/coinflip/create',
                    'POST',
                    JSON.stringify({
                      side: coin(),
                      items: selectedItems(),
                      maxItems: selectedAmount(),
                    }),
                    true
                  );

                  if (res.success) {
                    createNotification(
                      'success',
                      'Successfully created the coinflip game.'
                    );
                    props?.setViewing(res?.coinflip);
                    props?.close();
                  }
                }}
              >
                Create Game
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
          backdrop-filter: blur(5px);
          background: rgba(0, 0, 0, 0.4);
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
            border-radius: 0;
          }

          .create,
          .cost {
            margin-top: 10px;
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

        .cost {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 10px 16px;
          background: #1f2229;
          border: 1px solid #2a2d38;
          border-radius: 8px;
          height: 42px;
        }

        .cost p {
          color: #ffffff;
          font-family: 'Montserrat', sans-serif;
          font-size: 16px;
          font-weight: 600;
          margin: 0;
        }

        .cost .gray {
          color: #737985;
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

        .title {
          color: #ffffff;
          font-family: 'Montserrat', sans-serif;
          font-size: 18px;
          font-weight: 600;
          margin: 0;
          display: flex;
          align-items: center;
          gap: 8px;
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
        .color {
          display: flex;
          align-items: center;
          gap: 10px;
          background: #1f2229;
          border: 1px solid #2a2d38;
          border-radius: 8px;
          padding: 6px 12px;
          cursor: pointer;
          transition: all 0.2s;
        }

        .color:hover {
          background: #23262d;
          border-color: #34373e;
        }

        .color.active {
          border-color: currentColor;
          background: rgba(var(--primary-color-rgb), 0.1);
        }

        .coin {
          width: 25px;
          height: 25px;
          opacity: 0.5;
          transition: opacity 0.2s;
        }

        .color.active .coin {
          opacity: 1;
        }

        .coinname {
          font-size: 14px;
          font-weight: 600;
          font-family: 'Montserrat', sans-serif;
          color: #737985;
          transition: all 0.2s;
        }

        .coinname p {
          margin: 0;
        }

        .blue.active {
          border-color: #0077db;
          background: rgba(0, 119, 219, 0.1);
        }

        .blue.active .coinname {
          color: #0077db;
        }

        .orange.active {
          border-color: #ff7f50;
          background: rgba(255, 127, 80, 0.1);
        }

        .orange.active .coinname {
          color: #ff7f50;
        }

        .button-green {
          height: 42px;
          padding: 0 20px;
          background: #05b427;
          border: none;
          border-radius: 8px;
          color: #ffffff;
          font-family: 'Montserrat', sans-serif;
          font-weight: 600;
          font-size: 14px;
          cursor: pointer;
          transition: all 0.2s;
        }

        .button-green:hover {
          transform: translateY(-2px);
        }

        .create {
          min-width: 150px;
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

        .search-bar::placeholder {
          color: #737985;
        }

        .buttons-container {
          display: flex;
          justify-content: flex-start;
          align-items: center;
          gap: 12px;
          flex-wrap: wrap;
        }

        .max-amount-wrapper {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .max-amount-label {
          color: #b8bcc8;
          font-size: 14px;
          font-weight: 600;
          font-family: 'Montserrat', sans-serif;
          white-space: nowrap;
        }

        .max-amount-selection {
          display: flex;
          gap: 8px;
        }

        .selection {
          padding: 10px 16px;
          height: 42px;
          border: 1px solid #2a2d38;
          border-radius: 8px;
          background: #1f2229;
          color: #737985;
          font-family: 'Montserrat', sans-serif;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .selection:hover {
          background: #23262d;
          color: #ffffff;
          border-color: #34373e;
        }

        .selection.selected {
          background: rgba(var(--primary-color-rgb), 0.15);
          border-color: var(--primary-color);
          color: var(--primary-color);
        }
      `}</style>
    </>
  );
}

export default CreateCoinflip;
