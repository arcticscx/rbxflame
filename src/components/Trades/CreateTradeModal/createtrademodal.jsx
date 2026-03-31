import { createSignal, Show, For, createResource } from 'solid-js';
import { authedAPI, createNotification } from '../../../util/api';
import SquareItem from '../../Items/squareitem';
import Loader from '../../Loader/loader';
import { getCents } from '../../../util/balance';

function CreateTradeModal(props) {
  const [step, setStep] = createSignal(1);
  const [items, { mutate }] = createResource(
    () => props?.refetch?.toString(),
    fetchInventory
  );
  const [allItems, setAllItems] = createSignal([]);
  const [offerItems, setOfferItems] = createSignal([]); // Simple array of selected items
  const [requestItems, setRequestItems] = createSignal([]); // Array of {item, quantity}
  const [searchQuery, setSearchQuery] = createSignal('');
  const [message, setMessage] = createSignal('');
  const [targetUsername, setTargetUsername] = createSignal('');
  const [isPublic, setIsPublic] = createSignal(true);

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

  async function fetchAllItems() {
    try {
      const data = await authedAPI('/trading/items/dict', 'GET', null);
      if (data && data.items) {
        setAllItems(data.items);
      }
    } catch (e) {
      console.log(e);
    }
  }

  fetchInventory();
  fetchAllItems();

  function toggleOfferItem(item) {
    setOfferItems((prev) => {
      const exists = prev.some((i) => i.itemId === item.itemId);
      if (exists) {
        return prev.filter((i) => i.itemId !== item.itemId);
      } else if (prev.length < 20) {
        return [...prev, item];
      }
      return prev;
    });
  }

  function updateRequestQuantity(itemDictId, delta) {
    setRequestItems((prev) => {
      const existing = prev.find((i) => i.item.id === itemDictId);
      const availableItem = allItems().find((item) => item.id === itemDictId);

      if (!availableItem) return prev;

      if (existing) {
        const newQty = existing.quantity + delta;
        if (newQty <= 0) {
          return prev.filter((i) => i.item.id !== itemDictId);
        }
        if (newQty > 99) {
          return prev;
        }
        return prev.map((i) =>
          i.item.id === itemDictId ? { ...i, quantity: newQty } : i
        );
      } else if (delta > 0) {
        const totalItems = prev.reduce((sum, i) => sum + i.quantity, 0);
        if (totalItems >= 20) {
          return prev;
        }
        return [...prev, { item: availableItem, quantity: 1 }];
      }
      return prev;
    });
  }

  function isOfferActive(item) {
    return offerItems().some((i) => i.itemId === item.itemId);
  }

  function getRequestQuantity(itemDictId) {
    return requestItems().find((i) => i.item.id === itemDictId)?.quantity || 0;
  }

  function calculateOfferValue() {
    return offerItems().reduce((total, item) => total + item.value, 0);
  }

  function calculateRequestValue() {
    return requestItems().reduce(
      (total, i) => total + parseInt(i.item.value) * i.quantity,
      0
    );
  }

  const filteredInventory = () => {
    const query = searchQuery().toLowerCase();
    return items()
      ?.filter((item) => item.name.toLowerCase().includes(query))
      .sort((a, b) => b.value - a.value);
  };

  const filteredAllItems = () => {
    const query = searchQuery().toLowerCase();
    return allItems()
      .filter((item) => item.name.toLowerCase().includes(query))
      .sort((a, b) => b.value - a.value);
  };

  const isLoading = () => items.loading || items() === null || !items();

  const createTrade = async () => {
    if (offerItems().length === 0) {
      return;
    }

    if (requestItems().length === 0) {
      return;
    }

    try {
      // Simple mapping for offer items
      const creatorItems = offerItems().map((item) => ({
        userItemId: item.itemId,
        itemDictId: item.itemDictId,
        itemName: item.name,
        itemValue: item.value,
        itemImage: item.image_url,
      }));

      // Flatten request items with quantities
      const targetItems = [];
      requestItems().forEach((requestItem) => {
        for (let i = 0; i < requestItem.quantity; i++) {
          targetItems.push({
            itemDictId: requestItem.item.id,
            itemName: requestItem.item.name,
            itemValue: requestItem.item.value,
            itemImage: requestItem.item.image_url,
          });
        }
      });

      const data = await authedAPI(
        '/trading/trades/create',
        'POST',
        JSON.stringify({
          isPublic: isPublic(),
          targetUsername: targetUsername() || null,
          message: message() || null,
          expiresInHours: 168,
          creatorItems,
          targetItems,
        }),
        true
      );

      if (data && data.success) {
        createNotification('success', 'Trade offer created successfully!');
        props.onCreated?.();
        props.onClose();
      }
    } catch (error) {
      console.error('Error creating trade:', error);
    }
  };

  return (
    <>
      <div class="modal fadein" onClick={() => props.onClose()}>
        <div class="trade-create" onClick={(e) => e.stopPropagation()}>
          <div class="header">
            <p class="title">
              {step() === 1
                ? 'Select Items To Offer'
                : 'Select Items To Request'}
            </p>
            <button class="close" onClick={() => props.onClose()}>
              ✕
            </button>
          </div>

          <div class="body">
            <div class="step-indicator">
              <div class={`step ${step() === 1 ? 'active' : ''}`}>
                1. Your Items
              </div>
              <div class={`step ${step() === 2 ? 'active' : ''}`}>
                2. Requested Items
              </div>
            </div>

            <div class="body__search">
              <input
                type="text"
                placeholder="Search items..."
                value={searchQuery()}
                onInput={(e) => setSearchQuery(e.target.value)}
                class="search-bar"
              />
            </div>

            <Show when={step() === 1}>
              <div class="items">
                <Show when={!isLoading()} fallback={<Loader />}>
                  <Show
                    when={filteredInventory() && filteredInventory().length > 0}
                    fallback={<div class="no-items">No items in inventory</div>}
                  >
                    <For each={filteredInventory()}>
                      {(item) => (
                        <SquareItem
                          value={item.value}
                          img={item.image_url}
                          name={item.name}
                          game={item.game}
                          active={isOfferActive(item)}
                          click={() => toggleOfferItem(item)}
                        />
                      )}
                    </For>
                  </Show>
                </Show>
              </div>
            </Show>

            <Show when={step() === 2}>
              <div class="items">
                <Show
                  when={allItems() && allItems().length > 0}
                  fallback={<Loader />}
                >
                  <For each={filteredAllItems()}>
                    {(item) => {
                      const qty = () => getRequestQuantity(item.id);
                      return (
                        <div class="item-with-quantity">
                          <SquareItem
                            value={parseInt(item.value)}
                            img={item.image_url}
                            name={item.name}
                            game={item.game}
                            active={qty() > 0}
                            click={() => updateRequestQuantity(item.id, 1)}
                          />
                          <Show when={qty() > 0}>
                            <div class="quantity-controls">
                              <button
                                class="qty-btn"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  updateRequestQuantity(item.id, -1);
                                }}
                              >
                                −
                              </button>
                              <span class="qty-display">{qty()}</span>
                              <button
                                class="qty-btn"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  updateRequestQuantity(item.id, 1);
                                }}
                                disabled={qty() >= 99}
                              >
                                +
                              </button>
                            </div>
                          </Show>
                        </div>
                      );
                    }}
                  </For>
                </Show>
              </div>
            </Show>
          </div>

          <div class="footer">
            <div class="footer__block">
              <Show when={step() === 2}>
                <label class="checkbox-label">
                  <input
                    type="checkbox"
                    checked={isPublic()}
                    onChange={(e) => setIsPublic(e.target.checked)}
                  />
                  <span>Public</span>
                </label>

                <Show when={!isPublic()}>
                  <input
                    type="text"
                    placeholder="Target username"
                    value={targetUsername()}
                    onInput={(e) => setTargetUsername(e.target.value)}
                    class="username-input"
                  />
                </Show>
              </Show>
            </div>

            <div class="footer__block">
              <div class="cost">
                <img src="/assets/icons/coin.svg" height="16" alt="" />
                <p>
                  {Math.floor(
                    step() === 1
                      ? calculateOfferValue()
                      : calculateRequestValue()
                  )?.toLocaleString(undefined, {
                    minimumFractionDigits: 0,
                    maximumFractionDigits: 0,
                  })}
                  <span class="gray">
                    .
                    {getCents(
                      step() === 1
                        ? calculateOfferValue()
                        : calculateRequestValue()
                    )}
                  </span>
                </p>
              </div>

              <Show when={step() === 1}>
                <button
                  class="button-green"
                  onClick={() => {
                    if (offerItems().length > 0) {
                      setStep(2);
                      setSearchQuery('');
                    }
                  }}
                  disabled={offerItems().length === 0}
                >
                  Next
                </button>
              </Show>

              <Show when={step() === 2}>
                <button
                  class="button-gray"
                  onClick={() => {
                    setStep(1);
                    setSearchQuery('');
                  }}
                >
                  Back
                </button>
                <button
                  class="button-green"
                  onClick={createTrade}
                  disabled={requestItems().length === 0}
                >
                  Create Trade
                </button>
              </Show>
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

        .trade-create {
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

        @keyframes bounceIn {
          0% {
            opacity: 0;
            transform: scale(0.9);
          }
          50% {
            opacity: 1;
            transform: scale(1.02);
          }
          100% {
            transform: scale(1);
          }
        }

        .fadein {
          animation: fadein 0.3s ease-in-out;
        }

        @keyframes fadein {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }

        .header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 20px 24px;
          border-bottom: 1px solid #34373e;
        }

        .title {
          color: #ffffff;
          font-size: 20px;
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
          padding: 20px 24px;
          overflow-y: auto;
          max-height: calc(85vh - 200px);
        }

        .step-indicator {
          display: flex;
          gap: 12px;
          margin-bottom: 20px;
        }

        .step {
          flex: 1;
          padding: 12px;
          background: #1f2229;
          border: 1px solid #2a2d38;
          border-radius: 8px;
          text-align: center;
          color: #6b7280;
          font-size: 14px;
          font-weight: 600;
        }

        .step.active {
          background: #de5519;
          border-color: #de5519;
          color: #ffffff;
        }

        .body__search {
          margin-bottom: 16px;
        }

        .search-bar {
          width: 100%;
          padding: 12px 16px;
          background: #2a2d35;
          border: 1px solid #34373e;
          border-radius: 8px;
          color: #ffffff;
          font-size: 14px;
          transition: border-color 0.2s;
        }

        .search-bar::placeholder {
          color: #6b7280;
        }

        .items {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(100px, 1fr));
          gap: 12px;
          min-height: 200px;
        }

        .item-with-quantity {
          position: relative;
        }

        .quantity-controls {
          position: absolute;
          bottom: 4px;
          left: 50%;
          transform: translateX(-50%);
          display: flex;
          align-items: center;
          gap: 4px;
          background: rgba(0, 0, 0);
          border: 1px solid #de5519;
          border-radius: 6px;
          padding: 4px 6px;
          z-index: 10;
        }

        .qty-btn {
          background: #de5519;
          border: none;
          color: white;
          width: 20px;
          height: 20px;
          border-radius: 4px;
          cursor: pointer;
          font-size: 16px;
          font-weight: bold;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: background 0.2s;
          padding: 0;
          line-height: 1;
        }

        .qty-btn:hover:not(:disabled) {
          background: #ff6b2c;
        }

        .qty-btn:disabled {
          background: #6b7280;
          cursor: not-allowed;
          opacity: 0.5;
        }

        .qty-display {
          color: white;
          font-size: 14px;
          font-weight: 600;
          min-width: 20px;
          text-align: center;
        }

        .available-badge {
          position: absolute;
          top: 4px;
          right: 4px;
          background: rgba(0, 0, 0, 0.8);
          border: 1px solid #6b7280;
          color: #ffffff;
          font-size: 11px;
          font-weight: 600;
          padding: 2px 6px;
          border-radius: 4px;
          z-index: 5;
        }

        .no-items {
          grid-column: 1 / -1;
          text-align: center;
          color: #6b7280;
          padding: 40px;
        }

        .footer {
          border-top: 1px solid #34373e;
          padding: 20px 24px;
          background: #191c25;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
        }

        .footer__block {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .checkbox-label {
          display: flex;
          align-items: center;
          gap: 8px;
          cursor: pointer;
          color: #ffffff;
          font-size: 14px;
          white-space: nowrap;
          padding: 10px 16px;
          background: #1f2229;
          border: 1px solid #2a2d38;
          border-radius: 8px;
        }

        .checkbox-label input[type='checkbox'] {
          cursor: pointer;
          width: 16px;
          height: 16px;
        }

        .username-input,
        .message-input {
          padding: 10px 14px;
          background: #1f2229;
          border: 1px solid #2a2d38;
          border-radius: 8px;
          color: #ffffff;
          font-size: 14px;
          font-family: 'Montserrat', sans-serif;
          outline: none;
          transition: border-color 0.2s;
        }

        .username-input {
          width: 150px;
        }

        .message-input {
          width: 200px;
        }

        .username-input:focus,
        .message-input:focus {
          border-color: #de5519;
        }

        .username-input::placeholder,
        .message-input::placeholder {
          color: #737985;
        }

        .cost {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 10px 16px;
          background: #1f2229;
          border: 1px solid #2a2d38;
          border-radius: 8px;
          color: #ffffff;
          font-size: 18px;
          font-weight: 600;
        }

        .cost img {
          width: 18px;
          height: 18px;
        }

        .cost p {
          margin: 0;
          white-space: nowrap;
          font-variant-numeric: tabular-nums;
        }

        .gray {
          color: #6b7280;
          font-size: 14px;
        }

        .button-green,
        .button-gray {
          padding: 12px 24px;
          border: none;
          border-radius: 8px;
          color: #ffffff;
          font-size: 14px;
          font-weight: 600;
          font-family: 'Montserrat', sans-serif;
          cursor: pointer;
          transition: transform 0.2s;
          white-space: nowrap;
          min-width: 120px;
        }

        .button-green {
          background: #05b429;
        }

        .button-gray {
          background: #34373e;
        }

        .button-green:hover:not(:disabled),
        .button-gray:hover:not(:disabled) {
          transform: translateY(-2px);
        }

        .button-green:disabled,
        .button-gray:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        @media (max-width: 768px) {
          .trade-create {
            width: 95%;
            max-height: 90vh;
          }

          .header {
            padding: 16px 20px;
          }

          .body {
            padding: 16px 20px;
          }

          .items {
            grid-template-columns: repeat(auto-fill, minmax(85px, 1fr));
            gap: 10px;
          }

          .footer {
            padding: 16px 20px;
            flex-direction: column;
            align-items: stretch;
          }

          .footer__block {
            flex-wrap: wrap;
          }

          .username-input,
          .message-input {
            flex: 1;
            min-width: 150px;
          }

          .button-green,
          .button-gray {
            width: 100%;
          }
        }
      `}</style>
    </>
  );
}

export default CreateTradeModal;
