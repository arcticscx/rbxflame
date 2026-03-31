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

function TipUser(props) {
  const [items, { mutate }] = createResource(
    () => props?.refetch?.toString(),
    fetchInventory
  );
  const [selectedItems, setSelectedItems] = createSignal([]);
  const [searchQuery, setSearchQuery] = createSignal('');
  const [user] = useUser();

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
        if (prevSelectedItems.length < 1) {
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

  return (
    <>
      <div class="modal fadein" onClick={() => props.close()}>
        <div class="coinflip-create" onClick={(e) => e.stopPropagation()}>
          <div class="header">
            <p class="title">Tip {props?.user.username}</p>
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
              {/*<button onClick={toggleSelectedGame} className="sort-by-game">
								{selectedGame() === "all" ? "All Games" : selectedGame().toUpperCase()}
							</button>*/}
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
            <div class="footer__block">
              <div class="cost">
                <img src="/assets/icons/coin.svg" height="16" alt="" />
                <p>
                  {Math.floor(
                    calculateTotalValue(selectedItems)
                  )?.toLocaleString(undefined, {
                    minimumFractionDigits: 0,
                    maximumFractionDigits: 0,
                  })}
                  <span class="gray">
                    .{getCents(calculateTotalValue(selectedItems))}
                  </span>
                </p>
              </div>
            </div>
            <div class="footer__block">
              <button
                class="button-green tip"
                onClick={async () => {
                  let res = await authedAPI(
                    '/user/tip',
                    'POST',
                    JSON.stringify({
                      userToSend: props?.user.id,
                      items: selectedItems().map((item) => item.itemId),
                    }),
                    true
                  );

                  if (res.success) {
                    createNotification(
                      'success',
                      `Successfully tipped item to ${props?.user.username}!`
                    );
                    props?.close();
                  }
                }}
              >
                Tip Item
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
        }

        @media (max-width: 575px) {
          .footer__block {
            flex-direction: column;
          }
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

        .cost {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 10px 16px;
          background: #1f2229;
          border: 1px solid #2a2d38;
          border-radius: 8px;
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

        .tip {
          width: 120px;
          height: 40px;
          position: relative;
          font-size: 14px;
        }

        .body__search {
          display: flex;
          justify-content: space-between;
          gap: 12px;
          margin-bottom: 20px;
        }

        .search-bar {
          flex: 1;
          padding: 12px 16px;
          background: #1f2229;
          border: 1px solid #2a2d38;
          border-radius: 8px;
          color: #ffffff;
          font-family: 'Montserrat', sans-serif;
          font-size: 14px;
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
          min-height: 42px;
          min-width: 130px;
          max-width: 200px;
          padding: 0 16px;
          background: #1f2229;
          border: 1px solid #2a2d38;
          border-radius: 8px;
          color: #ffffff;
          font-family: 'Montserrat', sans-serif;
          font-size: 14px;
          cursor: pointer;
          outline: none;
        }
      `}</style>
    </>
  );
}

export default TipUser;
