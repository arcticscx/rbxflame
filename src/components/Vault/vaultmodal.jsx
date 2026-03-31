import {
  createSignal,
  createResource,
  Show,
  For,
  onCleanup,
  onMount,
} from 'solid-js';
import { authedAPI, createNotification } from '../../util/api';
import Loader from '../Loader/loader';
import { useUser } from '../../contexts/usercontextprovider';
import { useGame } from '../../contexts/gamecontext';

function VaultModal(props) {
  const [selectedItems, setSelectedItems] = createSignal([]);
  const [duration, setDuration] = createSignal(10);
  const [isStoring, setIsStoring] = createSignal(false);
  const [user, { refetch: refetchUser }] = useUser();
  const [currentTime, setCurrentTime] = createSignal(Date.now());
  const [game] = useGame();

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

  // Combine inventory and vault items into one list
  function getAllItems() {
    const inv = inventory() || [];
    const vault = vaultItems() || [];

    // Create a map of itemIds from inventory
    const inventoryMap = new Map(inv.map((item) => [item.itemId, item]));

    // Add vault items that aren't in inventory (they're locked)
    const vaultOnlyItems = vault.filter((v) => !inventoryMap.has(v.itemId));

    // Combine and sort by value (highest first)
    return [...inv, ...vaultOnlyItems].sort((a, b) => b.value - a.value);
  }

  // Update current time every second for countdown without refetching
  const interval = setInterval(() => {
    setCurrentTime(Date.now());
  }, 1000);

  onCleanup(() => clearInterval(interval));

  // Create a map of itemId -> vault info for quick lookup
  function getVaultInfo(itemId) {
    const vaultItem = vaultItems()?.find((v) => v.itemId === itemId);
    return vaultItem || null;
  }

  function toggleItemSelection(itemId, isVaulted) {
    // Only allow selection of non-vaulted items
    if (isVaulted) return;

    if (selectedItems().includes(itemId)) {
      setSelectedItems(selectedItems().filter((id) => id !== itemId));
    } else {
      setSelectedItems([...selectedItems(), itemId]);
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

  function getTimeRemaining(retrievableAt) {
    // Trigger update by reading currentTime signal
    currentTime();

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

  return (
    <>
      <div class="modal" onClick={() => props.close()}>
        <div class="vault-modal" onClick={(e) => e.stopPropagation()}>
          <div class="header">
            <p class="title">Item Vault</p>
            <button class="close" onClick={() => props.close()}>
              ✕
            </button>
          </div>

          <div class="body">
            <div class="section-header">
              <p class="section-title">Select items to store in vault</p>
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
              when={!inventory.loading && !vaultItems.loading}
              fallback={
                <div class="loader-container">
                  <Loader />
                </div>
              }
            >
              <Show
                when={getAllItems().length > 0}
                fallback={
                  <div class="empty-state">
                    <p>No items in inventory</p>
                  </div>
                }
              >
                <div class="items-grid">
                  <For each={getAllItems()}>
                    {(item) => {
                      const vaultInfo = getVaultInfo(item.itemId);
                      const isVaulted = !!vaultInfo;

                      return (
                        <div
                          class={`item-card ${
                            selectedItems().includes(item.itemId)
                              ? 'selected'
                              : ''
                          } ${isVaulted ? 'locked' : ''}`}
                          onClick={() =>
                            toggleItemSelection(item.itemId, isVaulted)
                          }
                        >
                          <img src={item.image_url} alt={item.name} />
                          <div class="item-info">
                            <p class="item-name">{item.name}</p>
                            <p class="item-value">{item.value.toFixed(2)}</p>
                            <Show when={isVaulted}>
                              <p class="vault-status on-hold">
                                On Hold{' '}
                                {getTimeRemaining(vaultInfo.retrievableAt)}
                              </p>
                            </Show>
                          </div>
                          {isVaulted && (
                            <div class="lock-overlay">
                              <svg
                                width="20"
                                height="20"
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
                    {selectedItems().length} item(s) selected
                  </p>
                  <button
                    class="action-btn"
                    onClick={storeItems}
                    disabled={isStoring() || selectedItems().length === 0}
                  >
                    {isStoring() ? 'Storing...' : 'Store Items'}
                  </button>
                </div>
              </Show>
            </Show>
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

        .vault-modal {
          max-width: 900px;
          width: 90%;
          height: fit-content;
          min-height: 340px;
          max-height: 90vh;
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

        .section-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 20px;
          gap: 16px;
        }

        .section-title {
          font-size: 15px;
          font-weight: 600;
          color: #b8bcc8;
          margin: 0;
          font-family: 'Montserrat', sans-serif;
        }

        .duration-selector {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .duration-selector label {
          color: #737985;
          font-size: 14px;
          font-weight: 500;
          font-family: 'Montserrat', sans-serif;
        }

        .duration-selector select {
          background: #1f2229;
          border: 1px solid #2a2d38;
          border-radius: 6px;
          padding: 8px 12px;
          color: #ffffff;
          cursor: pointer;
          outline: none;
          font-size: 13px;
          transition: all 0.2s;
          font-family: 'Montserrat', sans-serif;
        }

        .duration-selector select:hover {
          border-color: #34373e;
        }

        .loader-container {
          display: flex;
          justify-content: center;
          padding: 60px 0;
        }

        .empty-state {
          text-align: center;
          padding: 60px 20px;
          color: #737985;
          font-size: 14px;
          font-family: 'Montserrat', sans-serif;
        }

        .items-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
          gap: 12px;
          margin-bottom: 20px;
          max-height: 450px;
          overflow-y: auto;
          padding-right: 4px;
        }

        .items-grid::-webkit-scrollbar {
          width: 6px;
        }

        .items-grid::-webkit-scrollbar-track {
          background: #1f2229;
          border-radius: 10px;
        }

        .items-grid::-webkit-scrollbar-thumb {
          background: #34373e;
          border-radius: 10px;
        }

        .item-card {
          position: relative;
          background: #1f2229;
          border: 2px solid #2a2d38;
          border-radius: 8px;
          padding: 12px;
          cursor: pointer;
          transition: all 0.2s;
        }

        .item-card:hover {
          border-color: #34373e;
          background: #23262d;
        }

        .item-card.selected {
          border-color: var(--primary-color);
          background: rgba(var(--primary-color-rgb), 0.1);
        }

        .item-card.locked {
          opacity: 0.7;
          cursor: not-allowed;
        }

        .item-card.locked:hover {
          border-color: #2a2d38;
          background: #1f2229;
          transform: none;
        }

        .item-card img {
          width: 100%;
          height: 90px;
          object-fit: contain;
          margin-bottom: 8px;
        }

        .item-info {
          text-align: center;
        }

        .item-name {
          font-size: 12px;
          color: #b8bcc8;
          margin-bottom: 4px;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          font-weight: 500;
          font-family: 'Montserrat', sans-serif;
        }

        .item-value {
          font-size: 13px;
          font-weight: 600;
          color: var(--primary-color);
          margin: 0 0 4px 0;
          font-family: 'Montserrat', sans-serif;
        }

        .vault-status {
          font-size: 10px;
          font-weight: 600;
          margin: 4px 0 0 0;
          padding: 3px 6px;
          border-radius: 4px;
          display: inline-block;
          font-family: 'Montserrat', sans-serif;
        }

        .vault-status.on-hold {
          background: rgba(245, 158, 11, 0.15);
          color: #f59e0b;
        }

        .vault-status.ready {
          background: rgba(16, 185, 129, 0.15);
          color: #10b981;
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
          color: #737985;
        }

        .action-bar {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 16px;
          background: #1f2229;
          border-radius: 8px;
          border: 1px solid #2a2d38;
        }

        .selected-count {
          color: #737985;
          font-size: 14px;
          margin: 0;
          font-weight: 500;
          font-family: 'Montserrat', sans-serif;
        }

        .action-btn {
          padding: 10px 24px;
          border-radius: 6px;
          border: none;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s;
          font-size: 14px;
          font-family: 'Montserrat', sans-serif;
          background: var(--primary-color);
          color: #fff;
        }

        .action-btn:hover:not(:disabled) {
          background: var(--secondary-color);
        }

        .action-btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        @media (max-width: 768px) {
          .vault-modal {
            width: 95%;
          }

          .body {
            padding: 16px;
          }

          .section-header {
            flex-direction: column;
            align-items: flex-start;
          }

          .items-grid {
            grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
            gap: 10px;
            max-height: 350px;
          }
        }

        @media (max-width: 480px) {
          .vault-modal {
            width: 100%;
            max-width: 100%;
            border-radius: 0;
          }

          .body {
            padding: 12px;
          }

          .items-grid {
            grid-template-columns: repeat(auto-fill, minmax(100px, 1fr));
          }

          .section-title {
            font-size: 13px;
          }

          .duration-selector {
            flex-direction: column;
            align-items: flex-start;
            width: 100%;
          }

          .duration-selector select {
            width: 100%;
          }
        }
      `}</style>
    </>
  );
}

export default VaultModal;
