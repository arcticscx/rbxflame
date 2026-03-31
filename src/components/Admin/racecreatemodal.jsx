import { createSignal, createEffect, For, Show } from 'solid-js';
import { authedAPI, createNotification } from '../../util/api';
import SquareItem from '../Items/squareitem';

function RaceCreateModal(props) {
  const [taxInventory, setTaxInventory] = createSignal([]);
  const [selectedItems, setSelectedItems] = createSignal({
    1: null,
    2: null,
    3: null,
    4: null,
    5: null,
    6: null,
    7: null,
    8: null,
    9: null,
    10: null,
  });
  const [numPrizes, setNumPrizes] = createSignal(3);
  const [durationDays, setDurationDays] = createSignal(7);
  const [loading, setLoading] = createSignal(false);
  const [inventoryLoading, setInventoryLoading] = createSignal(false);
  const [searchQuery, setSearchQuery] = createSignal('');

  // Fetch tax receiver inventory for selected game
  const fetchTaxInventory = async () => {
    try {
      setInventoryLoading(true);
      const response = await authedAPI(
        `/races/admin/items/${props.game}`,
        'GET'
      );
      setTaxInventory(response.items || []);
    } catch (error) {
      console.error('Error fetching inventory:', error);
      createNotification('error', 'Failed to load tax inventory');
    } finally {
      setInventoryLoading(false);
    }
  };

  createEffect(() => {
    if (props.game) {
      fetchTaxInventory();
      const initItems = {};
      for (let i = 1; i <= 10; i++) {
        initItems[i] = null;
      }
      setSelectedItems(initItems);
      setSearchQuery('');
    }
  });

  const filteredItems = () => {
    const query = searchQuery().toLowerCase();
    return taxInventory()
      .filter((item) => {
        const nameMatches = item.itemName?.toLowerCase().includes(query);
        return nameMatches;
      })
      .sort((a, b) => b.value - a.value);
  };

  const selectItemForPosition = (position, item) => {
    if (!item) {
      setSelectedItems({ ...selectedItems(), [position]: null });
      return;
    }

    // Check if item is already selected for another position
    const alreadySelected = Object.entries(selectedItems()).some(
      ([pos, selectedItem]) =>
        pos !== position.toString() &&
        selectedItem?.itemDictId === item.itemDictId
    );

    if (alreadySelected) {
      createNotification('error', 'Item already selected for another position');
      return;
    }

    setSelectedItems({ ...selectedItems(), [position]: item });
  };

  const createRace = async () => {
    const items = selectedItems();

    // Check if at least positions 1-3 are filled
    if (!items[1] || !items[2] || !items[3]) {
      createNotification(
        'error',
        'Please select prizes for at least positions 1-3'
      );
      return;
    }

    // Gather all selected prizes (up to numPrizes)
    const prizes = [];
    for (let i = 1; i <= numPrizes(); i++) {
      if (items[i]) {
        prizes.push({ position: i, itemDictId: items[i].itemDictId });
      }
    }

    if (prizes.length === 0) {
      createNotification('error', 'Please select at least one prize');
      return;
    }

    if (durationDays() < 1 || durationDays() > 30) {
      createNotification('error', 'Duration must be between 1 and 30 days');
      return;
    }

    setLoading(true);
    try {
      const response = await authedAPI('/races/admin/create', 'POST', {
        game: props.game,
        durationDays: durationDays(),
        prizes,
      });

      if (response.success) {
        createNotification('success', 'Race created successfully!');
        props.close();
        props.onSuccess?.();
      } else {
        createNotification('error', response.error || 'Failed to create race');
      }
    } catch (error) {
      console.error('Error creating race:', error);
      createNotification('error', 'Failed to create race');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div class="modal-backdrop fadein" onClick={() => props.close()}>
      <div class="modal-content" onClick={(e) => e.stopPropagation()}>
        <div class="modal-header">
          <h2 class="modal-title">Create Race - {props.game?.toUpperCase()}</h2>
          <button class="modal-close" onClick={() => props.close()}>
            ✕
          </button>
        </div>

        <div class="modal-body">
          <div class="form-section">
            <label>Number of Prizes (1-10):</label>
            <div class="input-wrapper">
              <input
                type="number"
                min="1"
                max="10"
                value={numPrizes()}
                onInput={(e) => setNumPrizes(parseInt(e.target.value) || 3)}
                class="input"
              />
            </div>
          </div>

          <div class="form-section">
            <label>Duration (days):</label>
            <div class="input-wrapper">
              <input
                type="number"
                min="1"
                max="30"
                value={durationDays()}
                onInput={(e) => setDurationDays(parseInt(e.target.value))}
                class="input"
              />
            </div>
          </div>

          <Show when={inventoryLoading()}>
            <p
              style={{
                textAlign: 'center',
                color: '#7e8495',
                margin: '20px 0',
              }}
            >
              Loading inventory...
            </p>
          </Show>

          <Show when={!inventoryLoading()}>
            <div class="prize-selection">
              <h4>Select Prizes (First {numPrizes()} positions)</h4>
              <div class="prize-boxes">
                <For
                  each={Array.from({ length: numPrizes() }, (_, i) => i + 1)}
                >
                  {(position) => (
                    <div class="prize-box">
                      <div class="prize-box-header">
                        <span class="pos-label">#{position}</span>
                        <Show when={selectedItems()[position]}>
                          <button
                            onClick={() =>
                              selectItemForPosition(position, null)
                            }
                            class="remove-btn"
                          >
                            ✕
                          </button>
                        </Show>
                      </div>
                      <Show
                        when={selectedItems()[position]}
                        fallback={<p class="empty-text">Select item below</p>}
                      >
                        <div class="selected-item-display">
                          <p class="sel-name">
                            {selectedItems()[position].itemName}
                          </p>
                          <p class="sel-value">
                            {Number(
                              selectedItems()[position].value || 0
                            ).toLocaleString()}
                          </p>
                        </div>
                      </Show>
                    </div>
                  )}
                </For>
              </div>
            </div>

            <div class="inventory-container">
              <div class="inventory-header">
                <h4>Available Items</h4>
                <span class="count">{filteredItems().length} items</span>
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
              <div class="items">
                <For each={filteredItems()}>
                  {(item) => {
                    const isSelected = () =>
                      Object.values(selectedItems()).some(
                        (sel) => sel?.itemDictId === item.itemDictId
                      );

                    return (
                      <SquareItem
                        value={item.value}
                        img={item.image_url}
                        name={item.itemName}
                        game={props.game}
                        active={isSelected()}
                        click={() => {
                          if (!isSelected()) {
                            // Find first empty position up to numPrizes
                            const emptyPos = Array.from(
                              { length: numPrizes() },
                              (_, i) => i + 1
                            ).find((pos) => !selectedItems()[pos]);
                            if (emptyPos) {
                              selectItemForPosition(emptyPos, item);
                            } else {
                              createNotification(
                                'info',
                                'All positions filled'
                              );
                            }
                          }
                        }}
                      />
                    );
                  }}
                </For>
              </div>
            </div>
          </Show>

          <div class="modal-footer">
            <button
              class="btn-submit"
              onClick={createRace}
              disabled={loading() || inventoryLoading()}
            >
              {loading() ? 'Creating...' : 'Create Race'}
            </button>
            <button class="btn-cancel-action" onClick={() => props.close()}>
              Cancel
            </button>
          </div>
        </div>
      </div>

      <style jsx>{`
        .modal-backdrop {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0, 0, 0, 0.7);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1000;
          backdrop-filter: blur(4px);
        }

        .modal-content {
          background: #1a1d26;
          border: 1px solid #2a2d38;
          border-radius: 12px;
          width: 85%;
          max-width: 850px;
          max-height: 85vh;
          overflow-y: auto;
          box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
        }

        .modal-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 24px;
          border-bottom: 1px solid #2a2d38;
        }

        .modal-title {
          font-size: 20px;
          font-weight: 600;
          color: #fff;
          margin: 0;
          text-transform: uppercase;
        }

        .modal-close {
          background: transparent;
          border: none;
          color: #7e8495;
          font-size: 24px;
          font-weight: 600;
          cursor: pointer;
          padding: 0;
          width: 32px;
          height: 32px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 4px;
          transition: all 0.2s;
        }

        .modal-close:hover {
          background: #2a2d38;
          color: #fff;
        }

        .modal-body {
          padding: 24px;
        }

        .form-section {
          margin-bottom: 24px;
        }

        .form-section label {
          display: block;
          margin-bottom: 8px;
          color: #c0c3cc;
          font-size: 14px;
          font-weight: 600;
        }

        .input-wrapper {
          display: flex;
          align-items: center;
          height: 42px;
          padding: 10px 12px;
          border-radius: 6px;
          background: #191c25;
          border: 1px solid #2a2d38;
          max-width: 200px;
          transition: border-color 0.2s;
        }

        .input-wrapper:focus-within {
          border-color: #ff8c32;
        }

        .input {
          width: 100%;
          height: 100%;
          background: transparent;
          border: none;
          outline: none;
          font-family: 'Montserrat', sans-serif;
          font-weight: 600;
          color: white;
          font-size: 14px;
        }

        .prize-selection {
          margin-bottom: 24px;
        }

        .prize-selection h4 {
          color: #fff;
          font-size: 16px;
          font-weight: 600;
          margin: 0 0 12px 0;
        }

        .prize-boxes {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
          gap: 12px;
          max-height: 350px;
          overflow-y: auto;
          padding: 4px;
        }

        .prize-box {
          background: #191c25;
          border: 1px solid #2a2d38;
          border-radius: 6px;
          padding: 12px;
          min-height: 90px;
        }

        .prize-box-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 8px;
        }

        .pos-label {
          background: #ff8c32;
          color: #fff;
          padding: 3px 8px;
          border-radius: 3px;
          font-weight: 700;
          font-size: 11px;
        }

        .remove-btn {
          background: #e74c3c;
          color: #fff;
          border: none;
          padding: 3px 8px;
          border-radius: 3px;
          cursor: pointer;
          font-size: 11px;
          font-weight: 600;
          transition: opacity 0.2s;
        }

        .remove-btn:hover {
          opacity: 0.9;
        }

        .empty-text {
          color: #666;
          font-size: 12px;
          font-style: italic;
          margin: 0;
        }

        .selected-item-display {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .sel-name {
          color: #fff;
          font-size: 13px;
          font-weight: 500;
          margin: 0;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .sel-value {
          color: #7e8495;
          font-size: 12px;
          margin: 0;
        }

        .inventory-container {
          margin-top: 24px;
        }

        .inventory-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 12px;
        }

        .inventory-header h4 {
          color: #fff;
          font-size: 16px;
          font-weight: 600;
          margin: 0;
        }

        .count {
          color: #7e8495;
          font-size: 13px;
          font-weight: 600;
        }

        .body__search {
          margin-bottom: 16px;
        }

        .search-bar {
          width: 100%;
          height: 42px;
          background: #191c25;
          border: 1px solid #2a2d38;
          border-radius: 6px;
          padding: 0 16px;
          color: #fff;
          font-family: 'Montserrat', sans-serif;
          font-size: 14px;
          font-weight: 500;
          outline: none;
          transition: border-color 0.2s;
        }

        .search-bar::placeholder {
          color: #7e8495;
        }

        .search-bar:focus {
          border-color: #ff8c32;
        }

        .items {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(110px, 1fr));
          gap: 15px;
          padding: 12px;
          background: #191c25;
          border: 1px solid #2a2d38;
          border-radius: 6px;
          max-height: 200px;
          overflow-y: auto;
        }

        .modal-footer {
          display: flex;
          gap: 10px;
          justify-content: flex-end;
          margin-top: 24px;
          padding-top: 20px;
          border-top: 1px solid #2a2d38;
        }

        .btn-submit,
        .btn-cancel-action {
          padding: 12px 24px;
          border: none;
          border-radius: 6px;
          font-size: 14px;
          font-weight: 600;
          font-family: 'Montserrat', sans-serif;
          cursor: pointer;
          transition: opacity 0.2s;
        }

        .btn-submit {
          background: #ff8c32;
          color: #fff;
        }

        .btn-cancel-action {
          background: #2a2d38;
          color: #fff;
        }

        .btn-submit:hover:not(:disabled),
        .btn-cancel-action:hover {
          opacity: 0.9;
        }

        .btn-submit:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        @media (max-width: 768px) {
          .prize-boxes {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  );
}

export default RaceCreateModal;
