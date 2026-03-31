import { createSignal, createResource, Show, For, onCleanup } from 'solid-js';
import { authedAPI, createNotification } from '../../util/api';
import Loader from '../../components/Loader/loader';
import { useUser } from '../../contexts/usercontext';

function Vault() {
  const [selectedItems, setSelectedItems] = createSignal([]);
  const [selectedVaultItems, setSelectedVaultItems] = createSignal([]);
  const [duration, setDuration] = createSignal(10);
  const [isStoring, setIsStoring] = createSignal(false);
  const [isRetrieving, setIsRetrieving] = createSignal(false);
  const [user, { refetch: refetchUser }] = useUser();

  // Fetch user's inventory
  const [inventory, { refetch: refetchInventory }] = createResource(
    async () => {
      const res = await authedAPI('/user/inventory', 'GET', null);
      if (res.error) return [];
      return res;
    }
  );

  // Fetch vault items
  const [vaultItems, { refetch: refetchVault }] = createResource(async () => {
    const res = await authedAPI('/vault', 'GET', null);
    if (res.error) return [];
    return res;
  });

  // Update countdown timers every second
  const interval = setInterval(() => {
    refetchVault();
  }, 1000);

  onCleanup(() => clearInterval(interval));

  function toggleItemSelection(itemId) {
    if (selectedItems().includes(itemId)) {
      setSelectedItems(selectedItems().filter((id) => id !== itemId));
    } else {
      setSelectedItems([...selectedItems(), itemId]);
    }
  }

  function toggleVaultItemSelection(vaultId) {
    if (selectedVaultItems().includes(vaultId)) {
      setSelectedVaultItems(
        selectedVaultItems().filter((id) => id !== vaultId)
      );
    } else {
      setSelectedVaultItems([...selectedVaultItems(), vaultId]);
    }
  }

  async function storeItems() {
    if (selectedItems().length === 0) {
      createNotification('error', 'Please select items to store');
      return;
    }

    setIsStoring(true);
    const res = await authedAPI('/vault/store', 'POST', {
      itemIds: selectedItems(),
      duration: duration(),
    });
    setIsStoring(false);

    if (res.error) {
      createNotification('error', res.error);
      return;
    }

    createNotification('success', 'Items stored in vault');
    setSelectedItems([]);
    refetchInventory();
    refetchVault();
    refetchUser();
  }

  async function retrieveItems() {
    if (selectedVaultItems().length === 0) {
      createNotification('error', 'Please select items to retrieve');
      return;
    }

    setIsRetrieving(true);
    const res = await authedAPI('/vault/retrieve', 'POST', {
      vaultIds: selectedVaultItems(),
    });
    setIsRetrieving(false);

    if (res.error) {
      createNotification('error', res.error);
      return;
    }

    createNotification('success', 'Items retrieved from vault');
    setSelectedVaultItems([]);
    refetchInventory();
    refetchVault();
    refetchUser();
  }

  function getTimeRemaining(retrievableAt) {
    const now = new Date();
    const target = new Date(retrievableAt);
    const diff = target - now;

    if (diff <= 0) return 'Ready';

    const minutes = Math.floor(diff / 60000);
    const seconds = Math.floor((diff % 60000) / 1000);

    if (minutes > 0) {
      return `${minutes}m ${seconds}s`;
    }
    return `${seconds}s`;
  }

  function isRetrievable(retrievableAt) {
    return new Date(retrievableAt) <= new Date();
  }

  return (
    <div class="vault-container">
      <div class="vault-header">
        <h1>Item Vault</h1>
        <p>Store items safely for a set period of time</p>
      </div>

      <div class="vault-content">
        {/* Store Items Section */}
        <div class="vault-section">
          <div class="section-header">
            <h2>Your Inventory</h2>
            <div class="duration-selector">
              <label>Storage Duration:</label>
              <select
                value={duration()}
                onChange={(e) => setDuration(Number(e.target.value))}
              >
                <option value={10}>10 Minutes</option>
                <option value={30}>30 Minutes</option>
                <option value={60}>1 Hour</option>
              </select>
            </div>
          </div>

          <Show
            when={!inventory.loading}
            fallback={
              <div class="loader-container">
                <Loader />
              </div>
            }
          >
            <Show
              when={inventory()?.length > 0}
              fallback={
                <div class="empty-state">
                  <p>No items in inventory</p>
                </div>
              }
            >
              <div class="items-grid">
                <For each={inventory()}>
                  {(item) => (
                    <div
                      class={`item-card ${
                        selectedItems().includes(item.itemId) ? 'selected' : ''
                      }`}
                      onClick={() => toggleItemSelection(item.itemId)}
                    >
                      <img src={item.image_url} alt={item.name} />
                      <div class="item-info">
                        <p class="item-name">{item.name}</p>
                        <p class="item-value">${item.value.toFixed(2)}</p>
                      </div>
                    </div>
                  )}
                </For>
              </div>

              <div class="action-bar">
                <p class="selected-count">
                  {selectedItems().length} item(s) selected
                </p>
                <button
                  class="store-btn"
                  onClick={storeItems}
                  disabled={isStoring() || selectedItems().length === 0}
                >
                  {isStoring() ? 'Storing...' : 'Store Items'}
                </button>
              </div>
            </Show>
          </Show>
        </div>

        {/* Vault Items Section */}
        <div class="vault-section">
          <div class="section-header">
            <h2>Vault Storage</h2>
          </div>

          <Show
            when={!vaultItems.loading}
            fallback={
              <div class="loader-container">
                <Loader />
              </div>
            }
          >
            <Show
              when={vaultItems()?.length > 0}
              fallback={
                <div class="empty-state">
                  <p>No items in vault</p>
                </div>
              }
            >
              <div class="items-grid">
                <For each={vaultItems()}>
                  {(item) => {
                    const retrievable = isRetrievable(item.retrievableAt);
                    return (
                      <div
                        class={`item-card ${
                          selectedVaultItems().includes(item.vaultId)
                            ? 'selected'
                            : ''
                        } ${retrievable ? 'retrievable' : 'locked'}`}
                        onClick={() =>
                          retrievable && toggleVaultItemSelection(item.vaultId)
                        }
                      >
                        <img src={item.image_url} alt={item.name} />
                        <div class="item-info">
                          <p class="item-name">{item.name}</p>
                          <p class="item-value">${item.value.toFixed(2)}</p>
                          <p class="time-remaining">
                            {getTimeRemaining(item.retrievableAt)}
                          </p>
                        </div>
                        {!retrievable && (
                          <div class="lock-overlay">
                            <svg
                              width="24"
                              height="24"
                              viewBox="0 0 24 24"
                              fill="none"
                            >
                              <path
                                d="M12 2C9.243 2 7 4.243 7 7v3H6c-1.103 0-2 .897-2 2v8c0 1.103.897 2 2 2h12c1.103 0 2-.897 2-2v-8c0-1.103-.897-2-2-2h-1V7c0-2.757-2.243-5-5-5zm6 10 .002 8H6v-8h12zm-9-2V7c0-1.654 1.346-3 3-3s3 1.346 3 3v3H9z"
                                fill="currentColor"
                              />
                            </svg>
                          </div>
                        )}
                      </div>
                    );
                  }}
                </For>
              </div>

              <div class="action-bar">
                <p class="selected-count">
                  {selectedVaultItems().length} item(s) selected
                </p>
                <button
                  class="retrieve-btn"
                  onClick={retrieveItems}
                  disabled={isRetrieving() || selectedVaultItems().length === 0}
                >
                  {isRetrieving() ? 'Retrieving...' : 'Retrieve Items'}
                </button>
              </div>
            </Show>
          </Show>
        </div>
      </div>

      <style jsx>{`
        .vault-container {
          width: 100%;
          max-width: 1400px;
          margin: 0 auto;
          padding: 20px;
        }

        .vault-header {
          text-align: center;
          margin-bottom: 40px;
        }

        .vault-header h1 {
          font-size: 2.5rem;
          font-weight: 700;
          background: linear-gradient(
            135deg,
            var(--primary-color),
            var(--secondary-color)
          );
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          margin-bottom: 10px;
        }

        .vault-header p {
          color: #9ca3af;
          font-size: 1.1rem;
        }

        .vault-content {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 30px;
        }

        .vault-section {
          background: #1a1d26;
          border: 1px solid #34373e;
          border-radius: 12px;
          padding: 24px;
        }

        .section-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 20px;
        }

        .section-header h2 {
          font-size: 1.5rem;
          font-weight: 600;
          color: #fff;
        }

        .duration-selector {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .duration-selector label {
          color: #9ca3af;
          font-size: 0.9rem;
        }

        .duration-selector select {
          background: #0f1117;
          border: 1px solid #34373e;
          border-radius: 6px;
          padding: 8px 12px;
          color: #fff;
          cursor: pointer;
          outline: none;
        }

        .duration-selector select:hover {
          border-color: var(--primary-color);
        }

        .loader-container {
          display: flex;
          justify-content: center;
          padding: 40px 0;
        }

        .empty-state {
          text-align: center;
          padding: 60px 20px;
          color: #6b7280;
        }

        .items-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
          gap: 12px;
          margin-bottom: 20px;
          max-height: 500px;
          overflow-y: auto;
          padding-right: 8px;
        }

        .items-grid::-webkit-scrollbar {
          width: 6px;
        }

        .items-grid::-webkit-scrollbar-track {
          background: #0f1117;
          border-radius: 10px;
        }

        .items-grid::-webkit-scrollbar-thumb {
          background: #34373e;
          border-radius: 10px;
        }

        .item-card {
          position: relative;
          background: #0f1117;
          border: 2px solid #34373e;
          border-radius: 8px;
          padding: 12px;
          cursor: pointer;
          transition: all 0.2s;
        }

        .item-card:hover {
          border-color: var(--primary-color);
          transform: translateY(-2px);
        }

        .item-card.selected {
          border-color: var(--primary-color);
          background: rgba(var(--primary-color-rgb), 0.1);
        }

        .item-card.locked {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .item-card.locked:hover {
          transform: none;
        }

        .item-card.retrievable {
          border-color: #10b981;
        }

        .item-card.retrievable.selected {
          background: rgba(16, 185, 129, 0.1);
        }

        .item-card img {
          width: 100%;
          height: 100px;
          object-fit: contain;
          margin-bottom: 8px;
        }

        .item-info {
          text-align: center;
        }

        .item-name {
          font-size: 0.85rem;
          color: #fff;
          margin-bottom: 4px;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .item-value {
          font-size: 0.9rem;
          font-weight: 600;
          color: var(--primary-color);
        }

        .time-remaining {
          font-size: 0.8rem;
          color: #9ca3af;
          margin-top: 4px;
        }

        .lock-overlay {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0, 0, 0, 0.6);
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 8px;
          color: #fff;
        }

        .action-bar {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 16px;
          background: #0f1117;
          border-radius: 8px;
          border: 1px solid #34373e;
        }

        .selected-count {
          color: #9ca3af;
          font-size: 0.9rem;
        }

        .store-btn,
        .retrieve-btn {
          padding: 10px 24px;
          border-radius: 6px;
          border: none;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s;
          font-size: 0.95rem;
        }

        .store-btn {
          background: var(--primary-color);
          color: #fff;
        }

        .store-btn:hover:not(:disabled) {
          background: var(--secondary-color);
          transform: translateY(-1px);
        }

        .retrieve-btn {
          background: #10b981;
          color: #fff;
        }

        .retrieve-btn:hover:not(:disabled) {
          background: #059669;
          transform: translateY(-1px);
        }

        .store-btn:disabled,
        .retrieve-btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        @media (max-width: 1024px) {
          .vault-content {
            grid-template-columns: 1fr;
          }
        }

        @media (max-width: 768px) {
          .vault-header h1 {
            font-size: 2rem;
          }

          .items-grid {
            grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
          }

          .section-header {
            flex-direction: column;
            align-items: flex-start;
            gap: 12px;
          }
        }
      `}</style>
    </div>
  );
}

export default Vault;
