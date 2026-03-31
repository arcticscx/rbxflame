import {
  createResource,
  createSignal,
  createEffect,
  For,
  Show,
  onMount,
  onCleanup,
} from 'solid-js';
import { authedAPI, createNotification } from '../../util/api';
import { useWebsocket } from '../../contexts/socketprovider';
import Loader from '../Loader/loader';
import Pagination from '../Pagination/pagination';
import styles from './depositmanagement.module.css';

function DepositManagement() {
  const [ws] = useWebsocket();

  const [activeTab, setActiveTab] = createSignal('queue');
  const [selectedUser, setSelectedUser] = createSignal(null);
  const [showStrikeHistory, setShowStrikeHistory] = createSignal(false);
  const [strikesToRemove, setStrikesToRemove] = createSignal(1);
  const [strikeRemoveReason, setStrikeRemoveReason] = createSignal('');
  const [clearReason, setClearReason] = createSignal('');

  // Queue Health
  const [queueHealth, setQueueHealth] = createSignal(null);
  const [healthRefreshInterval, setHealthRefreshInterval] = createSignal(null);

  // Search
  const [searchQuery, setSearchQuery] = createSignal('');
  const [searchResults, setSearchResults] = createSignal(null);
  const [isSearching, setIsSearching] = createSignal(false);

  // Bulk actions
  const [selectedItems, setSelectedItems] = createSignal([]);
  const [showBulkActions, setShowBulkActions] = createSignal(false);

  // Queue management
  const [showQueueStatus, setShowQueueStatus] = createSignal(false);
  const [queueStatus, setQueueStatus] = createSignal(null);
  const [showMoveModal, setShowMoveModal] = createSignal(false);
  const [moveUserData, setMoveUserData] = createSignal(null);
  const [movePosition, setMovePosition] = createSignal(1);

  // Reason modal
  const [showReasonModal, setShowReasonModal] = createSignal(false);
  const [reasonModalData, setReasonModalData] = createSignal(null);
  const [reasonInput, setReasonInput] = createSignal('');

  // Pagination
  const [queuePage, setQueuePage] = createSignal(1);
  const [strikesPage, setStrikesPage] = createSignal(1);
  const [limitsPage, setLimitsPage] = createSignal(1);
  const [blocksPage, setBlocksPage] = createSignal(1);
  const itemsPerPage = 20;

  // Resources
  const [queue, { refetch: refetchQueue }] = createResource(fetchQueue);
  const [strikes, { refetch: refetchStrikes }] = createResource(fetchStrikes);
  const [limits, { refetch: refetchLimits }] = createResource(fetchLimits);
  const [blocks, { refetch: refetchBlocks }] = createResource(fetchBlocks);
  const [stats, { refetch: refetchStats }] = createResource(fetchStats);
  const [bots, { refetch: refetchBots }] = createResource(fetchBots);
  const [strikeHistory, { refetch: refetchStrikeHistory }] = createResource(
    () => selectedUser(),
    fetchStrikeHistory
  );

  // WebSocket setup for live updates
  onMount(() => {
    if (ws()) {
      // Subscribe to admin deposit updates
      ws().emit('admin:subscribe-deposits');

      // Listen for queue updates (clear, move, remove, skip)
      ws().on('admin:queue-updated', (data) => {
        console.log('Queue updated:', data);
        refetchQueue();
        refetchStats();
      });

      // Listen for bot updates (pause, resume)
      ws().on('admin:bot-updated', (data) => {
        console.log('Bot updated:', data);
        refetchBots();
        refetchQueue();
      });

      // Listen for strikes updates
      ws().on('admin:strikes-updated', (data) => {
        console.log('Strikes updated:', data);
        refetchStrikes();
        if (selectedUser() === data.userId) {
          refetchStrikeHistory();
        }
      });
    }
  });

  onCleanup(() => {
    if (ws()) {
      // Unsubscribe from admin deposit updates
      ws().emit('admin:unsubscribe-deposits');
      ws().off('admin:queue-updated');
      ws().off('admin:bot-updated');
      ws().off('admin:strikes-updated');
    }
  });

  async function fetchQueue() {
    try {
      const response = await authedAPI(
        `/admin/deposits/queue?page=${queuePage()}&limit=${itemsPerPage}`,
        'GET',
        null
      );
      if (response) return response;
      return { queue: [], stats: {}, total: 0, totalPages: 1 };
    } catch (e) {
      console.error('Failed to fetch queue:', e);
      return { queue: [], stats: {}, total: 0, totalPages: 1 };
    }
  }

  async function fetchStrikes() {
    try {
      const response = await authedAPI(
        `/admin/deposits/strikes?page=${strikesPage()}&limit=${itemsPerPage}`,
        'GET',
        null
      );
      if (response) return response;
      return { strikes: [], total: 0, totalPages: 1 };
    } catch (e) {
      console.error('Failed to fetch strikes:', e);
      return { strikes: [], total: 0, totalPages: 1 };
    }
  }

  async function fetchLimits() {
    try {
      const response = await authedAPI(
        `/admin/deposits/limits?page=${limitsPage()}&limit=${itemsPerPage}`,
        'GET',
        null
      );
      if (response) return response;
      return { limits: [], total: 0, totalPages: 1 };
    } catch (e) {
      console.error('Failed to fetch limits:', e);
      return { limits: [], total: 0, totalPages: 1 };
    }
  }

  async function fetchBlocks() {
    try {
      const response = await authedAPI(
        `/admin/deposits/blocks?page=${blocksPage()}&limit=${itemsPerPage}`,
        'GET',
        null
      );
      if (response) return response;
      return { blocks: [], total: 0, totalPages: 1 };
    } catch (e) {
      console.error('Failed to fetch blocks:', e);
      return { blocks: [], total: 0, totalPages: 1 };
    }
  }

  async function fetchQueueHealth() {
    try {
      const response = await authedAPI('/admin/queue-health', 'GET', null);
      if (response) {
        setQueueHealth(response);
        return response;
      }
    } catch (e) {
      console.error('Failed to fetch queue health:', e);
      createNotification('error', 'Failed to fetch queue health');
    }
  }

  // Auto-refresh queue health when on that tab
  createEffect(() => {
    if (activeTab() === 'health') {
      fetchQueueHealth();
      const interval = setInterval(() => {
        fetchQueueHealth();
      }, 10000); // Refresh every 10 seconds
      setHealthRefreshInterval(interval);
    } else {
      if (healthRefreshInterval()) {
        clearInterval(healthRefreshInterval());
        setHealthRefreshInterval(null);
      }
    }
  });

  async function fetchStats() {
    try {
      const response = await authedAPI('/admin/deposits/stats', 'GET', null);
      if (response) return response;
      return { stats: {}, recentDeposits: [] };
    } catch (e) {
      console.error('Failed to fetch stats:', e);
      return { stats: {}, recentDeposits: [] };
    }
  }

  async function fetchBots() {
    try {
      const response = await authedAPI('/admin/deposits/bots', 'GET', null);
      if (response) return response;
      return { bots: [] };
    } catch (e) {
      console.error('Failed to fetch bots:', e);
      return { bots: [] };
    }
  }

  async function fetchStrikeHistory(userId) {
    if (!userId) return null;
    try {
      const response = await authedAPI(
        `/admin/deposits/strikes/${userId}/history`,
        'GET',
        null
      );
      return response;
    } catch (e) {
      console.error('Failed to fetch strike history:', e);
      return null;
    }
  }

  function openReasonModal(action, data) {
    setReasonModalData({ action, ...data });
    setReasonInput('');
    setShowReasonModal(true);
  }

  function closeReasonModal() {
    setShowReasonModal(false);
    setReasonModalData(null);
    setReasonInput('');
  }

  async function confirmReasonAction() {
    const data = reasonModalData();
    if (!data) return;

    const reason = reasonInput().trim() || undefined;

    switch (data.action) {
      case 'clearDeposit':
        await executeClearDeposit(data.userId, reason);
        break;
      case 'skipUser':
        await executeSkipUser(data.botId, reason);
        break;
      case 'bulkClear':
        await executeBulkClear(reason);
        break;
      case 'bulkResetStrikes':
        await executeBulkResetStrikes(reason);
        break;
    }

    closeReasonModal();
  }

  function clearUserDeposit(userId, username) {
    openReasonModal('clearDeposit', { userId, username });
  }

  async function executeClearDeposit(userId, reason) {
    try {
      const response = await authedAPI(
        `/admin/deposits/queue/${userId}/clear`,
        'POST',
        { reason },
        true
      );

      if (response && response.success) {
        createNotification('success', 'User deposit cleared');
        refetchQueue();
        refetchStats();
      } else {
        createNotification('error', 'Failed to clear deposit');
      }
    } catch (e) {
      console.error('Failed to clear deposit:', e);
      createNotification('error', 'Failed to clear deposit');
    }
  }

  async function removeStrikes(userId) {
    if (!strikesToRemove() || strikesToRemove() < 1) {
      createNotification('error', 'Invalid strike count');
      return;
    }

    try {
      const response = await authedAPI(
        `/admin/deposits/strikes/${userId}/remove`,
        'POST',
        JSON.stringify({
          strikesToRemove: strikesToRemove(),
          reason: strikeRemoveReason() || 'Admin removed strikes',
        }),
        true
      );

      if (response && response.success) {
        createNotification(
          'success',
          `Removed ${strikesToRemove()} strike(s). New total: ${response.newStrikes}`
        );
        refetchStrikes();
        setStrikesToRemove(1);
        setStrikeRemoveReason('');
      } else {
        createNotification('error', 'Failed to remove strikes');
      }
    } catch (e) {
      console.error('Failed to remove strikes:', e);
      createNotification('error', 'Failed to remove strikes');
    }
  }

  async function resetStrikes(userId) {
    if (!confirm('Are you sure you want to reset ALL strikes for this user?'))
      return;

    try {
      const response = await authedAPI(
        `/admin/deposits/strikes/${userId}/reset`,
        'POST',
        JSON.stringify({ reason: 'Admin reset' }),
        true
      );

      if (response && response.success) {
        createNotification(
          'success',
          `Reset all strikes (was ${response.previousStrikes})`
        );
        refetchStrikes();
      } else {
        createNotification('error', 'Failed to reset strikes');
      }
    } catch (e) {
      console.error('Failed to reset strikes:', e);
      createNotification('error', 'Failed to reset strikes');
    }
  }

  async function resetLimit(userId) {
    if (!confirm("Are you sure you want to reset this user's deposit limit?"))
      return;

    try {
      const response = await authedAPI(
        `/admin/deposits/limits/${userId}/reset`,
        'POST',
        null,
        true
      );

      if (response && response.success) {
        createNotification('success', 'Deposit limit reset');
        refetchLimits();
      } else {
        createNotification('error', 'Failed to reset limit');
      }
    } catch (e) {
      console.error('Failed to reset limit:', e);
      createNotification('error', 'Failed to reset limit');
    }
  }

  async function unblockUser(blockId) {
    if (!confirm('Are you sure you want to unblock this user?')) return;

    try {
      const response = await authedAPI(
        `/admin/deposits/blocks/${blockId}/unblock`,
        'POST',
        null,
        true
      );

      if (response && response.success) {
        createNotification('success', 'User unblocked');
        refetchBlocks();
      } else {
        createNotification('error', 'Failed to unblock user');
      }
    } catch (e) {
      console.error('Failed to unblock user:', e);
      createNotification('error', 'Failed to unblock user');
    }
  }

  // Search functionality
  async function handleSearch() {
    if (!searchQuery() || searchQuery().length < 2) {
      createNotification('error', 'Search query must be at least 2 characters');
      return;
    }

    setIsSearching(true);
    try {
      const response = await authedAPI(
        `/admin/deposits/search?query=${encodeURIComponent(searchQuery())}&type=${activeTab()}`,
        'GET',
        null
      );

      if (response) {
        setSearchResults(response);
        createNotification('success', 'Search completed');
      }
    } catch (e) {
      console.error('Search failed:', e);
      createNotification('error', 'Search failed');
    } finally {
      setIsSearching(false);
    }
  }

  function clearSearch() {
    setSearchQuery('');
    setSearchResults(null);
  }

  // Queue management
  async function fetchQueueStatus() {
    try {
      const response = await authedAPI(
        '/admin/deposits/queue/status',
        'GET',
        null
      );
      if (response) {
        setQueueStatus(response);
      }
    } catch (e) {
      console.error('Failed to fetch queue status:', e);
    }
  }

  function openMoveModal(botId, userId, username, currentPosition) {
    setMoveUserData({ botId, userId, username, currentPosition });
    setMovePosition(currentPosition || 1);
    setShowMoveModal(true);
  }

  function closeMoveModal() {
    setShowMoveModal(false);
    setMoveUserData(null);
    setMovePosition(1);
  }

  async function confirmMoveUser() {
    const data = moveUserData();
    if (!data) return;

    try {
      const response = await authedAPI(
        '/admin/deposits/queue/move',
        'POST',
        { botId: data.botId, userId: data.userId, newPosition: movePosition() },
        true
      );

      if (response && response.success) {
        createNotification(
          'success',
          `Moved ${data.username} to position ${response.newPosition}`
        );
        refetchQueue();
        fetchQueueStatus();
        closeMoveModal();
      }
    } catch (e) {
      console.error('Failed to move user:', e);
      createNotification('error', 'Failed to move user in queue');
    }
  }

  function skipCurrentUser(botId, botName) {
    openReasonModal('skipUser', { botId, botName });
  }

  async function executeSkipUser(botId, reason) {
    try {
      const response = await authedAPI(
        '/admin/deposits/queue/skip',
        'POST',
        { botId, reason },
        true
      );

      if (response && response.success) {
        createNotification('success', 'User skipped');
        refetchQueue();
        fetchQueueStatus();
      }
    } catch (e) {
      console.error('Failed to skip user:', e);
      createNotification('error', 'Failed to skip user');
    }
  }

  async function toggleBotPause(botId, pause) {
    const action = pause ? 'pause' : 'resume';
    if (!confirm(`Are you sure you want to ${action} this bot?`)) return;

    try {
      const response = await authedAPI(
        `/admin/deposits/bots/${botId}/pause`,
        'POST',
        { pause },
        true
      );

      if (response && response.success) {
        createNotification('success', `Bot ${pause ? 'paused' : 'resumed'}`);
        refetchBots();
        fetchQueueStatus();
      }
    } catch (e) {
      console.error('Failed to toggle bot:', e);
      createNotification('error', `Failed to ${action} bot`);
    }
  }

  // Bulk actions
  function toggleSelectAll() {
    const currentTab = activeTab();
    const data =
      currentTab === 'queue'
        ? queue()?.queue
        : currentTab === 'strikes'
          ? strikes()?.strikes
          : currentTab === 'limits'
            ? limits()?.limits
            : blocks()?.blocks;

    if (!data) return;

    if (selectedItems().length === data.length) {
      setSelectedItems([]);
    } else {
      const ids = data.map((item) =>
        currentTab === 'queue'
          ? item.userId
          : currentTab === 'strikes'
            ? item.userId
            : currentTab === 'limits'
              ? item.userId
              : item.id
      );
      setSelectedItems(ids);
    }
  }

  function toggleSelectItem(id) {
    if (selectedItems().includes(id)) {
      setSelectedItems(selectedItems().filter((i) => i !== id));
    } else {
      setSelectedItems([...selectedItems(), id]);
    }
  }

  function bulkClearQueue() {
    if (selectedItems().length === 0) return;
    openReasonModal('bulkClear', { count: selectedItems().length });
  }

  async function executeBulkClear(reason) {
    try {
      const response = await authedAPI(
        '/admin/deposits/queue/bulk-clear',
        'POST',
        { userIds: selectedItems(), reason },
        true
      );

      if (response && response.success) {
        createNotification('success', `Cleared ${response.usersCleared} users`);
        setSelectedItems([]);
        refetchQueue();
      }
    } catch (e) {
      console.error('Bulk clear failed:', e);
      createNotification('error', 'Bulk clear failed');
    }
  }

  function bulkResetStrikes() {
    if (selectedItems().length === 0) return;
    openReasonModal('bulkResetStrikes', { count: selectedItems().length });
  }

  async function executeBulkResetStrikes(reason) {
    try {
      const response = await authedAPI(
        '/admin/deposits/strikes/bulk-reset',
        'POST',
        { userIds: selectedItems(), reason },
        true
      );

      if (response && response.success) {
        createNotification(
          'success',
          `Reset strikes for ${response.usersCleared} users`
        );
        setSelectedItems([]);
        refetchStrikes();
      }
    } catch (e) {
      console.error('Bulk reset failed:', e);
      createNotification('error', 'Bulk reset failed');
    }
  }

  async function bulkResetLimits() {
    if (selectedItems().length === 0) return;
    if (!confirm(`Reset limits for ${selectedItems().length} users?`)) return;

    try {
      const response = await authedAPI(
        '/admin/deposits/limits/bulk-reset',
        'POST',
        { userIds: selectedItems() },
        true
      );

      if (response && response.success) {
        createNotification('success', `Reset ${response.limitsReset} limits`);
        setSelectedItems([]);
        refetchLimits();
      }
    } catch (e) {
      console.error('Bulk reset failed:', e);
      createNotification('error', 'Bulk reset failed');
    }
  }

  function formatDate(dateStr) {
    if (!dateStr) return 'N/A';
    const date = new Date(dateStr);
    return date.toLocaleString();
  }

  function getStatusColor(status) {
    switch (status) {
      case 'deposited':
        return '#10b981';
      case 'processing':
        return '#3b82f6';
      case 'friend-pending':
        return '#f59e0b';
      case 'failed':
        return '#ef4444';
      default:
        return '#6b7280';
    }
  }

  return (
    <div class={styles.container}>
      <h1>Deposit Management</h1>

      {/* Stats Overview */}
      <Show when={!stats.loading && stats()}>
        <div class={styles.statsOverview}>
          <div class={styles.statCard}>
            <h3>Total Deposits</h3>
            <p class={styles.statValue}>{stats()?.stats?.totalDeposits || 0}</p>
          </div>
          <div class={styles.statCard}>
            <h3>Completed</h3>
            <p class={styles.statValue} style={{ color: '#10b981' }}>
              {stats()?.stats?.completedDeposits || 0}
            </p>
          </div>
          <div class={styles.statCard}>
            <h3>Pending</h3>
            <p class={styles.statValue} style={{ color: '#f59e0b' }}>
              {stats()?.stats?.pendingDeposits || 0}
            </p>
          </div>
          <div class={styles.statCard}>
            <h3>Failed</h3>
            <p class={styles.statValue} style={{ color: '#ef4444' }}>
              {stats()?.stats?.failedDeposits || 0}
            </p>
          </div>
          <div class={styles.statCard}>
            <h3>Total Value</h3>
            <p class={styles.statValue}>
              {(stats()?.stats?.totalValue || 0).toLocaleString()}
            </p>
          </div>
        </div>
      </Show>

      {/* Tabs */}
      <div class={styles.tabs}>
        <button
          class={activeTab() === 'queue' ? styles.activeTab : ''}
          onClick={() => {
            setActiveTab('queue');
            clearSearch();
            setSelectedItems([]);
          }}
        >
          Queue ({queue()?.total || 0})
        </button>
        <button
          class={activeTab() === 'strikes' ? styles.activeTab : ''}
          onClick={() => {
            setActiveTab('strikes');
            clearSearch();
            setSelectedItems([]);
          }}
        >
          Strikes ({strikes()?.total || 0})
        </button>
        <button
          class={activeTab() === 'limits' ? styles.activeTab : ''}
          onClick={() => {
            setActiveTab('limits');
            clearSearch();
            setSelectedItems([]);
          }}
        >
          Limits ({limits()?.total || 0})
        </button>
        <button
          class={activeTab() === 'blocks' ? styles.activeTab : ''}
          onClick={() => {
            setActiveTab('blocks');
            clearSearch();
            setSelectedItems([]);
          }}
        >
          Blocks ({blocks()?.total || 0})
        </button>
        <button
          class={activeTab() === 'bots' ? styles.activeTab : ''}
          onClick={() => {
            setActiveTab('bots');
            clearSearch();
            setSelectedItems([]);
          }}
        >
          Bots ({bots()?.bots?.length || 0})
        </button>
        <button
          class={activeTab() === 'health' ? styles.activeTab : ''}
          onClick={() => {
            setActiveTab('health');
            clearSearch();
            setSelectedItems([]);
          }}
        >
          Queue Health
        </button>
      </div>

      {/* Search Bar */}
      <div class={styles.searchBar}>
        <input
          type="text"
          placeholder={`Search ${activeTab()}...`}
          value={searchQuery()}
          onInput={(e) => setSearchQuery(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
          class={styles.searchInput}
        />
        <button
          class={styles.searchButton}
          onClick={handleSearch}
          disabled={isSearching()}
        >
          {isSearching() ? 'Searching...' : 'Search'}
        </button>
        <Show when={searchResults()}>
          <button class={styles.clearButton} onClick={clearSearch}>
            Clear Search
          </button>
        </Show>
        <Show when={activeTab() === 'queue'}>
          <button
            class={styles.queueStatusButton}
            onClick={() => {
              fetchQueueStatus();
              setShowQueueStatus(true);
            }}
          >
            View Queue Status
          </button>
        </Show>
      </div>

      {/* Bulk Actions Bar */}
      <Show when={selectedItems().length > 0}>
        <div class={styles.bulkActionsBar}>
          <span class={styles.selectionCount}>
            {selectedItems().length} selected
          </span>
          <Show when={activeTab() === 'queue'}>
            <button class={styles.bulkButton} onClick={bulkClearQueue}>
              Clear Selected
            </button>
          </Show>
          <Show when={activeTab() === 'strikes'}>
            <button class={styles.bulkButton} onClick={bulkResetStrikes}>
              Reset Selected
            </button>
          </Show>
          <Show when={activeTab() === 'limits'}>
            <button class={styles.bulkButton} onClick={bulkResetLimits}>
              Reset Selected
            </button>
          </Show>
          <button
            class={styles.bulkCancelButton}
            onClick={() => setSelectedItems([])}
          >
            Cancel
          </button>
        </div>
      </Show>

      {/* Queue Tab */}
      <Show when={activeTab() === 'queue'}>
        <div class={styles.section}>
          <h2>Deposit Queue</h2>
          <Show
            when={!queue.loading && (searchResults()?.queue || queue()?.queue)}
            fallback={<Loader />}
          >
            <Show
              when={(searchResults()?.queue || queue()?.queue)?.length > 0}
              fallback={<p>No pending deposits</p>}
            >
              <div class={styles.tableContainer}>
                <table class={styles.table}>
                  <thead>
                    <tr>
                      <th>
                        <input
                          type="checkbox"
                          checked={selectedItems().length > 0}
                          onChange={toggleSelectAll}
                        />
                      </th>
                      <th>User</th>
                      <th>Item</th>
                      <th>Value</th>
                      <th>Bot</th>
                      <th>Status</th>
                      <th>Assigned</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    <For each={searchResults()?.queue || queue()?.queue}>
                      {(item) => (
                        <tr>
                          <td>
                            <input
                              type="checkbox"
                              checked={selectedItems().includes(item.userId)}
                              onChange={() => toggleSelectItem(item.userId)}
                            />
                          </td>
                          <td>
                            <div>{item.username}</div>
                            <div class={styles.subText}>ID: {item.userId}</div>
                          </td>
                          <td>
                            <div class={styles.itemCell}>
                              <img
                                src={item.image_url}
                                alt={item.itemName}
                                class={styles.itemImage}
                              />
                              <span>{item.itemName}</span>
                            </div>
                          </td>
                          <td>{item.value.toLocaleString()}</td>
                          <td>{item.botName}</td>
                          <td>
                            <span
                              class={styles.statusBadge}
                              style={{
                                'background-color': getStatusColor(item.status),
                              }}
                            >
                              {item.status}
                            </span>
                          </td>
                          <td>{formatDate(item.assignedAt)}</td>
                          <td>
                            <div class={styles.actionButtons}>
                              <button
                                class={styles.primaryButton}
                                onClick={() =>
                                  openMoveModal(
                                    item.botId,
                                    item.userId,
                                    item.username,
                                    null
                                  )
                                }
                              >
                                Move
                              </button>
                              <button
                                class={styles.dangerButton}
                                onClick={() =>
                                  clearUserDeposit(item.userId, item.username)
                                }
                              >
                                Clear
                              </button>
                            </div>
                          </td>
                        </tr>
                      )}
                    </For>
                  </tbody>
                </table>
              </div>
              <Show when={queue()?.totalPages > 1}>
                <div style={{ 'margin-top': '20px' }}>
                  <Pagination
                    page={queuePage()}
                    setPage={(newPage) => {
                      setQueuePage(newPage);
                      refetchQueue();
                    }}
                    total={queue()?.totalPages || 1}
                    isLoading={queue.loading}
                    loadedPages={new Set()}
                    loadPage={() => refetchQueue()}
                  />
                </div>
              </Show>
            </Show>
          </Show>
        </div>
      </Show>

      {/* Strikes Tab */}
      <Show when={activeTab() === 'strikes'}>
        <div class={styles.section}>
          <h2>User Strikes</h2>
          <Show
            when={!strikes.loading && (searchResults()?.strikes || strikes())}
            fallback={<Loader />}
          >
            <Show
              when={
                (searchResults()?.strikes || strikes()?.strikes)?.length > 0
              }
              fallback={<p>No users with strikes</p>}
            >
              <div class={styles.tableContainer}>
                <table class={styles.table}>
                  <thead>
                    <tr>
                      <th>
                        <input
                          type="checkbox"
                          checked={selectedItems().length > 0}
                          onChange={toggleSelectAll}
                        />
                      </th>
                      <th>User</th>
                      <th>Strikes</th>
                      <th>Last Strike</th>
                      <th>Bot</th>
                      <th>Reason</th>
                      <th>Can Deposit</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    <For each={searchResults()?.strikes || strikes()?.strikes}>
                      {(strike) => (
                        <tr>
                          <td>
                            <input
                              type="checkbox"
                              checked={selectedItems().includes(strike.userId)}
                              onChange={() => toggleSelectItem(strike.userId)}
                            />
                          </td>
                          <td>
                            <div>{strike.username}</div>
                            <div class={styles.subText}>
                              ID: {strike.userId}
                            </div>
                          </td>
                          <td>
                            <span
                              class={styles.strikeBadge}
                              style={{
                                'background-color':
                                  strike.strikes >= 3
                                    ? '#ef4444'
                                    : strike.strikes >= 2
                                      ? '#f59e0b'
                                      : '#3b82f6',
                              }}
                            >
                              {strike.strikes}
                            </span>
                          </td>
                          <td>{formatDate(strike.lastStrikeAt)}</td>
                          <td>
                            <Show
                              when={strike.lastStrikeBotName}
                              fallback={<span class={styles.subText}>N/A</span>}
                            >
                              <div>{strike.lastStrikeBotName}</div>
                              <div class={styles.subText}>
                                ID: {strike.lastStrikeBotId}
                              </div>
                            </Show>
                          </td>
                          <td class={styles.reasonCell}>
                            {strike.lastStrikeReason || 'N/A'}
                          </td>
                          <td>
                            <span
                              class={styles.statusBadge}
                              style={{
                                'background-color': strike.canDeposit
                                  ? '#10b981'
                                  : '#ef4444',
                              }}
                            >
                              {strike.canDeposit ? 'Yes' : 'No'}
                            </span>
                          </td>
                          <td>
                            <div class={styles.actionButtons}>
                              <button
                                class={styles.primaryButton}
                                onClick={() => {
                                  setSelectedUser(strike.userId);
                                  setShowStrikeHistory(true);
                                }}
                              >
                                History
                              </button>
                              <button
                                class={styles.warningButton}
                                onClick={() => {
                                  if (
                                    confirm(
                                      `Remove how many strikes? (Current: ${strike.strikes})`
                                    )
                                  ) {
                                    removeStrikes(strike.userId);
                                  }
                                }}
                              >
                                Remove
                              </button>
                              <button
                                class={styles.dangerButton}
                                onClick={() => resetStrikes(strike.userId)}
                              >
                                Reset All
                              </button>
                            </div>
                          </td>
                        </tr>
                      )}
                    </For>
                  </tbody>
                </table>
              </div>
              <Show when={strikes()?.totalPages > 1}>
                <div style={{ 'margin-top': '20px' }}>
                  <Pagination
                    page={strikesPage()}
                    setPage={(newPage) => {
                      setStrikesPage(newPage);
                      refetchStrikes();
                    }}
                    total={strikes()?.totalPages || 1}
                    isLoading={strikes.loading}
                    loadedPages={new Set()}
                    loadPage={() => refetchStrikes()}
                  />
                </div>
              </Show>
            </Show>
          </Show>
        </div>
      </Show>

      {/* Limits Tab */}
      <Show when={activeTab() === 'limits'}>
        <div class={styles.section}>
          <h2>Deposit Limits</h2>
          <Show
            when={!limits.loading && (searchResults()?.limits || limits())}
            fallback={<Loader />}
          >
            <Show
              when={(searchResults()?.limits || limits()?.limits)?.length > 0}
              fallback={<p>No users at deposit limit</p>}
            >
              <div class={styles.tableContainer}>
                <table class={styles.table}>
                  <thead>
                    <tr>
                      <th>
                        <input
                          type="checkbox"
                          checked={selectedItems().length > 0}
                          onChange={toggleSelectAll}
                        />
                      </th>
                      <th>User</th>
                      <th>Deposits Used</th>
                      <th>Last Reset</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    <For each={searchResults()?.limits || limits()?.limits}>
                      {(limit) => (
                        <tr>
                          <td>
                            <input
                              type="checkbox"
                              checked={selectedItems().includes(limit.userId)}
                              onChange={() => toggleSelectItem(limit.userId)}
                            />
                          </td>
                          <td>
                            <div>{limit.username}</div>
                            <div class={styles.subText}>ID: {limit.userId}</div>
                          </td>
                          <td>
                            <span class={styles.limitBadge}>
                              {limit.depositCount} / 5
                            </span>
                          </td>
                          <td>{formatDate(limit.lastResetAt)}</td>
                          <td>
                            <button
                              class={styles.primaryButton}
                              onClick={() => resetLimit(limit.userId)}
                            >
                              Reset Limit
                            </button>
                          </td>
                        </tr>
                      )}
                    </For>
                  </tbody>
                </table>
              </div>
              <Show when={limits()?.totalPages > 1}>
                <div style={{ 'margin-top': '20px' }}>
                  <Pagination
                    page={limitsPage()}
                    setPage={(newPage) => {
                      setLimitsPage(newPage);
                      refetchLimits();
                    }}
                    total={limits()?.totalPages || 1}
                    isLoading={limits.loading}
                    loadedPages={new Set()}
                    loadPage={() => refetchLimits()}
                  />
                </div>
              </Show>
            </Show>
          </Show>
        </div>
      </Show>

      {/* Blocks Tab */}
      <Show when={activeTab() === 'blocks'}>
        <div class={styles.section}>
          <h2>Blocked Users</h2>
          <Show when={!blocks.loading && blocks()} fallback={<Loader />}>
            <Show
              when={blocks()?.blocks?.length > 0}
              fallback={<p>No blocked users</p>}
            >
              <div class={styles.tableContainer}>
                <table class={styles.table}>
                  <thead>
                    <tr>
                      <th>User</th>
                      <th>Bot</th>
                      <th>Reason</th>
                      <th>Blocked At</th>
                      <th>Expires At</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    <For each={blocks()?.blocks}>
                      {(block) => (
                        <tr>
                          <td>
                            <div>{block.username || 'Unknown'}</div>
                            <div class={styles.subText}>
                              ID: {block.userRobloxId}
                            </div>
                          </td>
                          <td>{block.botName || 'Unknown Bot'}</td>
                          <td class={styles.reasonCell}>
                            {block.reason || 'N/A'}
                          </td>
                          <td>{formatDate(block.blockedAt)}</td>
                          <td>{formatDate(block.expiresAt)}</td>
                          <td>
                            <button
                              class={styles.successButton}
                              onClick={() => unblockUser(block.id)}
                            >
                              Unblock
                            </button>
                          </td>
                        </tr>
                      )}
                    </For>
                  </tbody>
                </table>
              </div>
              <Show when={blocks()?.totalPages > 1}>
                <div style={{ 'margin-top': '20px' }}>
                  <Pagination
                    page={blocksPage()}
                    setPage={(newPage) => {
                      setBlocksPage(newPage);
                      refetchBlocks();
                    }}
                    total={blocks()?.totalPages || 1}
                    isLoading={blocks.loading}
                    loadedPages={new Set()}
                    loadPage={() => refetchBlocks()}
                  />
                </div>
              </Show>
            </Show>
          </Show>
        </div>
      </Show>

      {/* Bots Tab */}
      <Show when={activeTab() === 'bots'}>
        <div class={styles.section}>
          <h2>Bot Management</h2>
          <Show when={!bots.loading && bots()} fallback={<Loader />}>
            <Show
              when={bots()?.bots?.length > 0}
              fallback={<p>No bots found</p>}
            >
              <div class={styles.botsGrid}>
                <For each={bots()?.bots}>
                  {(bot) => (
                    <div class={styles.botCard}>
                      <div class={styles.botHeader}>
                        <img
                          src={
                            bot.image_url || 'https://via.placeholder.com/100'
                          }
                          alt={bot.name}
                          class={styles.botAvatar}
                        />
                        <div class={styles.botInfo}>
                          <h3>{bot.name}</h3>
                          <p class={styles.subText}>ID: {bot.robloxId}</p>
                        </div>
                      </div>
                      <div class={styles.botStats}>
                        <div class={styles.botStat}>
                          <span class={styles.statLabel}>Status:</span>
                          <span
                            class={styles.statusBadge}
                            style={{
                              'background-color':
                                bot.onlineStatus === 'online'
                                  ? '#10b981'
                                  : bot.status === 'paused'
                                    ? '#f59e0b'
                                    : '#ef4444',
                            }}
                          >
                            {bot.status === 'paused'
                              ? 'Paused'
                              : bot.onlineStatus || 'Offline'}
                          </span>
                        </div>
                        <div class={styles.botStat}>
                          <span class={styles.statLabel}>Queue:</span>
                          <span class={styles.statValue}>
                            {bot.queueLength || 0}
                          </span>
                        </div>
                        <div class={styles.botStat}>
                          <span class={styles.statLabel}>Capacity:</span>
                          <span class={styles.statValue}>
                            {bot.currentCapacity || 0} / {bot.maxCapacity || 0}
                          </span>
                        </div>
                        <Show when={bot.processing}>
                          <div class={styles.botStat}>
                            <span class={styles.statLabel}>Processing:</span>
                            <span class={styles.statValue}>
                              User {bot.processing.userId}
                            </span>
                          </div>
                        </Show>
                      </div>
                      <div class={styles.botActions}>
                        <Show
                          when={bot.status !== 'paused'}
                          fallback={
                            <button
                              class={styles.successButton}
                              onClick={() =>
                                toggleBotPause(bot.robloxId, false)
                              }
                            >
                              Resume
                            </button>
                          }
                        >
                          <button
                            class={styles.warningButton}
                            onClick={() => toggleBotPause(bot.robloxId, true)}
                          >
                            Pause
                          </button>
                        </Show>
                        <Show when={bot.processing}>
                          <button
                            class={styles.dangerButton}
                            onClick={() =>
                              skipCurrentUser(bot.robloxId, bot.name)
                            }
                          >
                            Skip Current
                          </button>
                        </Show>
                      </div>
                    </div>
                  )}
                </For>
              </div>
            </Show>
          </Show>
        </div>
      </Show>

      {/* Queue Status Modal */}
      <Show when={showQueueStatus() && queueStatus()}>
        <div class={styles.modal} onClick={() => setShowQueueStatus(false)}>
          <div class={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <div class={styles.modalHeader}>
              <h2>Live Queue Status</h2>
              <button
                class={styles.closeButton}
                onClick={() => setShowQueueStatus(false)}
              >
                ×
              </button>
            </div>
            <div class={styles.modalBody}>
              <div class={styles.queueSummary}>
                <p>
                  <strong>Total Queued:</strong>{' '}
                  {queueStatus()?.totalQueued || 0}
                </p>
                <p>
                  <strong>Total Processing:</strong>{' '}
                  {queueStatus()?.totalProcessing || 0}
                </p>
              </div>

              <h3>Processing Now</h3>
              <Show
                when={Object.keys(queueStatus()?.processing || {}).length > 0}
                fallback={<p>No users currently being processed</p>}
              >
                <div class={styles.processingList}>
                  <For each={Object.entries(queueStatus()?.processing || {})}>
                    {([botId, entry]) => (
                      <div class={styles.processingEntry}>
                        <strong>{entry.botName}</strong>
                        <p>
                          User: {entry.username} (ID: {entry.userId})
                        </p>
                        <p>
                          Processing for:{' '}
                          {Math.floor(entry.processingTime / 1000)}s
                        </p>
                        <p>Step: {entry.currentStep}</p>
                        <button
                          class={styles.dangerButton}
                          onClick={() => skipCurrentUser(botId, entry.botName)}
                        >
                          Skip
                        </button>
                      </div>
                    )}
                  </For>
                </div>
              </Show>

              <h3>Queues by Bot</h3>
              <Show
                when={Object.keys(queueStatus()?.queues || {}).length > 0}
                fallback={<p>No queued users</p>}
              >
                <For each={Object.entries(queueStatus()?.queues || {})}>
                  {([botId, queueData]) => (
                    <div class={styles.queueSection}>
                      <h4>
                        {queueData.botName} ({queueData.queue.length} in queue)
                      </h4>
                      <Show when={queueData.queue.length > 0}>
                        <div class={styles.queueList}>
                          <For each={queueData.queue}>
                            {(user) => (
                              <div class={styles.queueEntry}>
                                <span class={styles.queuePosition}>
                                  #{user.position}
                                </span>
                                <span class={styles.queueUser}>
                                  {user.username}
                                </span>
                                <span class={styles.queueWait}>
                                  Wait: {Math.floor(user.waitTime / 1000)}s
                                </span>
                                <div class={styles.queueActions}>
                                  <button
                                    class={styles.smallButton}
                                    onClick={() =>
                                      openMoveModal(
                                        botId,
                                        user.userId,
                                        user.username,
                                        user.position
                                      )
                                    }
                                  >
                                    Move
                                  </button>
                                </div>
                              </div>
                            )}
                          </For>
                        </div>
                      </Show>
                    </div>
                  )}
                </For>
              </Show>
            </div>
          </div>
        </div>
      </Show>

      {/* Strike History Modal */}
      <Show when={showStrikeHistory() && strikeHistory()}>
        <div class={styles.modal} onClick={() => setShowStrikeHistory(false)}>
          <div class={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <div class={styles.modalHeader}>
              <h2>Strike History - {strikeHistory()?.user?.username}</h2>
              <button
                class={styles.closeButton}
                onClick={() => setShowStrikeHistory(false)}
              >
                ×
              </button>
            </div>
            <div class={styles.modalBody}>
              <Show when={strikeHistory()?.currentStrikes}>
                <div class={styles.currentStrikes}>
                  <h3>Current Status</h3>
                  <p>
                    <strong>Strikes:</strong>{' '}
                    {strikeHistory()?.currentStrikes?.strikes}
                  </p>
                  <p>
                    <strong>Last Strike:</strong>{' '}
                    {formatDate(strikeHistory()?.currentStrikes?.lastStrikeAt)}
                  </p>
                  <p>
                    <strong>Reason:</strong>{' '}
                    {strikeHistory()?.currentStrikes?.lastStrikeReason}
                  </p>
                </div>
              </Show>
              <h3>History</h3>
              <Show
                when={strikeHistory()?.history?.length > 0}
                fallback={<p>No strike history</p>}
              >
                <div class={styles.historyList}>
                  <For each={strikeHistory()?.history}>
                    {(entry) => (
                      <div class={styles.historyEntry}>
                        <div class={styles.historyHeader}>
                          <span class={styles.strikeNumber}>
                            Strike #{entry.strikeNumber}
                          </span>
                          <span class={styles.historyDate}>
                            {formatDate(entry.createdAt)}
                          </span>
                        </div>
                        <p class={styles.historyReason}>{entry.reason}</p>
                      </div>
                    )}
                  </For>
                </div>
              </Show>
            </div>
          </div>
        </div>
      </Show>

      {/* Reason Modal */}
      <Show when={showReasonModal() && reasonModalData()}>
        <div class={styles.modal} onClick={closeReasonModal}>
          <div class={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <div class={styles.modalHeader}>
              <h2>
                {reasonModalData()?.action === 'clearDeposit' &&
                  'Clear User Deposit'}
                {reasonModalData()?.action === 'removeQueue' &&
                  'Remove From Queue'}
                {reasonModalData()?.action === 'skipUser' &&
                  'Skip Current User'}
                {reasonModalData()?.action === 'bulkClear' &&
                  'Bulk Clear Queue'}
                {reasonModalData()?.action === 'bulkResetStrikes' &&
                  'Bulk Reset Strikes'}
              </h2>
              <button class={styles.closeButton} onClick={closeReasonModal}>
                ×
              </button>
            </div>
            <div class={styles.modalBody}>
              <div class={styles.reasonModalContent}>
                <Show when={reasonModalData()?.username}>
                  <div class={styles.userInfo}>
                    <p>
                      <strong>User:</strong> {reasonModalData()?.username}
                    </p>
                  </div>
                </Show>
                <Show when={reasonModalData()?.botName}>
                  <div class={styles.userInfo}>
                    <p>
                      <strong>Bot:</strong> {reasonModalData()?.botName}
                    </p>
                  </div>
                </Show>
                <Show when={reasonModalData()?.count}>
                  <div class={styles.userInfo}>
                    <p>
                      <strong>Selected:</strong> {reasonModalData()?.count}{' '}
                      users
                    </p>
                  </div>
                </Show>

                <div class={styles.inputGroup}>
                  <label for="reasonInput" class={styles.inputLabel}>
                    Reason (Optional)
                  </label>
                  <textarea
                    id="reasonInput"
                    value={reasonInput()}
                    onInput={(e) => setReasonInput(e.target.value)}
                    class={styles.reasonTextarea}
                    placeholder="Enter reason for this action..."
                    rows="3"
                  />
                  <p class={styles.inputHint}>
                    Leave empty to use default reason
                  </p>
                </div>

                <div class={styles.modalActions}>
                  <button
                    class={styles.cancelButton}
                    onClick={closeReasonModal}
                  >
                    Cancel
                  </button>
                  <button
                    class={styles.confirmButton}
                    onClick={confirmReasonAction}
                  >
                    Confirm
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </Show>

      {/* Move User Modal */}
      <Show when={showMoveModal() && moveUserData()}>
        <div class={styles.modal} onClick={closeMoveModal}>
          <div class={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <div class={styles.modalHeader}>
              <h2>Move User in Queue</h2>
              <button class={styles.closeButton} onClick={closeMoveModal}>
                ×
              </button>
            </div>
            <div class={styles.modalBody}>
              <div class={styles.moveModalContent}>
                <div class={styles.userInfo}>
                  <p>
                    <strong>User:</strong> {moveUserData()?.username}
                  </p>
                  <p>
                    <strong>User ID:</strong> {moveUserData()?.userId}
                  </p>
                  <Show when={moveUserData()?.currentPosition}>
                    <p>
                      <strong>Current Position:</strong> #
                      {moveUserData()?.currentPosition}
                    </p>
                  </Show>
                </div>

                <div class={styles.inputGroup}>
                  <label for="movePosition" class={styles.inputLabel}>
                    New Position
                  </label>
                  <input
                    id="movePosition"
                    type="number"
                    min="1"
                    value={movePosition()}
                    onInput={(e) =>
                      setMovePosition(parseInt(e.target.value) || 1)
                    }
                    class={styles.positionInput}
                    placeholder="Enter position..."
                  />
                  <p class={styles.inputHint}>Position 1 = front of queue</p>
                </div>

                <div class={styles.modalActions}>
                  <button class={styles.cancelButton} onClick={closeMoveModal}>
                    Cancel
                  </button>
                  <button
                    class={styles.confirmButton}
                    onClick={confirmMoveUser}
                  >
                    Move User
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </Show>

      {/* Queue Health Tab */}
      <Show when={activeTab() === 'health'}>
        <div class={styles.section}>
          <h2>Queue Health Monitor</h2>
          <Show when={queueHealth()} fallback={<Loader />}>
            <div class={styles.healthGrid}>
              {/* Queue Manager Stats */}
              <div class={styles.healthCard}>
                <h3>Queue Manager</h3>
                <div class={styles.stat}>
                  <span>Processing:</span>
                  <strong>
                    {queueHealth()?.queueManager?.processing || 0}
                  </strong>
                </div>
                <div class={styles.stat}>
                  <span>Total Waiting:</span>
                  <strong>
                    {queueHealth()?.queueManager?.totalQueued || 0}
                  </strong>
                </div>
                <Show when={queueHealth()?.queueManager?.queuesByBot}>
                  <div class={styles.botQueues}>
                    <h4>Per-Bot Queues:</h4>
                    <For
                      each={Object.entries(
                        queueHealth().queueManager.queuesByBot
                      )}
                    >
                      {([botId, length]) => (
                        <div class={styles.botQueueItem}>
                          <span>Bot {botId}:</span> <strong>{length}</strong>
                        </div>
                      )}
                    </For>
                  </div>
                </Show>
              </div>

              {/* Database Stats */}
              <div class={styles.healthCard}>
                <h3>Database Status</h3>
                <div class={styles.stat}>
                  <span>Total Active:</span>
                  <strong>{queueHealth()?.database?.total || 0}</strong>
                </div>
                <div class={styles.stat}>
                  <span>Queued:</span>
                  <strong>{queueHealth()?.database?.queued || 0}</strong>
                </div>
                <div class={styles.stat}>
                  <span>Friend Pending:</span>
                  <strong>{queueHealth()?.database?.friendPending || 0}</strong>
                </div>
                <div class={styles.stat}>
                  <span>Processing:</span>
                  <strong>{queueHealth()?.database?.processing || 0}</strong>
                </div>
                <div class={styles.stat}>
                  <span>In Progress:</span>
                  <strong>{queueHealth()?.database?.inProgress || 0}</strong>
                </div>
              </div>

              {/* Bot Stats */}
              <div class={styles.healthCard}>
                <h3>Bot Status</h3>
                <div class={styles.stat}>
                  <span>Total Bots:</span>
                  <strong>{queueHealth()?.bots?.total || 0}</strong>
                </div>
                <div class={styles.stat}>
                  <span>Online:</span>
                  <strong class={styles.online}>
                    {queueHealth()?.bots?.online || 0}
                  </strong>
                </div>
                <div class={styles.stat}>
                  <span>Offline:</span>
                  <strong class={styles.offline}>
                    {(queueHealth()?.bots?.total || 0) -
                      (queueHealth()?.bots?.online || 0)}
                  </strong>
                </div>
              </div>

              {/* Rate Limiter Stats */}
              <div class={styles.healthCard}>
                <h3>Rate Limiter</h3>
                <div class={styles.stat}>
                  <span>Active Users:</span>
                  <strong>
                    {queueHealth()?.rateLimiter?.activeUsers || 0}
                  </strong>
                </div>
                <div class={styles.stat}>
                  <span>Attempts/Min:</span>
                  <strong>
                    {queueHealth()?.rateLimiter?.globalAttemptsLastMinute || 0}
                  </strong>
                </div>
                <div class={styles.stat}>
                  <span>Attempts/Sec:</span>
                  <strong>
                    {queueHealth()?.rateLimiter?.globalAttemptsLastSecond || 0}
                  </strong>
                </div>
              </div>

              {/* Runtime Metrics */}
              <div class={styles.healthCard}>
                <h3>System Runtime</h3>
                <div class={styles.stat}>
                  <span>Uptime:</span>
                  <strong>
                    {Math.floor((queueHealth()?.uptime || 0) / 60)} min
                  </strong>
                </div>
                <div class={styles.stat}>
                  <span>Memory (RSS):</span>
                  <strong>
                    {Math.floor(
                      (queueHealth()?.memoryUsage?.rss || 0) / 1024 / 1024
                    )}{' '}
                    MB
                  </strong>
                </div>
                <div class={styles.stat}>
                  <span>Memory (Heap):</span>
                  <strong>
                    {Math.floor(
                      (queueHealth()?.memoryUsage?.heapUsed || 0) / 1024 / 1024
                    )}{' '}
                    MB
                  </strong>
                </div>
              </div>

              {/* Queue Details */}
              <Show when={queueHealth()?.runtime?.queueDetails?.length > 0}>
                <div
                  class={styles.healthCard}
                  style={{ 'grid-column': '1 / -1' }}
                >
                  <h3>Queue Details</h3>
                  <div class={styles.tableContainer}>
                    <table class={styles.table}>
                      <thead>
                        <tr>
                          <th>Bot ID</th>
                          <th>Queue Length</th>
                          <th>Processing</th>
                          <th>Oldest Entry</th>
                          <th>Wait Time</th>
                        </tr>
                      </thead>
                      <tbody>
                        <For each={queueHealth().runtime.queueDetails}>
                          {(detail) => (
                            <tr>
                              <td>{detail.botId}</td>
                              <td>{detail.queueLength}</td>
                              <td>
                                <span
                                  class={
                                    detail.processing
                                      ? styles.statusActive
                                      : styles.statusIdle
                                  }
                                >
                                  {detail.processing ? 'Yes' : 'No'}
                                </span>
                              </td>
                              <td>
                                {detail.oldestEntry
                                  ? `User ${detail.oldestEntry.userId}`
                                  : 'N/A'}
                              </td>
                              <td>
                                {detail.oldestEntry
                                  ? `${detail.oldestEntry.waitTime}s`
                                  : 'N/A'}
                              </td>
                            </tr>
                          )}
                        </For>
                      </tbody>
                    </table>
                  </div>
                </div>
              </Show>
            </div>

            <div class={styles.healthInfo}>
              <p>
                <strong>Last Updated:</strong>{' '}
                {new Date(queueHealth()?.timestamp).toLocaleString()}
              </p>
              <p class={styles.refreshNote}>Auto-refreshes every 10 seconds</p>
            </div>
          </Show>
        </div>
      </Show>
    </div>
  );
}

export default DepositManagement;
