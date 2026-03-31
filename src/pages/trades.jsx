import { createSignal, Show, For, onMount, createEffect } from 'solid-js';
import { useUser } from '../contexts/usercontextprovider';
import { useSearchParams } from '@solidjs/router';
import { authedAPI } from '../util/api';
import CreateTradeModal from '../components/Trades/CreateTradeModal/createtrademodal';
import TradeDetailsModal from '../components/Trades/TradeDetailsModal/tradedetailsmodal';
import Loader from '../components/Loader/loader';
import styles from './trades.module.css';

function Trades() {
  const [user] = useUser();
  const [params, setParams] = useSearchParams();
  const [trades, setTrades] = createSignal([]);
  const [loading, setLoading] = createSignal(true);
  const [activeTab, setActiveTab] = createSignal('public');
  const [showCreateModal, setShowCreateModal] = createSignal(false);
  const [selectedTrade, setSelectedTrade] = createSignal(null);
  const [showDetailsModal, setShowDetailsModal] = createSignal(false);
  const [searchQuery, setSearchQuery] = createSignal('');
  const [currentPage, setCurrentPage] = createSignal(1);
  const [totalPages, setTotalPages] = createSignal(1);
  const [totalTrades, setTotalTrades] = createSignal(0);
  const [showFilters, setShowFilters] = createSignal(false);
  const [filters, setFilters] = createSignal({
    sortBy: 'createdAt',
    sortOrder: 'desc',
    minValue: '',
    maxValue: '',
    game: '',
    status: '',
  });

  onMount(() => {
    fetchTrades();
  });

  // Fetch trades when active tab, page, or search changes
  createEffect(() => {
    const tab = activeTab();
    const page = currentPage();
    const search = searchQuery();
    const currentFilters = filters();
    fetchTrades();
  });

  const fetchTrades = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.append('page', currentPage());
      params.append('limit', '20');

      if (searchQuery()) {
        params.append('search', searchQuery());
      }

      const currentFilters = filters();
      if (currentFilters.sortBy) {
        params.append('sortBy', currentFilters.sortBy);
      }
      if (currentFilters.sortOrder) {
        params.append('sortOrder', currentFilters.sortOrder);
      }
      if (currentFilters.minValue) {
        params.append('minValue', currentFilters.minValue);
      }
      if (currentFilters.maxValue) {
        params.append('maxValue', currentFilters.maxValue);
      }
      if (currentFilters.game) {
        params.append('game', currentFilters.game);
      }
      if (currentFilters.status) {
        params.append('status', currentFilters.status);
      }

      let endpoint = '/trading/trades/public';

      if (
        activeTab() === 'sent' ||
        activeTab() === 'received' ||
        activeTab() === 'history'
      ) {
        endpoint = `/trading/trades/user/my-trades?type=${activeTab()}&${params.toString()}`;
      } else if (activeTab() === 'watchlist') {
        endpoint = `/trading/trades/user/watchlist?${params.toString()}`;
      } else {
        endpoint = `/trading/trades/public?${params.toString()}`;
      }

      const data = await authedAPI(endpoint, 'GET', null);
      if (data && data.trades) {
        console.log('Trade data:', data.trades[0]); // Debug log
        setTrades(data.trades);
        if (data.pagination) {
          setTotalPages(data.pagination.pages);
          setTotalTrades(data.pagination.total);
        }
      }
    } catch (error) {
      console.error('Error fetching trades:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setCurrentPage(1);
    setSearchQuery('');
  };

  const applyFilters = () => {
    setCurrentPage(1);
    setShowFilters(false);
    // No need to call fetchTrades() - createEffect will handle it
  };

  const clearFilters = () => {
    setFilters({
      sortBy: 'createdAt',
      sortOrder: 'desc',
      minValue: '',
      maxValue: '',
      game: '',
      status: '',
    });
    setCurrentPage(1);
  };

  const handlePageChange = (page) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderPagination = () => {
    const pages = [];
    const current = currentPage();
    const total = totalPages();

    if (total <= 1) return null;

    // First page
    pages.push(
      <button
        class={current === 1 ? styles.pageActive : styles.pageButton}
        onClick={() => handlePageChange(1)}
      >
        1
      </button>
    );

    // Show ellipsis if needed
    if (current > 3) {
      pages.push(<span class={styles.ellipsis}>•••</span>);
    }

    // Middle pages
    for (
      let i = Math.max(2, current - 1);
      i <= Math.min(total - 1, current + 1);
      i++
    ) {
      pages.push(
        <button
          class={current === i ? styles.pageActive : styles.pageButton}
          onClick={() => handlePageChange(i)}
        >
          {i}
        </button>
      );
    }

    // Show ellipsis if needed
    if (current < total - 2) {
      pages.push(<span class={styles.ellipsis}>•••</span>);
    }

    // Last page
    if (total > 1) {
      pages.push(
        <button
          class={current === total ? styles.pageActive : styles.pageButton}
          onClick={() => handlePageChange(total)}
        >
          {total}
        </button>
      );
    }

    return pages;
  };

  const openTradeDetails = async (tradeId) => {
    try {
      // Find trade in current list first to avoid extra fetch
      const existingTrade = trades().find((t) => t.id === tradeId);
      if (existingTrade && existingTrade.items) {
        setSelectedTrade(existingTrade);
        setShowDetailsModal(true);
        return;
      }

      const trade = await authedAPI(`/trading/trades/${tradeId}`, 'GET', null);
      if (trade) {
        setSelectedTrade(trade);
        setShowDetailsModal(true);
      }
    } catch (error) {
      console.error('Error fetching trade details:', error);
    }
  };

  const formatValue = (value) => {
    if (!value) return '0';
    return parseInt(value).toLocaleString();
  };

  const getStatusColor = (status) => {
    const colors = {
      pending: '#FFA500',
      accepted: '#4CAF50',
      declined: '#F44336',
      cancelled: '#9E9E9E',
      expired: '#757575',
      completed: '#2196F3',
    };
    return colors[status] || '#9E9E9E';
  };

  return (
    <div class={styles.tradesContainer}>
      <div class={styles.topSection}>
        <div class={styles.headerLeft}>
          <h1>Trading Hub</h1>
          <p>
            Post your trade requests and trade your items safely with other
            players. We act as a middleman, 0% fees. Secure, Fast, and Easy!
          </p>
          <Show when={user()}>
            <button
              class={styles.createButton}
              onClick={() => setShowCreateModal(true)}
            >
              Create Trade
            </button>
          </Show>
        </div>
      </div>

      <div class={styles.warningCard}>
        <svg
          class={styles.warningIcon}
          width="20"
          height="20"
          viewBox="0 0 20 20"
          fill="currentColor"
        >
          <path
            fill-rule="evenodd"
            d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
            clip-rule="evenodd"
          />
        </svg>
        <p>Item values are not fixed and are subject to change.</p>
      </div>

      <div class={styles.controls}>
        <div class={styles.tabs}>
          <button
            class={activeTab() === 'public' ? styles.activeTab : ''}
            onClick={() => handleTabChange('public')}
          >
            Public Trades
          </button>
          <Show when={user()}>
            <button
              class={activeTab() === 'sent' ? styles.activeTab : ''}
              onClick={() => handleTabChange('sent')}
            >
              Sent Offers
            </button>
            <button
              class={activeTab() === 'received' ? styles.activeTab : ''}
              onClick={() => handleTabChange('received')}
            >
              Received Offers
            </button>
            <button
              class={activeTab() === 'watchlist' ? styles.activeTab : ''}
              onClick={() => handleTabChange('watchlist')}
            >
              Watchlist
            </button>
            <button
              class={activeTab() === 'history' ? styles.activeTab : ''}
              onClick={() => handleTabChange('history')}
            >
              History
            </button>
          </Show>
        </div>
      </div>

      <div class={styles.searchSection}>
        <div class={styles.searchBar}>
          <input
            type="text"
            placeholder="Search by item names or usernames..."
            value={searchQuery()}
            onInput={(e) => setSearchQuery(e.target.value)}
            class={styles.searchInput}
          />
          <button
            class={styles.filtersButton}
            onClick={() => setShowFilters(!showFilters())}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
              <path
                d="M1 3h14M3 8h10M6 13h4"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
              />
            </svg>
            Filters
          </button>
        </div>
      </div>

      <Show when={showFilters()}>
        <div class={styles.filterPanel}>
          <div class={styles.filterRow}>
            <div class={styles.filterGroup}>
              <label>Sort By</label>
              <select
                value={filters().sortBy}
                onChange={(e) =>
                  setFilters({ ...filters(), sortBy: e.target.value })
                }
                class={styles.filterSelect}
              >
                <option value="createdAt">Date Created</option>
                <option value="creatorTotalValue">Offer Value</option>
                <option value="targetTotalValue">Request Value</option>
              </select>
            </div>

            <div class={styles.filterGroup}>
              <label>Order</label>
              <select
                value={filters().sortOrder}
                onChange={(e) =>
                  setFilters({ ...filters(), sortOrder: e.target.value })
                }
                class={styles.filterSelect}
              >
                <option value="desc">Descending</option>
                <option value="asc">Ascending</option>
              </select>
            </div>

            <div class={styles.filterGroup}>
              <label>Min Value</label>
              <input
                type="number"
                placeholder="0"
                value={filters().minValue}
                onInput={(e) =>
                  setFilters({ ...filters(), minValue: e.target.value })
                }
                class={styles.filterInput}
              />
            </div>

            <div class={styles.filterGroup}>
              <label>Max Value</label>
              <input
                type="number"
                placeholder="No limit"
                value={filters().maxValue}
                onInput={(e) =>
                  setFilters({ ...filters(), maxValue: e.target.value })
                }
                class={styles.filterInput}
              />
            </div>

            <div class={styles.filterGroup}>
              <label>Game</label>
              <select
                value={filters().game}
                onChange={(e) =>
                  setFilters({ ...filters(), game: e.target.value })
                }
                class={styles.filterSelect}
              >
                <option value="">All Games</option>
                <option value="sab">Steal A Brainrot</option>
              </select>
            </div>

            <div class={styles.filterGroup}>
              <label>Status</label>
              <select
                value={filters().status}
                onChange={(e) =>
                  setFilters({ ...filters(), status: e.target.value })
                }
                class={styles.filterSelect}
              >
                <option value="">All Statuses</option>
                <option value="pending">Pending</option>
                <option value="accepted">Accepted</option>
                <option value="completed">Completed</option>
                <option value="declined">Declined</option>
                <option value="cancelled">Cancelled</option>
                <option value="expired">Expired</option>
              </select>
            </div>
          </div>

          <div class={styles.filterActions}>
            <button class={styles.clearButton} onClick={clearFilters}>
              Clear
            </button>
            <button class={styles.applyButton} onClick={applyFilters}>
              Apply Filters
            </button>
          </div>
        </div>
      </Show>

      <Show when={loading()}>
        <div class={styles.loading}>
          <Loader />
        </div>
      </Show>

      <Show when={!loading() && trades().length === 0}>
        <div class={styles.emptyState}>
          <p>No trades found</p>
          <Show when={activeTab() === 'public' && !searchQuery()}>
            <p class={styles.emptyHint}>
              Be the first to create a trade offer!
            </p>
          </Show>
        </div>
      </Show>

      <Show when={!loading() && trades().length > 0}>
        <div class={styles.tradesGrid}>
          <For each={trades()}>
            {(trade) => (
              <div class={styles.tradeCard}>
                <div class={styles.tradeHeader}>
                  <div class={styles.tradeUserInfo}>
                    <div
                      class={styles.profilePicture}
                      onClick={() => setParams({ user: trade.creatorUserId })}
                      style="cursor: pointer;"
                    >
                      <img
                        src={`${import.meta.env.VITE_SERVER_URL}/user/${trade.creatorUserId}/img`}
                        alt="Profile"
                      />
                    </div>
                    <div class={styles.userDetails}>
                      <div class={styles.tradeParties}>
                        <span class={styles.username}>
                          {trade.creatorUsername}
                        </span>
                        <Show when={trade.targetUserId}>
                          <span class={styles.tradeSeparator}>↔</span>
                          <div class={styles.secondParty}>
                            <div
                              class={styles.profilePictureSmall}
                              onClick={() =>
                                setParams({ user: trade.targetUserId })
                              }
                              style="cursor: pointer;"
                            >
                              <img
                                src={`${import.meta.env.VITE_SERVER_URL}/user/${trade.targetUserId}/img`}
                                alt="Profile"
                              />
                            </div>
                            <span class={styles.username}>
                              {trade.targetUsername || 'User'}
                            </span>
                          </div>
                        </Show>
                      </div>
                      <span class={styles.tradeTime}>
                        {(() => {
                          const now = new Date();
                          const created = new Date(trade.createdAt);
                          const diffMs = now - created;
                          const diffMins = Math.floor(diffMs / 60000);
                          const diffHours = Math.floor(diffMs / 3600000);
                          const diffDays = Math.floor(diffMs / 86400000);

                          if (diffMins < 1) return 'Just now';
                          if (diffMins < 60)
                            return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`;
                          if (diffHours < 24)
                            return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
                          if (diffDays < 7)
                            return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
                          return created.toLocaleDateString();
                        })()}
                      </span>
                    </div>
                  </div>
                  <div class={styles.headerRight}>
                    <div
                      class={styles.statusBadge}
                      style={{
                        'background-color': getStatusColor(trade.status),
                      }}
                    >
                      {trade.status.charAt(0).toUpperCase() +
                        trade.status.slice(1)}
                    </div>
                    <button
                      class={styles.detailsButton}
                      onClick={() => openTradeDetails(trade.id)}
                    >
                      Details
                    </button>
                  </div>
                </div>

                <div class={styles.tradeBody}>
                  <div class={styles.tradeSection}>
                    <h3 class={styles.sectionTitle}>Offer</h3>
                    <div class={styles.itemsPreview}>
                      <Show
                        when={
                          (trade.items || []).filter(
                            (item) => item.side === 'creator'
                          ).length > 0
                        }
                      >
                        <For
                          each={(() => {
                            const creatorItems = (trade.items || []).filter(
                              (item) => item.side === 'creator'
                            );
                            const grouped = {};
                            creatorItems.forEach((item) => {
                              const key = item.itemDictId;
                              if (!grouped[key]) {
                                grouped[key] = { ...item, quantity: 0 };
                              }
                              grouped[key].quantity++;
                            });
                            return Object.values(grouped).slice(0, 3);
                          })()}
                        >
                          {(item) => (
                            <div class={styles.itemWrapper}>
                              <div class={styles.itemBox}>
                                <img
                                  src={item.image_url || item.itemImage}
                                  alt={item.itemName}
                                />
                                <Show when={item.quantity > 1}>
                                  <div class={styles.quantityBadge}>
                                    x{item.quantity}
                                  </div>
                                </Show>
                              </div>
                              <div class={styles.itemName}>{item.itemName}</div>
                            </div>
                          )}
                        </For>
                      </Show>
                    </div>
                    <div class={styles.valueLabel}>
                      Value{' '}
                      <span class={styles.valueAmount}>
                        {formatValue(trade.creatorTotalValue)}
                      </span>
                    </div>
                  </div>

                  <div class={styles.tradeSection}>
                    <h3 class={styles.sectionTitle}>Request</h3>
                    <div class={styles.itemsPreview}>
                      <Show
                        when={
                          (trade.items || []).filter(
                            (item) => item.side === 'target'
                          ).length > 0
                        }
                      >
                        <For
                          each={(() => {
                            const targetItems = (trade.items || []).filter(
                              (item) => item.side === 'target'
                            );
                            const grouped = {};
                            targetItems.forEach((item) => {
                              const key = item.itemDictId;
                              if (!grouped[key]) {
                                grouped[key] = { ...item, quantity: 0 };
                              }
                              grouped[key].quantity++;
                            });
                            return Object.values(grouped).slice(0, 3);
                          })()}
                        >
                          {(item) => (
                            <div class={styles.itemWrapper}>
                              <div class={styles.itemBox}>
                                <img
                                  src={item.image_url || item.itemImage}
                                  alt={item.itemName}
                                />
                                <Show when={item.quantity > 1}>
                                  <div class={styles.quantityBadge}>
                                    x{item.quantity}
                                  </div>
                                </Show>
                              </div>
                              <div class={styles.itemName}>{item.itemName}</div>
                            </div>
                          )}
                        </For>
                      </Show>
                    </div>
                    <div class={styles.valueLabel}>
                      Value{' '}
                      <span class={styles.valueAmount}>
                        {formatValue(trade.targetTotalValue)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </For>
        </div>
      </Show>

      <Show when={!loading() && activeTab() === 'public' && totalPages() > 1}>
        <div class={styles.pagination}>
          <button
            class={styles.navButton}
            onClick={() => handlePageChange(1)}
            disabled={currentPage() === 1}
          >
            «
          </button>
          <button
            class={styles.navButton}
            onClick={() => handlePageChange(currentPage() - 1)}
            disabled={currentPage() === 1}
          >
            ‹
          </button>
          {renderPagination()}
          <button
            class={styles.navButton}
            onClick={() => handlePageChange(currentPage() + 1)}
            disabled={currentPage() === totalPages()}
          >
            ›
          </button>
          <button
            class={styles.navButton}
            onClick={() => handlePageChange(totalPages())}
            disabled={currentPage() === totalPages()}
          >
            »
          </button>
        </div>
      </Show>

      <Show when={showCreateModal()}>
        <CreateTradeModal
          onClose={() => setShowCreateModal(false)}
          onCreated={() => {
            setShowCreateModal(false);
            fetchTrades();
          }}
        />
      </Show>

      <Show when={showDetailsModal()}>
        <TradeDetailsModal
          trade={selectedTrade()}
          onClose={() => {
            setShowDetailsModal(false);
            setSelectedTrade(null);
          }}
          onUpdate={fetchTrades}
        />
      </Show>
    </div>
  );
}

export default Trades;
