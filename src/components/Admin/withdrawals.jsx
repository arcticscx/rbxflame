import { createSignal, createResource, Show, For } from 'solid-js';
import { authedAPI, createNotification } from '../../util/api';
import Loader from '../Loader/loader';

function AdminWithdrawals() {
  const [statusFilter, setStatusFilter] = createSignal('all');
  const [currentPage, setCurrentPage] = createSignal(1);
  const [selectedTicket, setSelectedTicket] = createSignal(null);
  const [showDetails, setShowDetails] = createSignal(false);

  const [withdrawals, { refetch }] = createResource(
    () => ({ status: statusFilter(), page: currentPage() }),
    fetchWithdrawals
  );

  const [stats] = createResource(fetchStats);

  async function fetchWithdrawals({ status, page }) {
    try {
      const res = await authedAPI(
        `/admin/withdrawals?status=${status}&page=${page}&limit=20`,
        'GET',
        null
      );
      return res;
    } catch (e) {
      console.error(e);
      return null;
    }
  }

  async function fetchStats() {
    try {
      const res = await authedAPI(
        '/admin/withdrawals/stats/summary',
        'GET',
        null
      );
      return res.stats;
    } catch (e) {
      console.error(e);
      return null;
    }
  }

  async function viewTicketDetails(ticketId) {
    try {
      const res = await authedAPI(
        `/admin/withdrawals/${ticketId}`,
        'GET',
        null
      );
      if (res.success) {
        setSelectedTicket(res.ticket);
        setShowDetails(true);
      }
    } catch (e) {
      console.error(e);
      createNotification('error', 'Failed to load ticket details');
    }
  }

  async function cancelTicket(ticketId) {
    if (!confirm(`Are you sure you want to cancel ticket #${ticketId}?`)) {
      return;
    }

    try {
      const res = await authedAPI(
        `/admin/withdrawals/${ticketId}/cancel`,
        'POST',
        null,
        true
      );

      if (res.success) {
        createNotification('success', 'Ticket cancelled successfully');
        refetch();
        if (showDetails()) {
          setShowDetails(false);
        }
      } else {
        createNotification('error', res.error || 'Failed to cancel ticket');
      }
    } catch (e) {
      console.error(e);
      createNotification('error', 'Failed to cancel ticket');
    }
  }

  function getStatusColor(status) {
    switch (status) {
      case 'pending':
        return '#FFA500';
      case 'processing':
        return '#00BFFF';
      case 'completed':
        return '#00FF00';
      case 'cancelled':
        return '#FF0000';
      default:
        return '#7e8495';
    }
  }

  function getStatusLabel(status) {
    return status.charAt(0).toUpperCase() + status.slice(1);
  }

  return (
    <>
      <div class="withdrawals-container">
        {/* Stats Section */}
        <Show when={stats()}>
          <div class="stats-grid">
            <div class="stat-card">
              <p class="stat-label">Total Tickets</p>
              <p class="stat-value">{stats().total || 0}</p>
            </div>
            <div class="stat-card">
              <p class="stat-label">Pending</p>
              <p class="stat-value">{stats().pending || 0}</p>
            </div>
            <div class="stat-card">
              <p class="stat-label">Processing</p>
              <p class="stat-value">{stats().processing || 0}</p>
            </div>
            <div class="stat-card">
              <p class="stat-label">Completed</p>
              <p class="stat-value">{stats().completed || 0}</p>
            </div>
            <div class="stat-card">
              <p class="stat-label">Cancelled</p>
              <p class="stat-value">{stats().cancelled || 0}</p>
            </div>
          </div>
        </Show>

        {/* Filters */}
        <div class="filters">
          <select
            value={statusFilter()}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setCurrentPage(1);
            }}
            class="filter-select"
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="processing">Processing</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>

          <button onClick={() => refetch()} class="refresh-btn">
            Refresh
          </button>
        </div>

        {/* Withdrawals List */}
        <Show when={!withdrawals.loading} fallback={<Loader />}>
          <div class="withdrawals-list">
            <Show
              when={withdrawals()?.tickets?.length > 0}
              fallback={
                <div class="no-data">
                  <p>No withdrawal tickets found</p>
                </div>
              }
            >
              <table class="withdrawals-table">
                <thead>
                  <tr>
                    <th>Ticket #</th>
                    <th>User</th>
                    <th>Items</th>
                    <th>Total Value</th>
                    <th>Status</th>
                    <th>Created</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  <For each={withdrawals().tickets}>
                    {(ticket) => (
                      <tr>
                        <td class="ticket-id">#{ticket.ticketId}</td>
                        <td>
                          <div class="user-info">
                            <span class="username">{ticket.username}</span>
                            <span class="user-id">{ticket.userId}</span>
                          </div>
                        </td>
                        <td>{ticket.itemCount}</td>
                        <td class="value">
                          {Number(ticket.totalValue).toLocaleString()}
                        </td>
                        <td>
                          <span
                            class="status-badge"
                            style={{ color: getStatusColor(ticket.status) }}
                          >
                            {getStatusLabel(ticket.status)}
                          </span>
                        </td>
                        <td class="date">
                          {new Date(ticket.createdAt).toLocaleString()}
                        </td>
                        <td class="actions">
                          <button
                            onClick={() => viewTicketDetails(ticket.ticketId)}
                            class="btn-view"
                          >
                            View
                          </button>
                          <Show
                            when={
                              ticket.status === 'pending' ||
                              ticket.status === 'processing'
                            }
                          >
                            <button
                              onClick={() => cancelTicket(ticket.ticketId)}
                              class="btn-cancel"
                            >
                              Cancel
                            </button>
                          </Show>
                        </td>
                      </tr>
                    )}
                  </For>
                </tbody>
              </table>

              {/* Pagination */}
              <Show when={withdrawals().totalPages > 1}>
                <div class="pagination">
                  <button
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage() === 1}
                    class="page-btn"
                  >
                    Previous
                  </button>
                  <span class="page-info">
                    Page {currentPage()} of {withdrawals().totalPages}
                  </span>
                  <button
                    onClick={() =>
                      setCurrentPage((p) =>
                        Math.min(withdrawals().totalPages, p + 1)
                      )
                    }
                    disabled={currentPage() === withdrawals().totalPages}
                    class="page-btn"
                  >
                    Next
                  </button>
                </div>
              </Show>
            </Show>
          </div>
        </Show>

        {/* Ticket Details Modal */}
        <Show when={showDetails() && selectedTicket()}>
          <div class="modal-overlay" onClick={() => setShowDetails(false)}>
            <div class="modal-content" onClick={(e) => e.stopPropagation()}>
              <div class="modal-header">
                <h2>Ticket #{selectedTicket().ticketId}</h2>
                <button onClick={() => setShowDetails(false)} class="close-btn">
                  ×
                </button>
              </div>

              <div class="modal-body">
                <div class="detail-section">
                  <h3>Ticket Information</h3>
                  <div class="detail-grid">
                    <div class="detail-item">
                      <span class="detail-label">User:</span>
                      <span class="detail-value">
                        {selectedTicket().username} (ID:{' '}
                        {selectedTicket().userId})
                      </span>
                    </div>
                    <div class="detail-item">
                      <span class="detail-label">Status:</span>
                      <span
                        class="detail-value"
                        style={{
                          color: getStatusColor(selectedTicket().status),
                        }}
                      >
                        {getStatusLabel(selectedTicket().status)}
                      </span>
                    </div>
                    <div class="detail-item">
                      <span class="detail-label">Total Value:</span>
                      <span class="detail-value">
                        {Number(selectedTicket().totalValue).toLocaleString()}
                      </span>
                    </div>
                    <div class="detail-item">
                      <span class="detail-label">Created:</span>
                      <span class="detail-value">
                        {new Date(selectedTicket().createdAt).toLocaleString()}
                      </span>
                    </div>
                    <Show when={selectedTicket().discordChannelId}>
                      <div class="detail-item">
                        <span class="detail-label">Discord Channel:</span>
                        <span class="detail-value">
                          {selectedTicket().discordChannelId}
                        </span>
                      </div>
                    </Show>
                  </div>
                </div>

                <div class="detail-section">
                  <h3>Items ({selectedTicket().items?.length || 0})</h3>
                  <div class="items-list">
                    <For each={selectedTicket().items}>
                      {(item) => (
                        <div class="item-card">
                          <Show when={item.image_url}>
                            <img
                              src={item.image_url}
                              alt={item.itemName}
                              class="item-image"
                            />
                          </Show>
                          <div class="item-details">
                            <p class="item-name">{item.itemName}</p>
                            <p class="item-game">{item.game}</p>
                            <p class="item-value">
                              {Number(item.value).toLocaleString()}
                            </p>
                          </div>
                        </div>
                      )}
                    </For>
                  </div>
                </div>

                <Show when={selectedTicket().assignedHolders?.length > 0}>
                  <div class="detail-section">
                    <h3>Assigned Holder Bots</h3>
                    <div class="holders-list">
                      <For each={selectedTicket().assignedHolders}>
                        {(holder) => (
                          <div class="holder-card">
                            <p class="holder-name">{holder.name}</p>
                            <p class="holder-id">ID: {holder.robloxId}</p>
                          </div>
                        )}
                      </For>
                    </div>
                  </div>
                </Show>

                <Show when={selectedTicket().logs?.length > 0}>
                  <div class="detail-section">
                    <h3>Activity Log</h3>
                    <div class="logs-list">
                      <For each={selectedTicket().logs}>
                        {(log) => (
                          <div class="log-item">
                            <span class="log-time">
                              {new Date(log.createdAt).toLocaleString()}
                            </span>
                            <span class="log-action">{log.action}</span>
                            <Show when={log.performedByUsername}>
                              <span class="log-user">
                                by {log.performedByUsername}
                              </span>
                            </Show>
                            <Show when={log.details}>
                              <p class="log-details">{log.details}</p>
                            </Show>
                          </div>
                        )}
                      </For>
                    </div>
                  </div>
                </Show>
              </div>

              <div class="modal-footer">
                <Show
                  when={
                    selectedTicket().status === 'pending' ||
                    selectedTicket().status === 'processing'
                  }
                >
                  <button
                    onClick={() => {
                      cancelTicket(selectedTicket().ticketId);
                    }}
                    class="btn-cancel-modal"
                  >
                    Cancel Ticket
                  </button>
                </Show>
                <button
                  onClick={() => setShowDetails(false)}
                  class="btn-close-modal"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </Show>
      </div>

      <style jsx>{`
        .withdrawals-container {
          padding: 24px;
          max-width: 1400px;
          margin: 0 auto;
        }

        .stats-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 16px;
          margin-bottom: 24px;
        }

        .stat-card {
          background: #1f2229;
          border: 1px solid #2a2d38;
          border-radius: 8px;
          padding: 20px;
          text-align: center;
        }

        .stat-label {
          color: #7e8495;
          font-size: 14px;
          margin-bottom: 8px;
        }

        .stat-value {
          color: #fff;
          font-size: 24px;
          font-weight: 600;
        }

        .filters {
          display: flex;
          gap: 12px;
          margin-bottom: 24px;
        }

        .filter-select {
          padding: 10px 16px;
          background: #1f2229;
          border: 1px solid #2a2d38;
          border-radius: 6px;
          color: #fff;
          font-size: 14px;
          cursor: pointer;
        }

        .refresh-btn {
          padding: 10px 20px;
          background: #ff8c32;
          border: none;
          border-radius: 6px;
          color: #fff;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          transition: background 0.2s;
        }

        .refresh-btn:hover {
          background: #ff9d4d;
        }

        .withdrawals-list {
          background: #1f2229;
          border: 1px solid #2a2d38;
          border-radius: 8px;
          overflow: hidden;
        }

        .withdrawals-table {
          width: 100%;
          border-collapse: collapse;
        }

        .withdrawals-table thead {
          background: #191c25;
        }

        .withdrawals-table th {
          padding: 16px;
          text-align: left;
          color: #fff;
          font-size: 14px;
          font-weight: 600;
          border-bottom: 1px solid #2a2d38;
        }

        .withdrawals-table td {
          padding: 16px;
          color: #fff;
          font-size: 14px;
          border-bottom: 1px solid #2a2d38;
        }

        .withdrawals-table tbody tr:hover {
          background: #23262e;
        }

        .ticket-id {
          font-weight: 600;
          color: #ff8c32;
        }

        .user-info {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .username {
          color: #fff;
          font-weight: 500;
        }

        .user-id {
          color: #7e8495;
          font-size: 12px;
        }

        .value {
          font-weight: 600;
          color: #00ff00;
        }

        .status-badge {
          font-weight: 600;
          text-transform: uppercase;
          font-size: 12px;
        }

        .date {
          color: #7e8495;
          font-size: 12px;
        }

        .actions {
          display: flex;
          gap: 8px;
        }

        .btn-view,
        .btn-cancel {
          padding: 6px 12px;
          border: none;
          border-radius: 4px;
          font-size: 12px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s;
        }

        .btn-view {
          background: #00bfff;
          color: #fff;
        }

        .btn-view:hover {
          background: #00a0dd;
        }

        .btn-cancel {
          background: #ff4444;
          color: #fff;
        }

        .btn-cancel:hover {
          background: #dd3333;
        }

        .no-data {
          padding: 40px;
          text-align: center;
          color: #7e8495;
        }

        .pagination {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 16px;
          padding: 16px;
          background: #191c25;
        }

        .page-btn {
          padding: 8px 16px;
          background: #2a2d38;
          border: none;
          border-radius: 4px;
          color: #fff;
          font-size: 14px;
          cursor: pointer;
          transition: background 0.2s;
        }

        .page-btn:hover:not(:disabled) {
          background: #34373e;
        }

        .page-btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .page-info {
          color: #fff;
          font-size: 14px;
        }

        .modal-overlay {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0, 0, 0, 0.8);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1000;
          padding: 20px;
        }

        .modal-content {
          background: #1f2229;
          border: 1px solid #2a2d38;
          border-radius: 12px;
          max-width: 800px;
          width: 100%;
          max-height: 90vh;
          overflow-y: auto;
        }

        .modal-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 24px;
          border-bottom: 1px solid #2a2d38;
        }

        .modal-header h2 {
          color: #fff;
          font-size: 24px;
          margin: 0;
        }

        .close-btn {
          background: none;
          border: none;
          color: #fff;
          font-size: 32px;
          cursor: pointer;
          line-height: 1;
        }

        .modal-body {
          padding: 24px;
        }

        .detail-section {
          margin-bottom: 24px;
        }

        .detail-section h3 {
          color: #fff;
          font-size: 18px;
          margin-bottom: 16px;
        }

        .detail-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
          gap: 16px;
        }

        .detail-item {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .detail-label {
          color: #7e8495;
          font-size: 12px;
        }

        .detail-value {
          color: #fff;
          font-size: 14px;
          font-weight: 500;
        }

        .items-list {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
          gap: 12px;
        }

        .item-card {
          background: #191c25;
          border: 1px solid #2a2d38;
          border-radius: 8px;
          padding: 12px;
          text-align: center;
        }

        .item-image {
          width: 80px;
          height: 80px;
          object-fit: contain;
          margin-bottom: 8px;
        }

        .item-details {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .item-name {
          color: #fff;
          font-size: 13px;
          font-weight: 500;
        }

        .item-game {
          color: #7e8495;
          font-size: 11px;
        }

        .item-value {
          color: #00ff00;
          font-size: 13px;
          font-weight: 600;
        }

        .holders-list {
          display: flex;
          flex-wrap: wrap;
          gap: 12px;
        }

        .holder-card {
          background: #191c25;
          border: 1px solid #2a2d38;
          border-radius: 8px;
          padding: 12px 16px;
        }

        .holder-name {
          color: #fff;
          font-size: 14px;
          font-weight: 500;
          margin-bottom: 4px;
        }

        .holder-id {
          color: #7e8495;
          font-size: 12px;
        }

        .logs-list {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .log-item {
          background: #191c25;
          border: 1px solid #2a2d38;
          border-radius: 8px;
          padding: 12px;
        }

        .log-time {
          color: #7e8495;
          font-size: 12px;
          display: block;
          margin-bottom: 4px;
        }

        .log-action {
          color: #ff8c32;
          font-size: 14px;
          font-weight: 600;
        }

        .log-user {
          color: #7e8495;
          font-size: 13px;
          margin-left: 8px;
        }

        .log-details {
          color: #fff;
          font-size: 13px;
          margin-top: 8px;
        }

        .modal-footer {
          display: flex;
          gap: 12px;
          justify-content: flex-end;
          padding: 24px;
          border-top: 1px solid #2a2d38;
        }

        .btn-cancel-modal,
        .btn-close-modal {
          padding: 10px 20px;
          border: none;
          border-radius: 6px;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s;
        }

        .btn-cancel-modal {
          background: #ff4444;
          color: #fff;
        }

        .btn-cancel-modal:hover {
          background: #dd3333;
        }

        .btn-close-modal {
          background: #2a2d38;
          color: #fff;
        }

        .btn-close-modal:hover {
          background: #34373e;
        }
      `}</style>
    </>
  );
}

export default AdminWithdrawals;
