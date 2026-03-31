import {
  createResource,
  createSignal,
  createEffect,
  For,
  Show,
} from 'solid-js';
import { useSearchParams } from '@solidjs/router';
import { getCents } from '../../util/balance';
import { useUser } from '../../contexts/usercontextprovider';
import { authedAPI, createNotification } from '../../util/api';
import SquareItem from '../Items/squareitem';
import Loader from '../Loader/loader';

function SDWithdrawModal(props) {
  const [items, { mutate }] = createResource(
    () => props?.refetch?.toString(),
    fetchInventory
  );
  const [selectedItems, setSelectedItems] = createSignal([]);
  const [user] = useUser();
  const [searchParams, setSearchParams] = useSearchParams();
  const [searchQuery, setSearchQuery] = createSignal('');
  const [isSubmitting, setIsSubmitting] = createSignal(false);
  const [pendingWithdrawal, setPendingWithdrawal] = createSignal(null);

  createEffect(() => {
    selectedItems();
  });

  // Check for pending withdrawal on mount
  const checkPendingWithdrawal = async () => {
    try {
      const res = await authedAPI('/trading/sd-withdraw/pending', 'GET', null);
      if (res.success && res.hasPending) {
        setPendingWithdrawal(res.withdrawal);
      }
    } catch (error) {
      console.error('Error checking pending withdrawal:', error);
    }
  };

  checkPendingWithdrawal();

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
        // Check if already at max limit
        if (prevSelectedItems.length >= 12) {
          createNotification(
            'error',
            'You can only select up to 12 items for withdrawal'
          );
          return prevSelectedItems;
        }
        const updatedItems = [...prevSelectedItems, item];
        return updatedItems;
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

  function openModal(game) {
    setSearchParams({ modal: game });
  }

  async function fetchInventory() {
    try {
      let res = await authedAPI('/user/inventory', 'GET', null);
      if (!res || !Array.isArray(res)) return mutate(null);

      // Filter for SD items only and exclude locked items
      let filteredRes = res.filter(
        (item) => !item.locked && item.game === 'SD'
      );

      if (props?.bot) {
        filteredRes = filteredRes.filter(
          (item) => item.botId === props.bot.robloxId
        );
      }

      return mutate(filteredRes);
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

  // Group pending items by name and calculate quantities
  const groupedPendingItems = () => {
    const pending = pendingWithdrawal();
    if (!pending || !pending.items || pending.items.length === 0) return [];

    const itemMap = new Map();

    pending.items.forEach((item) => {
      const key = item.game_name || item.name;
      if (itemMap.has(key)) {
        const existing = itemMap.get(key);
        existing.quantity += 1;
        existing.totalValue += parseFloat(item.value || 0);
      } else {
        itemMap.set(key, {
          name: item.name,
          value: parseFloat(item.value || 0),
          totalValue: parseFloat(item.value || 0),
          image_url: item.image_url,
          game_name: item.game_name,
          quantity: 1,
        });
      }
    });

    return Array.from(itemMap.values());
  };

  const calculatePendingTotal = () => {
    const grouped = groupedPendingItems();
    return grouped.reduce((sum, item) => sum + item.totalValue, 0);
  };

  async function handleWithdrawal() {
    if (selectedCount(selectedItems()) === 0) {
      return createNotification('error', 'Please select at least 1 item');
    }

    if (selectedCount(selectedItems()) > 12) {
      return createNotification(
        'error',
        'You can only withdraw up to 12 items at a time'
      );
    }

    setIsSubmitting(true);

    try {
      const itemIds = selectedItems().map((item) => item.itemId);

      let res = await authedAPI(
        '/trading/sd-withdraw',
        'POST',
        JSON.stringify({
          itemIds: itemIds,
        }),
        false
      );

      if (res.success) {
        createNotification(
          'success',
          `Withdrawal request created! Transaction #${res.transactionId}`
        );

        // Save selected items details before clearing
        const withdrawnItems = selectedItems().map((item) => ({
          name: item.name,
          value: item.value,
          image_url: item.image_url,
          game_name: item.game_name,
        }));

        setSelectedItems([]);
        fetchInventory();

        // Set pending withdrawal with full item details
        setPendingWithdrawal({
          transactionId: res.transactionId,
          status: 'pending',
          createdAt: new Date().toISOString(),
          items: withdrawnItems,
        });
      } else {
        createNotification(
          'error',
          res.message || 'Failed to create withdrawal request'
        );
      }
    } catch (error) {
      console.error('Withdrawal error:', error);
      createNotification('error', 'Failed to create withdrawal request');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <>
      <div class="modal fadein" onClick={() => props.close()}>
        <div class="coinflip-create" onClick={(e) => e.stopPropagation()}>
          <div class="header">
            <p class="title">Withdraw Items</p>
            <button class="close" onClick={() => props.close()}>
              ✕
            </button>
          </div>

          <div class="body">
            <Show when={pendingWithdrawal()}>
              <div class="pending-withdrawal-section">
                <div class="pending-header">
                  <div class="pending-info">
                    <p class="pending-title">Pending Withdrawal</p>
                    <p class="pending-subtitle">
                      Transaction #{pendingWithdrawal()?.transactionId}
                    </p>
                  </div>
                </div>

                <div class="pending-items-grid">
                  <For each={groupedPendingItems()}>
                    {(item) => (
                      <div class="pending-item-card">
                        <div class="pending-item-image">
                          <img
                            src={item.image_url || '/assets/icons/anon.svg'}
                            alt={item.name}
                          />
                          <Show when={item.quantity > 1}>
                            <div class="quantity-badge">x{item.quantity}</div>
                          </Show>
                        </div>
                        <div class="pending-item-info">
                          <p class="pending-item-name" title={item.name}>
                            {item.name}
                          </p>
                          <div class="pending-item-value">
                            <img
                              src="/assets/icons/balance-coin.svg"
                              height="14"
                            />
                            <span>
                              {Math.floor(item.totalValue)?.toLocaleString(
                                undefined,
                                {
                                  minimumFractionDigits: 0,
                                  maximumFractionDigits: 0,
                                }
                              )}
                              <span class="gray">
                                .{getCents(item.totalValue)}
                              </span>
                            </span>
                          </div>
                        </div>
                      </div>
                    )}
                  </For>
                </div>

                <div class="pending-total">
                  <span class="pending-total-label">Total Value:</span>
                  <div class="pending-total-value">
                    <img src="/assets/icons/balance-coin.svg" height="18" />
                    <span>
                      {Math.floor(calculatePendingTotal())?.toLocaleString(
                        undefined,
                        {
                          minimumFractionDigits: 0,
                          maximumFractionDigits: 0,
                        }
                      )}
                      <span class="gray">
                        .{getCents(calculatePendingTotal())}
                      </span>
                    </span>
                  </div>
                </div>

                <div class="pending-notice">
                  <p>
                    Please wait for this withdrawal to complete before creating
                    a new one.
                  </p>
                </div>
              </div>
            </Show>

            <Show when={!pendingWithdrawal()}>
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
                  <Show
                    when={filteredItems() && filteredItems().length > 0}
                    fallback={
                      <div class="no-items">
                        <p>No SD items available for withdrawal</p>
                      </div>
                    }
                  >
                    <For each={filteredItems()}>
                      {(item) => (
                        <SquareItem
                          value={item?.value}
                          isOnHold={item?.isOnHold}
                          img={item?.image_url}
                          name={item?.name}
                          game={item?.game}
                          active={selectedItems().some(
                            (selectedItem) =>
                              selectedItem.itemId === item.itemId
                          )}
                          click={() => toggleItemSelection(item)}
                        />
                      )}
                    </For>
                  </Show>
                </Show>
              </div>
            </Show>
          </div>

          <Show when={!pendingWithdrawal()}>
            <div class="footer">
              <div className="footer__block">
                <div class="selected info">
                  <p style="white-space: nowrap;">
                    SELECTED {selectedCount(selectedItems())}/12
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
                  className="button-green withdraw"
                  disabled={
                    selectedCount(selectedItems()) === 0 ||
                    selectedCount(selectedItems()) > 12 ||
                    isSubmitting()
                  }
                  onClick={handleWithdrawal}
                >
                  {isSubmitting() ? 'Creating...' : 'Withdraw'}
                </button>
              </div>
            </div>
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

        .items {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(110px, 1fr));
          gap: 10px;
          padding: 0;
          justify-content: stretch;
        }

        @media (max-width: 768px) {
          .items {
            gap: 8px;
          }
        }

        @media (max-width: 480px) {
          .items {
            gap: 6px;
          }
        }

        .no-items {
          text-align: center;
          padding: 40px 20px;
          color: #737985;
        }

        .pending-withdrawal-section {
          display: flex;
          flex-direction: column;
          gap: 20px;
        }

        .pending-header {
          display: flex;
          align-items: center;
          gap: 16px;
          padding: 16px;
          background: linear-gradient(
            135deg,
            rgba(222, 85, 25, 0.1),
            rgba(222, 85, 25, 0.1)
          );
          border: 1px solid rgba(222, 85, 25, 0.3);
          border-radius: 8px;
        }

        .pending-icon {
          font-size: 32px;
          line-height: 1;
        }

        .pending-info {
          flex: 1;
        }

        .pending-title {
          font-size: 16px;
          font-weight: 600;
          color: #de5519;
          margin: 0 0 4px 0;
        }

        .pending-subtitle {
          font-size: 13px;
          color: #b8bcc8;
          margin: 0;
        }

        .pending-items-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(110px, 1fr));
          gap: 10px;
        }

        @media (max-width: 768px) {
          .pending-items-grid {
            gap: 8px;
          }
        }

        @media (max-width: 480px) {
          .pending-items-grid {
            gap: 6px;
          }
        }

        .pending-item-card {
          background: #1f2229;
          border: 1px solid #2a2d38;
          border-radius: 8px;
          overflow: hidden;
          display: flex;
          flex-direction: column;
        }

        .pending-item-image {
          position: relative;
          width: 100%;
          padding-top: 100%;
          background: rgba(0, 0, 0, 0.2);
        }

        .pending-item-image img {
          position: absolute;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          object-fit: contain;
          padding: 8px;
        }

        .quantity-badge {
          position: absolute;
          top: 4px;
          right: 4px;
          background: rgba(0, 0, 0, 0.8);
          color: #ffffff;
          font-size: 11px;
          font-weight: 600;
          padding: 2px 6px;
          border-radius: 4px;
          font-family: 'Montserrat', sans-serif;
        }

        .pending-item-info {
          padding: 8px;
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .pending-item-name {
          font-size: 12px;
          color: #ffffff;
          margin: 0;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          font-weight: 500;
        }

        .pending-item-value {
          display: flex;
          align-items: center;
          gap: 4px;
          font-size: 13px;
          font-weight: 600;
          color: #ffffff;
        }

        .pending-item-value img {
          flex-shrink: 0;
        }

        .pending-total {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 16px;
          background: #1f2229;
          border: 1px solid #2a2d38;
          border-radius: 8px;
        }

        .pending-total-label {
          font-size: 14px;
          font-weight: 600;
          color: #b8bcc8;
        }

        .pending-total-value {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 16px;
          font-weight: 600;
          color: #ffffff;
        }

        .pending-notice {
          background: rgba(222, 85, 25, 0.05);
          border: 1px solid rgba(222, 85, 25, 0.2);
          border-radius: 8px;
          padding: 12px 16px;
          text-align: center;
        }

        .pending-notice p {
          margin: 0;
          font-size: 13px;
          font-weight: 500;
          color: #de5519;
          line-height: 1.5;
          font-family: 'Montserrat', sans-serif;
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

        .selected {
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

        .selected p {
          margin: 0;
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

        .cost p {
          margin: 0;
          color: #ffffff;
          font-size: 14px;
          font-weight: 600;
        }

        .gray {
          color: #737985;
        }

        .dollar-icon {
          margin-right: -5px;
          margin-top: 1px;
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

        .button-green:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .withdraw {
          width: 170px;
          height: 40px;
          position: relative;
          font-size: 14px;
        }
      `}</style>
    </>
  );
}

export default SDWithdrawModal;
