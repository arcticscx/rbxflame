import { createResource, createSignal, For, Show } from 'solid-js';
import { authedAPI, createNotification } from '../../util/api';
import Loader from '../Loader/loader';
import { useSearchParams } from '@solidjs/router';

function InventoryAudit(props) {
  const [search, setSearch] = createSignal('');
  const [searchInput, setSearchInput] = createSignal('');
  const [selectedItem, setSelectedItem] = createSignal(null);
  const [selectedUser, setSelectedUser] = createSignal(null);
  const [params, setParams] = useSearchParams();

  const [inventoryData, { mutate, refetch }] = createResource(
    search,
    fetchInventoryData
  );

  async function fetchInventoryData(searchQuery) {
    try {
      const queryParam = searchQuery
        ? `?search=${encodeURIComponent(searchQuery)}`
        : '';
      const data = await authedAPI(
        `/admin/inventory/audit${queryParam}`,
        'GET',
        null
      );
      return data;
    } catch (e) {
      console.error('Error fetching inventory data:', e);
      createNotification('error', 'Failed to fetch inventory data');
      return null;
    }
  }

  async function fetchItemDetails(itemId) {
    try {
      const data = await authedAPI(
        `/admin/inventory/item/${itemId}`,
        'GET',
        null
      );
      setSelectedItem(data?.data);
    } catch (e) {
      console.error('Error fetching item details:', e);
      createNotification('error', 'Failed to fetch item details');
    }
  }

  async function fetchUserInventory(userId) {
    try {
      const data = await authedAPI(
        `/admin/inventory/user/${userId}`,
        'GET',
        null
      );
      setSelectedUser(data?.data);
    } catch (e) {
      console.error('Error fetching user inventory:', e);
      createNotification('error', 'Failed to fetch user inventory');
    }
  }

  function handleSearch() {
    setSearch(searchInput());
  }

  function handleKeyPress(e) {
    if (e.key === 'Enter') {
      handleSearch();
    }
  }

  function closeModal() {
    setSelectedItem(null);
    setSelectedUser(null);
  }

  return (
    <>
      <div class="inventory-audit-container">
        {/* Header Section */}
        <div class="audit-header">
          <h2>Inventory Audit</h2>
          <p class="subtitle">View all items in user inventories</p>
        </div>

        {/* Stats Section */}
        <Show when={inventoryData()?.data?.stats}>
          <div class="stats-grid">
            <div class="stat-card">
              <p class="stat-label">Total User Items</p>
              <p class="stat-value">
                {inventoryData()?.data?.stats?.totalUserItems?.toLocaleString() ||
                  0}
              </p>
            </div>
            <div class="stat-card">
              <p class="stat-label">Users With Items</p>
              <p class="stat-value">
                {inventoryData()?.data?.stats?.totalUsersWithItems?.toLocaleString() ||
                  0}
              </p>
            </div>
            <div class="stat-card">
              <p class="stat-label">Inventory Items</p>
              <p class="stat-value">
                {inventoryData()?.data?.stats?.inventoryItems?.toLocaleString() ||
                  0}
              </p>
            </div>
            <div class="stat-card">
              <p class="stat-label">Marketplace Listings</p>
              <p class="stat-value">
                {inventoryData()?.data?.stats?.marketplaceItems?.toLocaleString() ||
                  0}
              </p>
            </div>
            <div class="stat-card">
              <p class="stat-label">Total Bot Items</p>
              <p class="stat-value">
                {inventoryData()?.data?.stats?.totalBotItems?.toLocaleString() ||
                  0}
              </p>
            </div>
          </div>
        </Show>

        {/* Search Bar */}
        <div class="search-container">
          <input
            type="text"
            placeholder="Search by item name, username, or user ID..."
            value={searchInput()}
            onInput={(e) => setSearchInput(e.target.value)}
            onKeyPress={handleKeyPress}
            class="search-input"
          />
          <button onClick={handleSearch} class="search-btn">
            Search
          </button>
          <button
            onClick={() => {
              setSearchInput('');
              setSearch('');
            }}
            class="clear-btn"
          >
            Clear
          </button>
        </div>

        {/* Content Section */}
        <Show when={!inventoryData.loading} fallback={<Loader />}>
          {/* User Items Table */}
          <div class="table-wrapper">
            <div class="table-header">
              <div class="table-column">ITEM NAME</div>
              <div class="table-column">USERNAME</div>
              <div class="table-column">USER ID</div>
              <div class="table-column">PRICE</div>
              <div class="table-column">STATUS</div>
              <div class="table-column">LOCATION</div>
              <div class="table-column">CREATED</div>
              <div class="table-column">ACTION</div>
            </div>

            <div class="table-body">
              <For each={inventoryData()?.data?.userItems}>
                {(item) => (
                  <div class="table-row">
                    <div class="table-column">
                      <p class="item-name">{item.itemName}</p>
                    </div>
                    <div class="table-column">
                      <p class="white">{item.username || 'Unknown'}</p>
                    </div>
                    <div class="table-column">
                      <p
                        class="blue pointer"
                        onClick={() => fetchUserInventory(item.userId)}
                      >
                        {item.userId}
                      </p>
                    </div>
                    <div class="table-column">
                      <div class="price-cell">
                        <img
                          src="/assets/icons/coin.svg"
                          height="12"
                          width="12"
                          alt=""
                        />
                        <p class="white">
                          {(item.value || 0).toLocaleString()}
                        </p>
                      </div>
                    </div>
                    <div class="table-column">
                      <span
                        class={`status-badge ${item.locked ? 'locked' : 'unlocked'}`}
                      >
                        {item.locked ? 'Locked' : 'Unlocked'}
                      </span>
                    </div>
                    <div class="table-column">
                      <span
                        class={`status-badge ${item.location === 'marketplace' ? 'marketplace' : 'inventory'}`}
                      >
                        {item.location === 'marketplace'
                          ? 'Marketplace'
                          : 'Inventory'}
                      </span>
                    </div>
                    <div class="table-column">
                      <p class="gray">
                        {new Date(item.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <div class="table-column">
                      <button
                        class="view-btn"
                        onClick={() => fetchItemDetails(item.itemId)}
                      >
                        View
                      </button>
                    </div>
                  </div>
                )}
              </For>
            </div>
          </div>
        </Show>
      </div>

      {/* Item Details Modal */}
      <Show when={selectedItem()}>
        <div class="modal-overlay" onClick={closeModal}>
          <div class="modal-content" onClick={(e) => e.stopPropagation()}>
            <div class="modal-header">
              <h3>Item Details</h3>
              <button class="close-btn" onClick={closeModal}>
                ×
              </button>
            </div>
            <div class="modal-body">
              <div class="detail-row">
                <span class="detail-label">Item Name:</span>
                <span class="detail-value">{selectedItem()?.itemName}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Item ID:</span>
                <span class="detail-value blue">{selectedItem()?.itemId}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Owner:</span>
                <span class="detail-value">{selectedItem()?.username}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">User ID:</span>
                <span
                  class="detail-value blue pointer"
                  onClick={() => {
                    closeModal();
                    fetchUserInventory(selectedItem()?.userId);
                  }}
                >
                  {selectedItem()?.userId}
                </span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Value:</span>
                <span class="detail-value">
                  <img
                    src="/assets/icons/coin.svg"
                    height="14"
                    width="14"
                    alt=""
                  />
                  {(selectedItem()?.value || 0).toLocaleString()}
                </span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Game:</span>
                <span class="detail-value">
                  {selectedItem()?.game || 'N/A'}
                </span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Status:</span>
                <span
                  class={`status-badge ${selectedItem()?.locked ? 'locked' : 'unlocked'}`}
                >
                  {selectedItem()?.locked ? 'Locked' : 'Unlocked'}
                </span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Location:</span>
                <span
                  class={`status-badge ${selectedItem()?.location === 'marketplace' ? 'marketplace' : 'inventory'}`}
                >
                  {selectedItem()?.location === 'marketplace'
                    ? 'Marketplace'
                    : 'Inventory'}
                </span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Bot:</span>
                <span class="detail-value">{selectedItem()?.bot || 'N/A'}</span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Deposit Ticket:</span>
                <span class="detail-value">
                  {selectedItem()?.depositTicket || 'N/A'}
                </span>
              </div>
              <div class="detail-row">
                <span class="detail-label">Created:</span>
                <span class="detail-value">
                  {new Date(selectedItem()?.createdAt).toLocaleString()}
                </span>
              </div>
            </div>
          </div>
        </div>
      </Show>

      {/* User Inventory Modal */}
      <Show when={selectedUser()}>
        <div class="modal-overlay" onClick={closeModal}>
          <div class="modal-content large" onClick={(e) => e.stopPropagation()}>
            <div class="modal-header">
              <h3>User Inventory - {selectedUser()?.user?.username}</h3>
              <button class="close-btn" onClick={closeModal}>
                ×
              </button>
            </div>
            <div class="modal-body">
              <div class="user-summary">
                <div class="summary-item">
                  <span class="summary-label">User ID:</span>
                  <span class="summary-value blue">
                    {selectedUser()?.user?.id}
                  </span>
                </div>
                <div class="summary-item">
                  <span class="summary-label">Roblox ID:</span>
                  <span class="summary-value">
                    {selectedUser()?.user?.robloxId}
                  </span>
                </div>
                <div class="summary-item">
                  <span class="summary-label">Total Items:</span>
                  <span class="summary-value">
                    {selectedUser()?.totalItems}
                  </span>
                </div>
                <div class="summary-item">
                  <span class="summary-label">Total Value:</span>
                  <span class="summary-value">
                    <img
                      src="/assets/icons/coin.svg"
                      height="14"
                      width="14"
                      alt=""
                    />
                    {(selectedUser()?.totalValue || 0).toLocaleString()}
                  </span>
                </div>
                <div class="summary-item">
                  <span class="summary-label">Inventory:</span>
                  <span class="summary-value">
                    {selectedUser()?.inventoryItems || 0}
                  </span>
                </div>
                <div class="summary-item">
                  <span class="summary-label">Marketplace:</span>
                  <span class="summary-value">
                    {selectedUser()?.marketplaceItems || 0}
                  </span>
                </div>
              </div>

              <div class="items-list">
                <h4>Items:</h4>
                <div class="mini-table">
                  <For each={selectedUser()?.items}>
                    {(item) => (
                      <div class="mini-row">
                        <span class="mini-item-name">{item.itemName}</span>
                        <span class="mini-price">
                          <img
                            src="/assets/icons/coin.svg"
                            height="12"
                            width="12"
                            alt=""
                          />
                          {(item.value || 0).toLocaleString()}
                        </span>
                        <span
                          class={`status-badge small ${item.locked ? 'locked' : 'unlocked'}`}
                        >
                          {item.locked ? 'Locked' : 'Unlocked'}
                        </span>
                        <span
                          class={`status-badge small ${item.location === 'marketplace' ? 'marketplace' : 'inventory'}`}
                        >
                          {item.location === 'marketplace' ? 'Market' : 'Inv'}
                        </span>
                      </div>
                    )}
                  </For>
                </div>
              </div>
            </div>
          </div>
        </div>
      </Show>

      <style jsx>{`
        p,
        span {
          color: #fff !important;
        }

        .inventory-audit-container {
          width: 100%;
          max-width: 1400px;
          margin: 0 auto;
          padding: 20px;
        }

        .audit-header {
          margin-bottom: 30px;
        }

        .audit-header h2 {
          color: #fff;
          font-size: 28px;
          font-weight: 700;
          margin-bottom: 8px;
        }

        .subtitle {
          color: #9ca3af;
          font-size: 14px;
        }

        .stats-grid {
          display: grid;
          grid-template-columns: repeat(5, 1fr);
          gap: 12px;
          margin-bottom: 30px;
        }

        .stat-card {
          background: linear-gradient(135deg, #1f2229 0%, #23262e 100%);
          border: 1px solid #2a2d38;
          border-radius: 12px;
          padding: 16px;
          transition: all 0.3s ease;
        }

        .stat-card:hover {
          border-color: #34373e;
          transform: translateY(-2px);
          box-shadow: 0 4px 16px rgba(0, 0, 0, 0.3);
        }

        .stat-label {
          color: #9ca3af;
          font-size: 11px;
          font-weight: 600;
          text-transform: uppercase;
          margin-bottom: 6px;
        }

        .stat-value {
          color: #fff;
          font-size: 24px;
          font-weight: 700;
        }

        .search-container {
          display: flex;
          gap: 12px;
          margin-bottom: 24px;
        }

        .search-input {
          flex: 1;
          background: #1f2229;
          border: 1px solid #2a2d38;
          border-radius: 8px;
          padding: 12px 16px;
          color: #fff;
          font-size: 14px;
          outline: none;
          transition: all 0.2s ease;
        }

        .search-input:focus {
          border-color: #5a8cf8;
          background: #23262e;
        }

        .search-input::placeholder {
          color: #6b7280;
        }

        .search-btn,
        .clear-btn {
          padding: 12px 24px;
          border-radius: 8px;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s ease;
          border: none;
        }

        .search-btn {
          background: linear-gradient(135deg, #5a8cf8 0%, #4a7ce8 100%);
          color: #fff;
        }

        .clear-btn {
          background: #2a2d38;
          color: #fff;
        }

        .clear-btn:hover {
          background: #34373e;
        }

        .tab-switcher {
          display: flex;
          gap: 12px;
          margin-bottom: 24px;
          border-bottom: 2px solid #2a2d38;
        }

        .tab-btn {
          background: none;
          border: none;
          color: #9ca3af;
          font-size: 15px;
          font-weight: 600;
          padding: 12px 24px;
          cursor: pointer;
          position: relative;
          transition: all 0.2s ease;
        }

        .tab-btn:hover {
          color: #fff;
        }

        .tab-btn.active {
          color: #5a8cf8;
        }

        .tab-btn.active::after {
          content: '';
          position: absolute;
          bottom: -2px;
          left: 0;
          right: 0;
          height: 2px;
          background: #5a8cf8;
        }

        .table-wrapper {
          background: #1f2229;
          border: 1px solid #2a2d38;
          border-radius: 12px;
          overflow: hidden;
        }

        .table-header {
          display: grid;
          grid-template-columns: 2fr 1.5fr 1fr 1fr 1fr 1fr 1fr 0.8fr;
          background: #23262e;
          padding: 16px 20px;
          border-bottom: 1px solid #2a2d38;
        }

        .table-header .table-column {
          color: #9ca3af;
          font-size: 12px;
          font-weight: 700;
          text-transform: uppercase;
        }

        .table-body {
          max-height: 600px;
          overflow-y: auto;
        }

        .table-row {
          display: grid;
          grid-template-columns: 2fr 1.5fr 1fr 1fr 1fr 1fr 1fr 0.8fr;
          padding: 16px 20px;
          border-bottom: 1px solid #2a2d38;
          transition: background 0.2s ease;
        }

        .table-row:hover {
          background: #23262e;
        }

        .table-row:last-child {
          border-bottom: none;
        }

        .table-column {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 14px;
        }

        .item-name {
          color: #fff;
          font-weight: 600;
        }

        .white {
          color: #fff;
        }

        .blue {
          color: #5a8cf8;
        }

        .gray {
          color: #9ca3af;
        }

        .pointer {
          cursor: pointer;
        }

        .pointer:hover {
          color: #7aa9ff;
        }

        .price-cell {
          display: flex;
          align-items: center;
          gap: 6px;
        }

        .quantity {
          color: #fff;
          font-weight: 600;
          background: #2a2d38;
          padding: 4px 12px;
          border-radius: 6px;
        }

        .status-badge {
          padding: 4px 12px;
          border-radius: 6px;
          font-size: 12px;
          font-weight: 600;
          text-transform: uppercase;
        }

        .status-badge.locked {
          background: rgba(239, 68, 68, 0.1);
          color: #ef4444;
          border: 1px solid rgba(239, 68, 68, 0.3);
        }

        .status-badge.unlocked {
          background: rgba(34, 197, 94, 0.1);
          color: #22c55e;
          border: 1px solid rgba(34, 197, 94, 0.3);
        }

        .status-badge.marketplace {
          background: rgba(168, 85, 247, 0.1);
          color: #a855f7;
          border: 1px solid rgba(168, 85, 247, 0.3);
        }

        .status-badge.inventory {
          background: rgba(59, 130, 246, 0.1);
          color: #3b82f6;
          border: 1px solid rgba(59, 130, 246, 0.3);
        }

        .status-badge.small {
          padding: 2px 8px;
          font-size: 11px;
        }

        .view-btn {
          background: #2a2d38;
          color: #fff;
          border: none;
          padding: 6px 16px;
          border-radius: 6px;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .view-btn:hover {
          background: #34373e;
          transform: translateY(-1px);
        }

        .modal-overlay {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0, 0, 0, 0.75);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1000;
          backdrop-filter: blur(4px);
        }

        .modal-content {
          background: #1f2229;
          border: 1px solid #2a2d38;
          border-radius: 16px;
          width: 90%;
          max-width: 600px;
          max-height: 80vh;
          overflow-y: auto;
          box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
        }

        .modal-content.large {
          max-width: 900px;
        }

        .modal-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 24px;
          border-bottom: 1px solid #2a2d38;
        }

        .modal-header h3 {
          color: #fff;
          font-size: 20px;
          font-weight: 700;
          margin: 0;
        }

        .close-btn {
          background: none;
          border: none;
          color: #9ca3af;
          font-size: 32px;
          cursor: pointer;
          padding: 0;
          width: 32px;
          height: 32px;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: color 0.2s ease;
        }

        .close-btn:hover {
          color: #fff;
        }

        .modal-body {
          padding: 24px;
        }

        .detail-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 12px 0;
          border-bottom: 1px solid #2a2d38;
        }

        .detail-row:last-child {
          border-bottom: none;
        }

        .detail-label {
          color: #9ca3af;
          font-size: 14px;
          font-weight: 600;
        }

        .detail-value {
          color: #fff;
          font-size: 14px;
          font-weight: 500;
          display: flex;
          align-items: center;
          gap: 6px;
        }

        .user-summary {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 16px;
          margin-bottom: 24px;
          padding: 20px;
          background: #23262e;
          border-radius: 12px;
        }

        .summary-item {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .summary-label {
          color: #9ca3af;
          font-size: 13px;
          font-weight: 600;
          text-transform: uppercase;
        }

        .summary-value {
          color: #fff;
          font-size: 18px;
          font-weight: 700;
          display: flex;
          align-items: center;
          gap: 6px;
        }

        .items-list h4 {
          color: #fff;
          font-size: 16px;
          font-weight: 700; auto
          margin-bottom: 16px;
        }

        .mini-table {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .mini-row {
          display: grid;
          grid-template-columns: 2fr 1fr auto;
          align-items: center;
          gap: 12px;
          padding: 12px;
          background: #23262e;
          border-radius: 8px;
          transition: background 0.2s ease;
        }

        .mini-row:hover {
          background: #2a2d38;
        }

        .mini-item-name {
          color: #fff;
          font-size: 14px;
          font-weight: 600;
        }

        .mini-price {
          color: #fff;
          font-size: 14px;
          display: flex;
          align-items: center;
          gap: 6px;
        }

        /* Holder items table (different column layout) */
        .table-header:has(
          + .table-body .table-row > .table-column:nth-child(5):last-child
        ) {
          grid-template-columns: 2fr 1.5fr 1.2fr 1fr 1.2fr;
        }

        .table-row:has(> .table-column:nth-child(5):last-child) {
          grid-template-columns: 2fr 1.5fr 1.2fr 1fr 1.2fr;
        }

        @media (max-width: 1200px) {
          .stats-grid {
            grid-template-columns: repeat(2, 1fr);
          }

          .table-header,
          .table-row {
            font-size: 12px;
          }
        }

        @media (max-width: 768px) {
          .stats-grid {
            grid-template-columns: 1fr;
          }

          .search-container {
            flex-direction: column;
          }

          .modal-content {
            width: 95%;
            max-height: 90vh;
          }

          .user-summary {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </>
  );
}

export default InventoryAudit;
