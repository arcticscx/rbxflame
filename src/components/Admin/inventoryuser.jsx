import { createResource, createSignal, For, Show } from 'solid-js';
import { getCents } from '../../util/balance';
import { authedAPI, createNotification } from '../../util/api';
import SquareItem from '../Items/squareitem';
import Loader from '../Loader/loader';

function InventoryUser(props) {
  const [items, { mutate }] = createResource(
    () => props?.refetch?.toString(),
    fetchInventory
  );
  const [selectedItems, setSelectedItems] = createSignal([]);
  const [searchQuery, setSearchQuery] = createSignal('');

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

      return [...prevSelectedItems, item];
    });
  }

  function calculateTotalValue() {
    return selectedItems().reduce((total, item) => total + item.value, 0);
  }

  async function fetchInventory() {
    try {
      let res = await authedAPI(
        `/admin/users/${props?.userId}/inventory`,
        'GET',
        null
      );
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
        const nameMatches = item.name?.toLowerCase().includes(query);
        return nameMatches;
      })
      .sort((a, b) => b.value - a.value);
  };

  const isLoading = () => items.loading || items() === null || !items();

  const handleRemove = async () => {
    const isConfirmed = window.confirm(
      'Are you sure you want to remove these items?'
    );

    if (isConfirmed) {
      try {
        let removeRes = await authedAPI(
          `/admin/users/${props.userId}/removeItems`,
          'POST',
          JSON.stringify({
            items: selectedItems(),
          }),
          true
        );

        if (removeRes.success) {
          createNotification('success', 'Items successfully removed.');
        } else {
          createNotification('error', 'Failed to remove items.');
        }
        props?.close();
      } catch (error) {
        console.error('Error removing items:', error);
        createNotification('error', 'An error occurred while removing items.');
      }
    }
  };

  async function handleSend() {
    const userId = window.prompt('Enter the User ID to send items to:');

    if (!userId) {
      createNotification('error', 'User ID is required.');
      return;
    }

    const isConfirmed = window.confirm(
      `Are you sure you want to send items to ${userId}?`
    );

    if (isConfirmed) {
      try {
        let sendRes = await authedAPI(
          `/admin/users/${props.userId}/sendItems`,
          'POST',
          JSON.stringify({
            targetUserId: userId,
            items: selectedItems(),
          }),
          true
        );

        if (sendRes.success) {
          createNotification('success', 'Items successfully sent.');
        } else {
          createNotification('error', 'Failed to send items.');
        }
        props?.close();
      } catch (error) {
        console.error('Error sending items:', error);
        createNotification('error', 'An error occurred while sending items.');
      }
    }
  }

  return (
    <>
      <div class="modal fadein" onClick={() => props.close()}>
        <div class="coinflip-create" onClick={(e) => e.stopPropagation()}>
          <div class="header">
            <p class="title">User Inventory</p>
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
              <div className="cost">
                <img
                  className="dollar-icon"
                  src="/assets/icons/balance-coin.svg"
                  height="20"
                />
                <p>
                  {Math.floor(calculateTotalValue())?.toLocaleString(
                    undefined,
                    {
                      minimumFractionDigits: 0,
                      maximumFractionDigits: 0,
                    }
                  )}
                  <span className="gray">
                    .{getCents(calculateTotalValue())}
                  </span>
                </p>
              </div>

              <button className="button-blue join" onClick={handleSend}>
                Send Items
              </button>
              <button className="button-red join" onClick={handleRemove}>
                Remove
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
          gap: 8px;
          padding: 10px 16px;
          background: #1f2229;
          border: 1px solid #2a2d38;
          border-radius: 8px;
          min-width: 110px;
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

        .button-blue {
          padding: 12px 24px;
          background: #1a60e7;
          color: #ffffff;
          border: none;
          border-radius: 8px;
          font-family: 'Montserrat', sans-serif;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          transition: transform 0.2s;
        }

        .button-blue:hover {
          transform: translateY(-2px);
        }

        .button-red {
          padding: 12px 24px;
          background: #ff2e2e;
          color: #ffffff;
          border: none;
          border-radius: 8px;
          font-family: 'Montserrat', sans-serif;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          transition: transform 0.2s;
        }

        .button-red:hover {
          transform: translateY(-2px);
        }

        .join {
          width: 150px;
          height: 40px;
          position: relative;
          font-size: 14px;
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
          border-color: #de5519;
        }

        .search-bar::placeholder {
          color: #737985;
        }

        .dollar-icon {
          margin-right: -5px;
          margin-top: 1px;
        }

        .gray {
          color: #737985;
        }

        ::placeholder {
          color: #fff;
        }
      `}</style>
    </>
  );
}

export default InventoryUser;
