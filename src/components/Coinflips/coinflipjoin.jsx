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
import { useUser } from '../../contexts/usercontextprovider';

function CreateCoinflip(props) {
  const [user] = useUser();
  const [items, { mutate }] = createResource(
    () => props?.refetch?.toString(),
    fetchInventory
  );
  const [selectedItems, setSelectedItems] = createSignal([]);
  const [searchQuery, setSearchQuery] = createSignal('');

  const isGemFlip = () => props?.currencyType === 'gems';
  const hasInsufficientFunds = () => {
    const totalValue = calculateTotalValue(selectedItems);
    if (isGemFlip()) {
      return user()?.sd_gems < totalValue;
    }
    return user()?.balance < totalValue;
  };

  createEffect(() => {
    selectedItems();
  });

  function toggleItemSelection(item) {
    setSelectedItems((prevSelectedItems) => {
      const isItemAlreadySelected = prevSelectedItems.some(
        (selectedItem) => selectedItem.itemId === item.itemId
      );

      if (isItemAlreadySelected) {
        const updatedItems = prevSelectedItems.filter(
          (selectedItem) => selectedItem.itemId !== item.itemId
        );
        return updatedItems;
      } else {
        if (prevSelectedItems.length < 20) {
          const updatedItems = [...prevSelectedItems, item];
          return updatedItems;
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

  function selectedCount(items) {
    if (!items) {
      return 0;
    }
    return items.length;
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

  const allowedTypes = props?.allowedTypes;

  return (
    <>
      <div class="modal fadein" onClick={() => props.close()}>
        <div class="coinflip-create" onClick={(e) => e.stopPropagation()}>
          <div class="header">
            <p class="title">Join Coinflip</p>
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
                      allowedTypes={allowedTypes}
                      click={() => toggleItemSelection(item)}
                    />
                  )}
                </For>
              </Show>
            </div>
            {/*<For each={[]}>{(i, index) => null}</For>*/}
          </div>

          <div class="footer">
            <div class="footer__block">
              <div class="cost">
                <Show
                  when={isGemFlip()}
                  fallback={
                    <img src="/assets/icons/coin.svg" height="16" alt="" />
                  }
                >
                  <img
                    src="/assets/icons/gem.svg"
                    height="16"
                    alt=""
                    style="filter: invert(62%) sepia(84%) saturate(492%) hue-rotate(208deg) brightness(107%) contrast(101%);"
                  />
                </Show>
                <p class={isGemFlip() ? 'gems-text' : ''}>
                  <Show
                    when={isGemFlip()}
                    fallback={
                      <>
                        {Math.floor(
                          calculateTotalValue(selectedItems)
                        )?.toLocaleString(undefined, {
                          minimumFractionDigits: 0,
                          maximumFractionDigits: 0,
                        })}
                        <span class="gray">
                          .{getCents(calculateTotalValue(selectedItems))}
                        </span>
                      </>
                    }
                  >
                    {Math.floor(
                      calculateTotalValue(selectedItems)
                    )?.toLocaleString()}
                  </Show>
                </p>
              </div>
            </div>
            <div class="footer__block">
              <button
                class="button-green join"
                disabled={hasInsufficientFunds() && props?.usd}
                onClick={async () => {
                  if (hasInsufficientFunds() && props?.usd) {
                    const errorMsg = isGemFlip()
                      ? 'You do not have enough gems to join this flip.'
                      : 'You do not have enough balance to join this flip.';
                    createNotification('error', errorMsg);
                    return;
                  }

                  const payload = props?.usd
                    ? { balance: true }
                    : { items: selectedItems() };

                  let res = await authedAPI(
                    `/coinflip/${props?.side}/join`,
                    'POST',
                    JSON.stringify(payload),
                    true
                  );

                  if (res.success) {
                    createNotification(
                      'success',
                      'Successfully joined the coinflip game.'
                    );
                    props?.setViewing(res?.coinflip);
                    props?.close();
                  } else if (res.error === 'INSUFFICIENT_GEMS') {
                    createNotification(
                      'error',
                      'You do not have enough gems to join this flip.'
                    );
                  } else if (res.error === 'INSUFFICIENT_BALANCE') {
                    createNotification(
                      'error',
                      'You do not have enough balance to join this flip.'
                    );
                  }
                }}
              >
                Join Game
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
          z-index: 3000;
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
          padding: 20px 24px;
          border-top: 1px solid #2a2d38;
          background: #191c25;
        }

        @media (max-width: 768px) {
          .footer {
            flex-direction: column;
            min-height: auto;
            padding: 12px 0;
          }
        }

        .footer__block {
          display: flex;
          align-items: center;
          justify-content: center;
          flex-wrap: wrap;
          gap: 16px;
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

        .gems-text {
          color: #a78bfa !important;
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
          .join {
            margin-top: 10px;
          }
        }
        .button-green {
          height: 42px;
          padding: 0 20px;
          background: #05b429;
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

        .button-green:disabled {
          background: #3a3d47;
          cursor: not-allowed;
          opacity: 0.6;
        }

        .button-green:disabled:hover {
          transform: none;
        }

        .join {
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

        .search-bar:focus {
          border-color: var(--primary-color);
        }

        .search-bar::placeholder {
          color: #737985;
        }

        .sort-by-game {
          height: 42px;
          padding: 0 16px;
          border: 1px solid #2a2d38;
          border-radius: 8px;
          background: #1f2229;
          color: #ffffff;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          font-family: 'Montserrat', sans-serif;
          transition: all 0.2s;
        }

        .sort-by-game:hover {
          backgroun: #23262d;
          border-color: #34373e;
        }
      `}</style>
    </>
  );
}

export default CreateCoinflip;
