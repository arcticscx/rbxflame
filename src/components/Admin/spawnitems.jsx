import { createResource, createSignal, For, Show } from 'solid-js';
import { getCents } from '../../util/balance';
import { authedAPI, createNotification } from '../../util/api';
import SquareItem from '../Items/squareitem';
import Loader from '../Loader/loader';

function SpawnItems(props) {
  const [items, { mutate }] = createResource(fetchItems);
  const [selectedItems, setSelectedItems] = createSignal([]); // Array of {item, quantity}
  const [searchQuery, setSearchQuery] = createSignal('');
  const [targetUsername, setTargetUsername] = createSignal('');
  const [selectedGame, setSelectedGame] = createSignal('SAB');

  function updateQuantity(itemId, delta) {
    setSelectedItems((prev) => {
      const existing = prev.find((i) => i.item.id === itemId);
      const availableItem = items().find((item) => item.id === itemId);

      if (!availableItem) return prev;

      if (existing) {
        const totalItems = prev.reduce((sum, i) => sum + i.quantity, 0);
        const newQty = existing.quantity + delta;
        if (newQty <= 0) {
          return prev.filter((i) => i.item.id !== itemId);
        }
        if (totalItems + delta > 50) {
          createNotification('error', 'Total items cannot exceed 50.');
          return prev;
        }
        if (newQty > 99) {
          return prev;
        }
        return prev.map((i) =>
          i.item.id === itemId ? { ...i, quantity: newQty } : i
        );
      } else if (delta > 0) {
        const totalItems = prev.reduce((sum, i) => sum + i.quantity, 0);
        if (totalItems >= 50) {
          createNotification('error', 'Total items cannot exceed 50.');
          return prev;
        }
        return [...prev, { item: availableItem, quantity: 1 }];
      }
      return prev;
    });
  }

  function getQuantity(itemId) {
    return selectedItems().find((i) => i.item.id === itemId)?.quantity || 0;
  }

  function calculateTotalValue() {
    return selectedItems().reduce((total, selected) => {
      const itemValue =
        selected.item && typeof selected.item.value === 'number'
          ? selected.item.value
          : 0;
      return total + itemValue * selected.quantity;
    }, 0);
  }

  function getTotalItemCount() {
    return selectedItems().reduce(
      (sum, selected) => sum + selected.quantity,
      0
    );
  }

  async function fetchItems() {
    try {
      let res = await authedAPI('/admin/users/items/all', 'GET', null);
      if (!res || !Array.isArray(res)) return [];
      return res;
    } catch (e) {
      console.error('Error fetching items:', e);
      return [];
    }
  }

  const filteredItems = () => {
    try {
      const itemsList = items();

      // Return empty if no items loaded yet
      if (!itemsList || !Array.isArray(itemsList) || itemsList.length === 0) {
        return [];
      }

      // Get search query safely with null check
      const rawQuery = searchQuery();
      const query = (rawQuery || '').toLowerCase();
      const game = selectedGame();

      // Filter items - always check for valid name property and game
      const validItems = itemsList.filter((item) => {
        return (
          item &&
          item.name &&
          typeof item.name === 'string' &&
          item.game === game
        );
      });

      // If no search query, return all valid items sorted
      if (!query) {
        return validItems.sort((a, b) => {
          const aValue = typeof a.value === 'number' ? a.value : 0;
          const bValue = typeof b.value === 'number' ? b.value : 0;
          return bValue - aValue;
        });
      }

      // Filter with search query
      return validItems
        .filter((item) => {
          const itemNameLower = (item.name || '').toLowerCase();
          return itemNameLower.includes(query);
        })
        .sort((a, b) => {
          const aValue = typeof a.value === 'number' ? a.value : 0;
          const bValue = typeof b.value === 'number' ? b.value : 0;
          return bValue - aValue;
        });
    } catch (error) {
      console.error('Error in filteredItems:', error);
      return [];
    }
  };

  const isLoading = () => {
    const itemsList = items();
    return (
      items.loading ||
      !itemsList ||
      !Array.isArray(itemsList) ||
      itemsList.length === 0
    );
  };

  async function handleSpawn() {
    const username = targetUsername().trim();
    if (!username) {
      createNotification('error', 'Please enter a username.');
      return;
    }

    try {
      // Look up user by username
      const res = await authedAPI(
        `/admin/users?search=${encodeURIComponent(username)}&page=1`,
        'GET',
        null
      );

      if (!res || !res.data || res.data.length === 0) {
        createNotification('error', `User "${username}" not found.`);
        return;
      }

      // Find exact match (case-insensitive)
      const user = res.data.find(
        (u) => u.username.toLowerCase() === username.toLowerCase()
      );

      if (!user) {
        createNotification('error', `User "${username}" not found.`);
        return;
      }

      const totalItemCount = getTotalItemCount();
      const isConfirmed = window.confirm(
        `Are you sure you want to spawn ${totalItemCount} items for ${user.username}?`
      );

      if (!isConfirmed) return;

      // Duplicate items based on quantity
      const itemsToSpawn = [];
      selectedItems().forEach((selected) => {
        for (let i = 0; i < selected.quantity; i++) {
          itemsToSpawn.push({ itemDictId: selected.item.id });
        }
      });

      let spawnRes = await authedAPI(
        `/admin/users/${user.id}/spawnItems`,
        'POST',
        JSON.stringify({
          items: itemsToSpawn,
        }),
        true
      );

      if (spawnRes.success) {
        createNotification(
          'success',
          `Successfully spawned ${totalItemCount} items for ${user.username}!`
        );
        setSelectedItems([]);
        setTargetUsername('');
        props?.close();
      } else {
        createNotification(
          'error',
          spawnRes.message || 'Failed to spawn items.'
        );
      }
    } catch (error) {
      console.error('Error spawning items:', error);
      createNotification('error', 'An error occurred while spawning items.');
    }
  }

  return (
    <>
      <div class="modal fadein" onClick={() => props.close()}>
        <div class="coinflip-create" onClick={(e) => e.stopPropagation()}>
          <div class="header">
            <p class="title">Spawn Items</p>
            <button class="close" onClick={() => props.close()}>
              ✕
            </button>
          </div>

          <div class="body">
            <div class="body__search">
              <input
                type="text"
                placeholder="Enter username to spawn items for..."
                value={targetUsername() || ''}
                onInput={(e) => setTargetUsername(e?.target?.value || '')}
                className="search-bar username-input"
              />
              <div class="search-row">
                <input
                  type="text"
                  placeholder="Search items..."
                  value={searchQuery() || ''}
                  onInput={(e) => setSearchQuery(e?.target?.value || '')}
                  className="search-bar"
                />
                <select
                  class="game-filter"
                  value={selectedGame()}
                  onChange={(e) => {
                    setSelectedGame(e.target.value);
                    setSelectedItems([]); // Clear selection when changing games
                  }}
                >
                  <option value="SAB">SAB</option>
                  <option value="SD">SD</option>
                </select>
              </div>
            </div>
            <div class="items">
              <Show when={!isLoading()} fallback={<Loader />}>
                <For each={filteredItems()}>
                  {(item) => {
                    // Extra safety check before rendering
                    if (!item || !item.id || !item.name) {
                      return null;
                    }

                    const qty = () => getQuantity(item.id);

                    return (
                      <div class="item-with-quantity">
                        <SquareItem
                          value={item.value || 0}
                          img={item.image_url || ''}
                          name={item.name}
                          game={selectedGame()}
                          active={qty() > 0}
                          click={() => updateQuantity(item.id, 1)}
                        />
                        <Show when={qty() > 0}>
                          <div class="quantity-controls">
                            <button
                              class="qty-btn"
                              onClick={(e) => {
                                e.stopPropagation();
                                updateQuantity(item.id, -1);
                              }}
                            >
                              −
                            </button>
                            <span class="qty-display">{qty()}</span>
                            <button
                              class="qty-btn"
                              onClick={(e) => {
                                e.stopPropagation();
                                updateQuantity(item.id, 1);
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
          </div>

          <div class="footer">
            <div className="footer__block">
              <div class="selected info">
                <p style="white-space: nowrap;">
                  ITEMS {getTotalItemCount()}/50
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

              <button className="button-blue join" onClick={handleSpawn}>
                Spawn Items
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
          width: 105vw;
          height: 100vh;
          background: rgba(0, 0, 0, 0.4);
          backdrop-filter: blur(5px);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1001;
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
            max-height: 90vh;
          }

          .search-row {
            flex-direction: column;
          }

          .game-filter {
            width: 100%;
          }
        }

        .header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 16px 20px;
          border-bottom: 1px solid #34373e;
        }

        .title {
          font-weight: 600;
          font-size: 18px;
          color: #fff;
        }

        .close {
          background: none;
          border: none;
          color: #9a9ea6;
          font-size: 24px;
          cursor: pointer;
          transition: color 0.2s;
        }

        .close:hover {
          color: #fff;
        }

        .body {
          display: flex;
          flex-direction: column;
          gap: 16px;
          padding: 20px;
          overflow-y: auto;
          flex: 1;
        }

        .body__search {
          display: flex;
          flex-direction: column;
          gap: 12px;
          align-items: stretch;
        }

        .search-row {
          display: flex;
          gap: 12px;
          align-items: center;
        }

        .username-input:focus {
          outline: none;
        }

        .search-bar {
          flex: 1;
          padding: 10px 16px;
          background: #1f222b;
          border: 1px solid #34373e;
          border-radius: 8px;
          color: #fff;
          font-size: 14px;
          font-family: 'Montserrat', sans-serif;
        }

        .search-bar:focus {
          outline: none;
        }

        .game-filter {
          padding: 10px 16px;
          background: #1f222b;
          border: 1px solid #34373e;
          border-radius: 8px;
          color: #fff;
          font-size: 14px;
          cursor: pointer;
          min-width: 120px;
          font-family: 'Montserrat', sans-serif;
          font-weight: 500;
        }

        .game-filter:focus {
          outline: none;
        }

        .items {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(90px, 1fr));
          gap: 20px;
          padding: 8px;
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

        @media (max-width: 768px) {
          .items {
            grid-template-columns: repeat(auto-fill, minmax(70px, 1fr));
            gap: 8px;
          }
        }

        .footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 16px 20px;
          border-top: 1px solid #34373e;
          background: #1a1d26;
        }

        .footer__block {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .selected {
          padding: 8px 16px;
          background: #1f222b;
          border: 1px solid #34373e;
          border-radius: 8px;
        }

        .selected p {
          color: #9a9ea6;
          font-size: 13px;
          font-weight: 500;
        }

        .cost {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 8px 16px;
          background: #1f222b;
          border: 1px solid #34373e;
          border-radius: 8px;
        }

        .cost p {
          color: #fff;
          font-size: 14px;
          font-weight: 600;
        }

        .cost .gray {
          color: #9a9ea6;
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
      `}</style>
    </>
  );
}

export default SpawnItems;
