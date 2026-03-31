import { createSignal, createResource, For, Show } from 'solid-js';
import { authedAPI, createNotification } from '../../util/api';
import Loader from '../Loader/loader';
import styles from './holderbots.module.css';

function HolderBots() {
  const [activeTab, setActiveTab] = createSignal('bots'); // 'bots' or 'servers'
  const [selectedBot, setSelectedBot] = createSignal(null);
  const [selectedServer, setSelectedServer] = createSignal(null);
  const [showCreateModal, setShowCreateModal] = createSignal(false);
  const [showEditModal, setShowEditModal] = createSignal(false);
  const [showInventoryModal, setShowInventoryModal] = createSignal(false);
  const [showManageInventoryModal, setShowManageInventoryModal] =
    createSignal(false);
  const [showLogsModal, setShowLogsModal] = createSignal(false);
  const [showServerCreateModal, setShowServerCreateModal] = createSignal(false);
  const [showServerEditModal, setShowServerEditModal] = createSignal(false);

  // Create form
  const [createForm, setCreateForm] = createSignal({
    robloxId: '',
  });

  // Edit form
  const [editForm, setEditForm] = createSignal({
    status: 'active',
  });

  // Server create form
  const [serverCreateForm, setServerCreateForm] = createSignal({
    privateServerUrl: '',
    name: '',
    maxConcurrent: 5,
  });

  // Server edit form
  const [serverEditForm, setServerEditForm] = createSignal({
    name: '',
    maxConcurrent: 5,
    isActive: true,
  });

  const [inventory, setInventory] = createSignal([]);
  const [logs, setLogs] = createSignal([]);
  const [logsPagination, setLogsPagination] = createSignal({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
    hasNext: false,
    hasPrev: false,
  });
  const [loadingInventory, setLoadingInventory] = createSignal(false);
  const [loadingLogs, setLoadingLogs] = createSignal(false);

  // Manage Inventory Modal
  const [availableItems, setAvailableItems] = createSignal([]);
  const [selectedItems, setSelectedItems] = createSignal([]); // Array of {item, quantity}
  const [searchQuery, setSearchQuery] = createSignal('');
  const [loadingItems, setLoadingItems] = createSignal(false);
  const [loadingManageAction, setLoadingManageAction] = createSignal(false);

  const [holderBots, { refetch }] = createResource(fetchHolderBots);
  const [servers, { refetch: refetchServers }] = createResource(fetchServers);

  async function fetchHolderBots() {
    try {
      const response = await authedAPI(
        '/trading/items/holder-bot/list',
        'GET',
        null
      );
      if (response && response.success) {
        return response.holderBots;
      }
      return [];
    } catch (error) {
      console.error('Failed to fetch holder bots:', error);
      createNotification('error', 'Failed to load holder bots');
      return [];
    }
  }

  async function fetchServers() {
    try {
      const response = await authedAPI(
        '/trading/items/holder-bot/shared-servers',
        'GET',
        null
      );
      if (response && response.success) {
        return response.servers;
      }
      return [];
    } catch (error) {
      console.error('Failed to fetch shared servers:', error);
      createNotification('error', 'Failed to load shared servers');
      return [];
    }
  }

  async function fetchInventory(holderBotId, showModal = true) {
    setLoadingInventory(true);
    try {
      const response = await authedAPI(
        `/trading/items/holder-bot/${holderBotId}/inventory`,
        'GET',
        null
      );
      if (response && response.success) {
        setInventory(response.inventory);
        if (showModal) {
          setShowInventoryModal(true);
        }
      }
    } catch (error) {
      console.error('Failed to fetch inventory:', error);
      createNotification('error', 'Failed to load inventory');
    }
    setLoadingInventory(false);
  }

  async function fetchLogs(holderBotId, page = 1) {
    setLoadingLogs(true);
    try {
      const response = await authedAPI(
        `/trading/items/holder-bot/${holderBotId}/logs?page=${page}&limit=20`,
        'GET',
        null
      );
      if (response && response.success) {
        setLogs(response.logs);
        setLogsPagination(
          response.pagination || {
            page: 1,
            limit: 20,
            total: 0,
            totalPages: 0,
            hasNext: false,
            hasPrev: false,
          }
        );
        if (!showLogsModal()) {
          setShowLogsModal(true);
        }
      }
    } catch (error) {
      console.error('Failed to fetch logs:', error);
      createNotification('error', 'Failed to load logs');
    }
    setLoadingLogs(false);
  }

  async function fetchAvailableItems() {
    setLoadingItems(true);
    try {
      const response = await authedAPI(
        '/trading/items/holder-bot/available-items',
        'GET',
        null
      );
      if (response && response.success) {
        setAvailableItems(response.items);
      }
    } catch (error) {
      console.error('Failed to fetch available items:', error);
      createNotification('error', 'Failed to load available items');
    }
    setLoadingItems(false);
  }

  async function openManageInventoryModal(bot) {
    setSelectedBot(bot);
    setSelectedItems([]);
    setSearchQuery('');
    setShowManageInventoryModal(true);
    await Promise.all([
      fetchAvailableItems(),
      fetchInventory(bot.robloxId, false),
    ]);
  }

  function updateQuantity(itemId, delta) {
    setSelectedItems((prev) => {
      const existing = prev.find((i) => i.item.id === itemId);
      const availableItem = availableItems().find((item) => item.id === itemId);

      if (!availableItem) return prev;

      if (existing) {
        const newQty = existing.quantity + delta;
        if (newQty <= 0) {
          return prev.filter((i) => i.item.id !== itemId);
        }
        if (newQty > 99) {
          return prev;
        }
        return prev.map((i) =>
          i.item.id === itemId ? { ...i, quantity: newQty } : i
        );
      } else if (delta > 0) {
        return [...prev, { item: availableItem, quantity: 1 }];
      }
      return prev;
    });
  }

  function getQuantity(itemId) {
    return selectedItems().find((i) => i.item.id === itemId)?.quantity || 0;
  }

  function calculateSelectedValue() {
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

  const filteredAvailableItems = () => {
    try {
      const itemsList = availableItems();

      if (!itemsList || !Array.isArray(itemsList) || itemsList.length === 0) {
        return [];
      }

      const rawQuery = searchQuery();
      const query = (rawQuery || '').toLowerCase();

      const validItems = itemsList.filter((item) => {
        return item && item.name && typeof item.name === 'string';
      });

      if (!query) {
        return validItems.sort((a, b) => {
          const aValue = typeof a.value === 'number' ? a.value : 0;
          const bValue = typeof b.value === 'number' ? b.value : 0;
          return bValue - aValue;
        });
      }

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
      console.error('Error in filteredAvailableItems:', error);
      return [];
    }
  };

  async function handleAddItems() {
    if (selectedItems().length === 0) {
      createNotification('error', 'No items selected');
      return;
    }

    const bot = selectedBot();
    if (!bot) return;

    const totalCount = getTotalItemCount();
    const isConfirmed = window.confirm(
      `Are you sure you want to add ${totalCount} items to ${bot.name}?`
    );

    if (!isConfirmed) return;

    setLoadingManageAction(true);
    try {
      const itemsToAdd = selectedItems().map((selected) => ({
        itemDictId: selected.item.id,
        quantity: selected.quantity,
      }));

      const response = await authedAPI(
        `/trading/items/holder-bot/${bot.robloxId}/inventory/add`,
        'POST',
        JSON.stringify({ items: itemsToAdd })
      );

      if (response && response.success) {
        createNotification(
          'success',
          `Successfully added ${totalCount} items to ${bot.name}`
        );
        setSelectedItems([]);
        await fetchInventory(bot.robloxId, false);
        refetch();
      } else {
        createNotification('error', response?.message || 'Failed to add items');
      }
    } catch (error) {
      console.error('Failed to add items:', error);
      createNotification('error', 'Failed to add items');
    }
    setLoadingManageAction(false);
  }

  async function handleUpdateItemQuantity(itemName, newQuantity) {
    const bot = selectedBot();
    if (!bot) return;

    if (newQuantity < 1) {
      // If quantity would be 0 or less, delete the item instead
      return handleDeleteItem(itemName);
    }

    setLoadingManageAction(true);
    try {
      const response = await authedAPI(
        `/trading/items/holder-bot/${bot.robloxId}/inventory/update/${encodeURIComponent(itemName)}`,
        'PATCH',
        JSON.stringify({ quantity: newQuantity })
      );

      if (response && response.success) {
        await fetchInventory(bot.robloxId, false);
        refetch();
      } else {
        createNotification(
          'error',
          response?.message || 'Failed to update quantity'
        );
      }
    } catch (error) {
      console.error('Failed to update quantity:', error);
      createNotification('error', 'Failed to update quantity');
    }
    setLoadingManageAction(false);
  }

  async function handleDeleteItem(itemName) {
    const bot = selectedBot();
    if (!bot) return;

    const item = inventory().find((i) => i.itemName === itemName);
    if (!item) return;

    const isConfirmed = window.confirm(
      `Are you sure you want to remove ${item.quantity}x ${item.game_name || itemName} from ${bot.name}?`
    );

    if (!isConfirmed) return;

    setLoadingManageAction(true);
    try {
      const response = await authedAPI(
        `/trading/items/holder-bot/${bot.robloxId}/inventory/remove/${encodeURIComponent(itemName)}`,
        'DELETE',
        null
      );

      if (response && response.success) {
        createNotification(
          'success',
          `Successfully removed ${item.quantity}x ${item.game_name || itemName}`
        );
        await fetchInventory(bot.robloxId, false);
        refetch();
      } else {
        createNotification(
          'error',
          response?.message || 'Failed to remove item'
        );
      }
    } catch (error) {
      console.error('Failed to remove item:', error);
      createNotification('error', 'Failed to remove item');
    }
    setLoadingManageAction(false);
  }

  const handleCreate = async (e) => {
    e.preventDefault();
    const form = createForm();

    if (!form.robloxId) {
      createNotification('error', 'Roblox ID is required');
      return;
    }

    try {
      const response = await authedAPI(
        '/trading/items/holder-bot/create',
        'POST',
        JSON.stringify(form)
      );

      if (response && response.success) {
        createNotification(
          'success',
          `Holder bot ${response.name} created successfully`
        );
        setShowCreateModal(false);
        setCreateForm({
          robloxId: '',
        });
        refetch();
      } else {
        createNotification(
          'error',
          response?.message || 'Failed to create holder bot'
        );
      }
    } catch (error) {
      console.error('Failed to create holder bot:', error);
      createNotification('error', 'Failed to create holder bot');
    }
  };

  const handleEdit = async (e) => {
    e.preventDefault();
    const bot = selectedBot();
    if (!bot) return;

    try {
      const response = await authedAPI(
        `/trading/items/holder-bot/${bot.robloxId}/update`,
        'PATCH',
        JSON.stringify(editForm())
      );

      if (response && response.success) {
        createNotification('success', 'Holder bot updated successfully');
        setShowEditModal(false);
        setSelectedBot(null);
        refetch();
      } else {
        createNotification(
          'error',
          response?.message || 'Failed to update holder bot'
        );
      }
    } catch (error) {
      console.error('Failed to update holder bot:', error);
      createNotification('error', 'Failed to update holder bot');
    }
  };

  const handleDelete = async (holderBotId, botName) => {
    if (
      !confirm(
        `Are you sure you want to delete holder bot "${botName}"? This will also delete all inventory records.`
      )
    ) {
      return;
    }

    try {
      const response = await authedAPI(
        `/trading/items/holder-bot/${holderBotId}/delete`,
        'DELETE',
        null
      );

      if (response && response.success) {
        createNotification('success', 'Holder bot deleted successfully');
        refetch();
      } else {
        createNotification(
          'error',
          response?.message || 'Failed to delete holder bot'
        );
      }
    } catch (error) {
      console.error('Failed to delete holder bot:', error);
      createNotification('error', 'Failed to delete holder bot');
    }
  };

  const handleServerCreate = async (e) => {
    e.preventDefault();
    const form = serverCreateForm();

    if (!form.privateServerUrl) {
      createNotification('error', 'Private Server URL is required');
      return;
    }

    try {
      const response = await authedAPI(
        '/trading/items/holder-bot/shared-servers',
        'POST',
        JSON.stringify(form)
      );

      if (response && response.success) {
        createNotification('success', 'Shared server added successfully');
        setShowServerCreateModal(false);
        setServerCreateForm({
          privateServerUrl: '',
          name: '',
          maxConcurrent: 5,
        });
        refetchServers();
      } else {
        createNotification(
          'error',
          response?.message || 'Failed to add shared server'
        );
      }
    } catch (error) {
      console.error('Failed to create shared server:', error);
      createNotification('error', 'Failed to add shared server');
    }
  };

  const handleServerEdit = async (e) => {
    e.preventDefault();
    const server = selectedServer();
    if (!server) return;

    try {
      const response = await authedAPI(
        `/trading/items/holder-bot/shared-servers/${server.id}`,
        'PATCH',
        JSON.stringify(serverEditForm())
      );

      if (response && response.success) {
        createNotification('success', 'Shared server updated successfully');
        setShowServerEditModal(false);
        setSelectedServer(null);
        refetchServers();
      } else {
        createNotification(
          'error',
          response?.message || 'Failed to update shared server'
        );
      }
    } catch (error) {
      console.error('Failed to update shared server:', error);
      createNotification('error', 'Failed to update shared server');
    }
  };

  const handleServerDelete = async (serverId, serverName) => {
    if (
      !confirm(
        `Are you sure you want to delete shared server "${serverName}"? This cannot be undone.`
      )
    ) {
      return;
    }

    try {
      const url = `${import.meta.env.VITE_SERVER_URL}/trading/items/holder-bot/shared-servers/${serverId}`;

      const response = await fetch(url, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          Authorization:
            document.cookie
              .split('; ')
              .find((row) => row.startsWith('jwt='))
              ?.split('=')[1] || '',
        },
        credentials: 'include',
      });

      const data = await response.json();

      if (data && data.success) {
        createNotification('success', 'Shared server deleted successfully');
        refetchServers();
      } else {
        createNotification(
          'error',
          data?.message || 'Failed to delete shared server'
        );
      }
    } catch (error) {
      console.error('Failed to delete shared server:', error);
      createNotification('error', 'Failed to delete shared server');
    }
  };

  const openEditModal = (bot) => {
    setSelectedBot(bot);
    setEditForm({
      status: bot.status,
    });
    setShowEditModal(true);
  };

  const openServerEditModal = (server) => {
    setSelectedServer(server);
    setServerEditForm({
      name: server.name || '',
      maxConcurrent: server.maxConcurrent,
      isActive: server.isActive,
    });
    setShowServerEditModal(true);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'active':
        return '#08b22a';
      case 'inactive':
        return '#f24246';
      case 'maintenance':
        return '#ffaa00';
      default:
        return '#888';
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Never';
    return new Date(dateString).toLocaleString();
  };

  const calculateTotalValue = () => {
    return inventory().reduce(
      (sum, item) => sum + (item.value || 0) * item.quantity,
      0
    );
  };

  return (
    <div class={styles.container}>
      <div class={styles.header}>
        <div class={styles.titleSection}>
          <h1>SAB Holder Bots</h1>
          <p class={styles.subtitle}>
            Manage holder bot accounts and shared private servers
          </p>
        </div>
        <button
          class={styles.addButton}
          onClick={() =>
            activeTab() === 'bots'
              ? setShowCreateModal(true)
              : setShowServerCreateModal(true)
          }
        >
          {activeTab() === 'bots' ? 'Add Bot' : 'Add Shared Server'}
        </button>
      </div>

      {/* Tabs */}
      <div class={styles.tabs}>
        <button
          class={`${styles.tab} ${activeTab() === 'bots' ? styles.tabActive : ''}`}
          onClick={() => setActiveTab('bots')}
        >
          Holder Bots ({holderBots()?.length || 0})
        </button>
        <button
          class={`${styles.tab} ${activeTab() === 'servers' ? styles.tabActive : ''}`}
          onClick={() => setActiveTab('servers')}
        >
          Shared Servers ({servers()?.length || 0})
        </button>
      </div>

      {/* Holder Bots Tab */}
      <Show when={activeTab() === 'bots'}>
        <Show when={holderBots.loading}>
          <Loader />
        </Show>

        <Show when={!holderBots.loading}>
          <Show
            when={holderBots() && holderBots().length > 0}
            fallback={
              <div class={styles.emptyState}>
                <p>No holder bots found</p>
                <button
                  class={styles.btnPrimary}
                  onClick={() => setShowCreateModal(true)}
                >
                  Create First Holder Bot
                </button>
              </div>
            }
          >
            <div class={styles.tableHeader}>
              <p>Bot Name</p>
              <p>Roblox ID</p>
              <p>Status</p>
              <p>Capacity</p>
              <p>Actions</p>
            </div>

            <div class={styles.botsGrid}>
              <For
                each={holderBots()?.sort((a, b) => {
                  const aCapacityPct =
                    (a.currentCapacity || 0) / (a.maxCapacity || 10);
                  const bCapacityPct =
                    (b.currentCapacity || 0) / (b.maxCapacity || 10);
                  return bCapacityPct - aCapacityPct; // Highest capacity first
                })}
              >
                {(bot) => (
                  <div class={styles.botCard}>
                    <div class={styles.botInfo}>
                      <img
                        src={
                          bot.image_url ||
                          `https://www.roblox.com/headshot-thumbnail/image?userId=${bot.robloxId}&width=150&height=150&format=png`
                        }
                        alt={bot.name}
                        class={styles.botAvatar}
                      />
                      <span class={styles.botName}>{bot.name}</span>
                    </div>

                    <div class={styles.botId}>{bot.robloxId}</div>

                    <div class={styles.botStats}>
                      <span
                        class={`${styles.statusBadge} ${
                          bot.status === 'active'
                            ? styles.statusOnline
                            : styles.statusOffline
                        }`}
                      >
                        {bot.status}
                      </span>
                    </div>

                    <div class={styles.capacityInfo}>
                      <div class={styles.capacityText}>
                        {bot.currentCapacity || 0} / {bot.maxCapacity || 10}
                      </div>
                      <div class={styles.capacityBar}>
                        <div
                          class={styles.capacityFill}
                          style={{
                            width: `${Math.min(
                              ((bot.currentCapacity || 0) /
                                (bot.maxCapacity || 10)) *
                                100,
                              100
                            )}%`,
                            'background-color':
                              (bot.currentCapacity || 0) /
                                (bot.maxCapacity || 10) >
                              0.8
                                ? '#ff6b6b'
                                : (bot.currentCapacity || 0) /
                                      (bot.maxCapacity || 10) >
                                    0.5
                                  ? '#ffa500'
                                  : '#51cf66',
                          }}
                        />
                      </div>
                    </div>

                    <div class={styles.botActions}>
                      <button
                        class={styles.btnAction}
                        onClick={() => {
                          setSelectedBot(bot);
                          fetchInventory(bot.robloxId);
                        }}
                        disabled={loadingInventory()}
                      >
                        Inventory
                      </button>
                      <button
                        class={styles.btnAction}
                        onClick={() => openManageInventoryModal(bot)}
                        disabled={loadingItems() || loadingManageAction()}
                      >
                        Manage Inventory
                      </button>
                      <button
                        class={styles.btnAction}
                        onClick={() => {
                          setSelectedBot(bot);
                          fetchLogs(bot.robloxId);
                        }}
                        disabled={loadingLogs()}
                      >
                        View Logs
                      </button>
                      <button
                        class={styles.btnAction}
                        onClick={() => openEditModal(bot)}
                      >
                        Edit Bot
                      </button>
                      <button
                        class={styles.btnDanger}
                        onClick={() => handleDelete(bot.robloxId, bot.name)}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                )}
              </For>
            </div>
          </Show>
        </Show>
      </Show>

      {/* Shared Servers Tab */}
      <Show when={activeTab() === 'servers'}>
        <Show when={servers.loading}>
          <Loader />
        </Show>

        <Show when={!servers.loading}>
          <Show
            when={servers() && servers().length > 0}
            fallback={
              <div class={styles.emptyState}>
                <p>No shared servers configured yet</p>
                <button
                  class={styles.addButton}
                  onClick={() => setShowServerCreateModal(true)}
                >
                  Add Your First Server
                </button>
              </div>
            }
          >
            <div class={styles.serverGrid}>
              <For each={servers()}>
                {(server) => (
                  <div class={styles.serverCard}>
                    <div class={styles.serverHeader}>
                      <h3>{server.name || 'Unnamed Server'}</h3>
                      <span
                        class={`${styles.statusBadge} ${
                          server.isActive
                            ? styles.statusOnline
                            : styles.statusOffline
                        }`}
                      >
                        {server.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </div>

                    <div class={styles.serverDetails}>
                      <div class={styles.serverStat}>
                        <span class={styles.statLabel}>Server ID:</span>
                        <span class={styles.statValue}>#{server.id}</span>
                      </div>

                      <div class={styles.serverStat}>
                        <span class={styles.statLabel}>Current Usage:</span>
                        <span
                          class={styles.statValue}
                          style={{
                            color:
                              (server.currentlyUsing / server.maxConcurrent) *
                                100 >=
                              90
                                ? '#f24246'
                                : (server.currentlyUsing /
                                      server.maxConcurrent) *
                                      100 >=
                                    70
                                  ? '#ffaa00'
                                  : '#08b22a',
                          }}
                        >
                          {server.currentlyUsing} / {server.maxConcurrent} (
                          {Math.round(
                            (server.currentlyUsing / server.maxConcurrent) * 100
                          )}
                          %)
                        </span>
                      </div>

                      <div class={styles.usageBar}>
                        <div
                          class={styles.usageBarFill}
                          style={{
                            width: `${Math.round((server.currentlyUsing / server.maxConcurrent) * 100)}%`,
                            'background-color':
                              (server.currentlyUsing / server.maxConcurrent) *
                                100 >=
                              90
                                ? '#f24246'
                                : (server.currentlyUsing /
                                      server.maxConcurrent) *
                                      100 >=
                                    70
                                  ? '#ffaa00'
                                  : '#08b22a',
                          }}
                        />
                      </div>

                      <div class={styles.serverStat}>
                        <span class={styles.statLabel}>Total Audits:</span>
                        <span class={styles.statValue}>
                          {server.totalAuditsCompleted.toLocaleString()}
                        </span>
                      </div>

                      <div class={styles.serverStat}>
                        <span class={styles.statLabel}>Last Used:</span>
                        <span class={styles.statValue}>
                          {formatDate(server.lastUsedAt)}
                        </span>
                      </div>

                      <div class={styles.serverStat}>
                        <span class={styles.statLabel}>
                          Private Server URL:
                        </span>
                        <span
                          class={styles.statValue}
                          style={{
                            'word-break': 'break-all',
                            'font-size': '0.85rem',
                          }}
                        >
                          {server.privateServerUrl}
                        </span>
                      </div>
                    </div>

                    <div class={styles.serverActions}>
                      <button
                        class={styles.btnAction}
                        onClick={() => openServerEditModal(server)}
                      >
                        Edit
                      </button>
                      <button
                        class={styles.btnDanger}
                        onClick={() =>
                          handleServerDelete(
                            server.id,
                            server.name || `Server #${server.id}`
                          )
                        }
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                )}
              </For>
            </div>
          </Show>
        </Show>
      </Show>

      {/* Create Modal */}
      <Show when={showCreateModal()}>
        <div class={styles.modal} onClick={() => setShowCreateModal(false)}>
          <div class={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <h2>Create Holder Bot</h2>
            <form onSubmit={handleCreate} class={styles.form}>
              <div class={styles.formGroup}>
                <label>Roblox User ID *</label>
                <input
                  type="number"
                  placeholder="Enter Roblox User ID"
                  value={createForm().robloxId}
                  onInput={(e) =>
                    setCreateForm({ ...createForm(), robloxId: e.target.value })
                  }
                  required
                />
                <small class={styles.hint}>
                  Username will be fetched automatically from Roblox
                </small>
              </div>

              <div class={styles.modalActions}>
                <button
                  type="button"
                  class={styles.cancelButton}
                  onClick={() => setShowCreateModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" class={styles.submitButton}>
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      </Show>

      {/* Edit Modal */}
      <Show when={showEditModal() && selectedBot()}>
        <div class={styles.modal} onClick={() => setShowEditModal(false)}>
          <div class={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <h2>Edit Holder Bot: {selectedBot().name}</h2>
            <form onSubmit={handleEdit} class={styles.form}>
              <div class={styles.formGroup}>
                <label>Status</label>
                <select
                  value={editForm().status}
                  onInput={(e) =>
                    setEditForm({ ...editForm(), status: e.target.value })
                  }
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                  <option value="maintenance">Maintenance</option>
                </select>
              </div>

              <div class={styles.modalActions}>
                <button
                  type="button"
                  class={styles.cancelButton}
                  onClick={() => setShowEditModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" class={styles.submitButton}>
                  Update
                </button>
              </div>
            </form>
          </div>
        </div>
      </Show>

      {/* Inventory Modal */}
      <Show when={showInventoryModal() && selectedBot()}>
        <div
          class={styles.modalBackdrop}
          onClick={() => setShowInventoryModal(false)}
        >
          <div
            class={styles.inventoryModal}
            onClick={(e) => e.stopPropagation()}
          >
            <div class={styles.modalHeader}>
              <h2>Bot Inventory - {selectedBot().name}</h2>
              <button
                class={styles.closeBtn}
                onClick={() => setShowInventoryModal(false)}
              >
                ×
              </button>
            </div>
            <div class={styles.modalBody}>
              <Show when={loadingInventory()}>
                <Loader />
              </Show>
              <Show when={!loadingInventory()}>
                <div class={styles.inventoryStats}>
                  <div class={styles.inventoryStat}>
                    <span class={styles.statLabel}>Status:</span>
                    <span
                      class={`${styles.statusBadge} ${
                        selectedBot()?.status === 'active'
                          ? styles.statusOnline
                          : styles.statusOffline
                      }`}
                    >
                      {selectedBot()?.status || 'offline'}
                    </span>
                  </div>
                  <div class={styles.inventoryStat}>
                    <span class={styles.statLabel}>Total Items:</span>
                    <span class={styles.statValue}>
                      {inventory().reduce(
                        (sum, item) => sum + item.quantity,
                        0
                      )}
                    </span>
                  </div>
                  <div class={styles.inventoryStat}>
                    <span class={styles.statLabel}>Total Value:</span>
                    <span class={styles.statValue}>
                      {calculateTotalValue().toLocaleString()}
                    </span>
                  </div>
                </div>

                <Show
                  when={inventory() && inventory().length > 0}
                  fallback={
                    <div class={styles.emptyInventory}>
                      <p>Bot inventory is empty</p>
                    </div>
                  }
                >
                  <div class={styles.inventoryGrid}>
                    <For each={inventory()}>
                      {(item) => (
                        <div class={styles.inventoryCard}>
                          <Show
                            when={item.image_url}
                            fallback={
                              <div class={styles.itemImagePlaceholder}>
                                <span>No Image</span>
                              </div>
                            }
                          >
                            <img
                              src={item.image_url}
                              alt={item.game_name || item.itemName}
                              class={styles.itemImage}
                              loading="lazy"
                            />
                          </Show>
                          <div class={styles.itemDetails}>
                            <div class={styles.itemNameRow}>
                              <h4 class={styles.itemName}>
                                {item.game_name || item.itemName || 'Unknown'}
                              </h4>
                              <Show when={item.quantity && item.quantity > 1}>
                                <span class={styles.quantityBadge}>
                                  ×{item.quantity}
                                </span>
                              </Show>
                            </div>
                            <div class={styles.itemMeta}>
                              <span class={styles.itemValue}>
                                {(item.value || 0).toLocaleString()}
                              </span>
                              <span class={styles.itemLocation}>
                                {item.sourceDepositBotName || 'Unknown'}
                              </span>
                            </div>
                          </div>
                        </div>
                      )}
                    </For>
                  </div>
                </Show>
              </Show>
            </div>
          </div>
        </div>
      </Show>

      {/* Logs Modal */}
      <Show when={showLogsModal() && selectedBot()}>
        <div class={styles.modal} onClick={() => setShowLogsModal(false)}>
          <div
            class={styles.modalContentLarge}
            onClick={(e) => e.stopPropagation()}
          >
            <h2>Activity Logs: {selectedBot().name}</h2>

            <Show when={loadingLogs()}>
              <Loader />
            </Show>

            <Show when={!loadingLogs()}>
              <Show
                when={logs().length > 0}
                fallback={
                  <p class={styles.emptyText}>No activity logs found</p>
                }
              >
                <div class={styles.logsTable}>
                  <table class={styles.table}>
                    <thead>
                      <tr>
                        <th>Action</th>
                        <th>Items</th>
                        <th>Details</th>
                        <th>Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      <For each={logs()}>
                        {(log) => (
                          <tr>
                            <td>
                              <span class={styles.actionBadge}>
                                {log.action.replace(/_/g, ' ').toUpperCase()}
                              </span>
                            </td>
                            <td class={styles.itemsAffectedColumn}>
                              {log.itemsAffected || '-'}
                            </td>
                            <td class={styles.logDetails} title={log.details}>
                              {log.details}
                            </td>
                            <td class={styles.dateColumn}>
                              {formatDate(log.createdAt)}
                            </td>
                          </tr>
                        )}
                      </For>
                    </tbody>
                  </table>
                </div>

                {/* Pagination Controls */}
                <div class={styles.paginationContainer}>
                  <div class={styles.paginationInfo}>
                    Showing {logs().length} of {logsPagination().total} logs
                  </div>
                  <div class={styles.paginationControls}>
                    <button
                      class={styles.paginationButton}
                      onClick={() => fetchLogs(selectedBot().robloxId, 1)}
                      disabled={logsPagination().page === 1 || loadingLogs()}
                    >
                      First
                    </button>
                    <button
                      class={styles.paginationButton}
                      onClick={() =>
                        fetchLogs(
                          selectedBot().robloxId,
                          logsPagination().page - 1
                        )
                      }
                      disabled={!logsPagination().hasPrev || loadingLogs()}
                    >
                      Previous
                    </button>
                    <span class={styles.paginationInfo}>
                      Page {logsPagination().page} of{' '}
                      {logsPagination().totalPages}
                    </span>
                    <button
                      class={styles.paginationButton}
                      onClick={() =>
                        fetchLogs(
                          selectedBot().robloxId,
                          logsPagination().page + 1
                        )
                      }
                      disabled={!logsPagination().hasNext || loadingLogs()}
                    >
                      Next
                    </button>
                    <button
                      class={styles.paginationButton}
                      onClick={() =>
                        fetchLogs(
                          selectedBot().robloxId,
                          logsPagination().totalPages
                        )
                      }
                      disabled={
                        logsPagination().page === logsPagination().totalPages ||
                        loadingLogs()
                      }
                    >
                      Last
                    </button>
                  </div>
                </div>
              </Show>
            </Show>

            <div class={styles.modalActions}>
              <button
                class={styles.cancelButton}
                onClick={() => {
                  setShowLogsModal(false);
                  setLogsPagination({
                    page: 1,
                    limit: 20,
                    total: 0,
                    totalPages: 0,
                    hasNext: false,
                    hasPrev: false,
                  });
                }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </Show>

      {/* Server Create Modal */}
      <Show when={showServerCreateModal()}>
        <div
          class={styles.modal}
          onClick={() => setShowServerCreateModal(false)}
        >
          <div class={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <h2>Add Shared Server</h2>
            <form onSubmit={handleServerCreate} class={styles.form}>
              <div class={styles.formGroup}>
                <label>Private Server URL *</label>
                <input
                  type="text"
                  placeholder="Roblox private server URL or share link"
                  value={serverCreateForm().privateServerUrl}
                  onInput={(e) =>
                    setServerCreateForm({
                      ...serverCreateForm(),
                      privateServerUrl: e.target.value,
                    })
                  }
                  required
                />
                <small class={styles.hint}>
                  Share links will be auto-converted to the correct format
                </small>
              </div>

              <div class={styles.formGroup}>
                <label>Server Name (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g., Server 1"
                  value={serverCreateForm().name}
                  onInput={(e) =>
                    setServerCreateForm({
                      ...serverCreateForm(),
                      name: e.target.value,
                    })
                  }
                />
              </div>

              <div class={styles.formGroup}>
                <label>Max Concurrent Audits</label>
                <input
                  type="number"
                  min="1"
                  max="5"
                  value={serverCreateForm().maxConcurrent}
                  onInput={(e) =>
                    setServerCreateForm({
                      ...serverCreateForm(),
                      maxConcurrent: parseInt(e.target.value),
                    })
                  }
                  required
                />
                <small class={styles.hint}>
                  Number of holders can use this server to update their
                  inventory at the same time
                </small>
              </div>

              <div class={styles.modalActions}>
                <button
                  type="button"
                  class={styles.cancelButton}
                  onClick={() => setShowServerCreateModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" class={styles.submitButton}>
                  Add Server
                </button>
              </div>
            </form>
          </div>
        </div>
      </Show>

      {/* Server Edit Modal */}
      <Show when={showServerEditModal() && selectedServer()}>
        <div class={styles.modal} onClick={() => setShowServerEditModal(false)}>
          <div class={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <h2>
              Edit Server:{' '}
              {selectedServer().name || `Server #${selectedServer().id}`}
            </h2>
            <form onSubmit={handleServerEdit} class={styles.form}>
              <div class={styles.formGroup}>
                <label>Server Name</label>
                <input
                  type="text"
                  placeholder="Server name"
                  value={serverEditForm().name}
                  onInput={(e) =>
                    setServerEditForm({
                      ...serverEditForm(),
                      name: e.target.value,
                    })
                  }
                />
              </div>

              <div class={styles.formGroup}>
                <label>Max Concurrent Audits</label>
                <input
                  type="number"
                  min="1"
                  max="5"
                  value={serverEditForm().maxConcurrent}
                  onInput={(e) =>
                    setServerEditForm({
                      ...serverEditForm(),
                      maxConcurrent: parseInt(e.target.value),
                    })
                  }
                  required
                />
              </div>

              <div class={styles.formGroup}>
                <label>Status</label>
                <select
                  value={serverEditForm().isActive ? 'active' : 'inactive'}
                  onInput={(e) =>
                    setServerEditForm({
                      ...serverEditForm(),
                      isActive: e.target.value === 'active',
                    })
                  }
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
                <small class={styles.hint}>
                  Inactive servers won't be used for new audits
                </small>
              </div>

              <div class={styles.modalActions}>
                <button
                  type="button"
                  class={styles.cancelButton}
                  onClick={() => setShowServerEditModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" class={styles.submitButton}>
                  Update
                </button>
              </div>
            </form>
          </div>
        </div>
      </Show>

      {/* Manage Inventory Modal */}
      <Show when={showManageInventoryModal() && selectedBot()}>
        <div
          class={styles.modal}
          onClick={() => setShowManageInventoryModal(false)}
        >
          <div
            class={styles.modalContentLarge}
            onClick={(e) => e.stopPropagation()}
            style={{ 'max-width': '1200px' }}
          >
            <div class={styles.modalHeader}>
              <h2>Manage Inventory - {selectedBot().name}</h2>
              <button
                class={styles.closeBtn}
                onClick={() => setShowManageInventoryModal(false)}
              >
                ×
              </button>
            </div>

            <div class={styles.modalBody}>
              <div
                style={{
                  display: 'grid',
                  'grid-template-columns': '1fr 1fr',
                  gap: '20px',
                }}
              >
                {/* Left side - Add Items */}
                <div>
                  <h3 style={{ 'margin-bottom': '15px', color: '#fff' }}>
                    Add Items
                  </h3>

                  <input
                    type="text"
                    placeholder="Search items..."
                    value={searchQuery()}
                    onInput={(e) => setSearchQuery(e.target.value)}
                    class={styles.searchInput}
                    style={{
                      width: '100%',
                      padding: '8px 12px',
                      'margin-bottom': '15px',
                      border: '1px solid #444',
                      background: '#1a1a1a',
                      color: '#fff',
                      'border-radius': '4px',
                    }}
                  />

                  <Show when={selectedItems().length > 0}>
                    <div
                      style={{
                        padding: '12px',
                        background: '#1a1a1a',
                        'border-radius': '6px',
                        'margin-bottom': '12px',
                        border: '1px solid #333',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          'justify-content': 'space-between',
                          'margin-bottom': '8px',
                        }}
                      >
                        <span style={{ color: '#888' }}>Selected Items:</span>
                        <span style={{ color: '#fff', 'font-weight': 'bold' }}>
                          {getTotalItemCount()}
                        </span>
                      </div>
                      <div
                        style={{
                          display: 'flex',
                          'justify-content': 'space-between',
                        }}
                      >
                        <span style={{ color: '#888' }}>Total Value:</span>
                        <span
                          style={{ color: '#51cf66', 'font-weight': 'bold' }}
                        >
                          {calculateSelectedValue().toLocaleString()}
                        </span>
                      </div>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button
                          class={styles.btnPrimary}
                          onClick={handleAddItems}
                          disabled={loadingManageAction()}
                          style={{
                            flex: 1,
                            'margin-top': '12px',
                            padding: '8px',
                          }}
                        >
                          {loadingManageAction()
                            ? 'Adding...'
                            : 'Add Selected Items'}
                        </button>
                        <button
                          onClick={() => setSelectedItems([])}
                          disabled={loadingManageAction()}
                          style={{
                            'margin-top': '12px',
                            padding: '8px',
                            background: '#f24246',
                            border: 'none',
                            color: '#fff',
                            'border-radius': '4px',
                            cursor: 'pointer',
                            'font-size': '13px',
                          }}
                        >
                          Clear
                        </button>
                      </div>
                    </div>
                  </Show>

                  <Show when={loadingItems()}>
                    <Loader />
                  </Show>

                  <Show when={!loadingItems()}>
                    <div
                      style={{
                        'max-height': '500px',
                        'overflow-y': 'auto',
                        display: 'grid',
                        'grid-template-columns':
                          'repeat(auto-fill, minmax(140px, 1fr))',
                        gap: '8px',
                      }}
                    >
                      <For each={filteredAvailableItems()}>
                        {(item) => (
                          <div
                            style={{
                              background: '#1a1a1a',
                              border: '1px solid #333',
                              'border-radius': '6px',
                              padding: '8px',
                              cursor: 'pointer',
                              transition: 'all 0.2s',
                            }}
                            onClick={() => updateQuantity(item.id, 1)}
                          >
                            <Show
                              when={item.image_url}
                              fallback={
                                <div
                                  style={{
                                    width: '100%',
                                    height: '100px',
                                    background: '#0a0a0a',
                                    display: 'flex',
                                    'align-items': 'center',
                                    'justify-content': 'center',
                                    'border-radius': '4px',
                                    'margin-bottom': '6px',
                                  }}
                                >
                                  <span
                                    style={{
                                      color: '#555',
                                      'font-size': '10px',
                                    }}
                                  >
                                    No Image
                                  </span>
                                </div>
                              }
                            >
                              <img
                                src={item.image_url}
                                alt={item.name}
                                style={{
                                  width: '100%',
                                  height: '100px',
                                  'object-fit': 'contain',
                                  'border-radius': '4px',
                                  'margin-bottom': '6px',
                                  background: '#0a0a0a',
                                }}
                                loading="lazy"
                              />
                            </Show>
                            <div
                              style={{
                                'font-size': '11px',
                                color: '#fff',
                                'margin-bottom': '4px',
                                'word-break': 'break-word',
                                'line-height': '1.2',
                              }}
                            >
                              {item.name}
                            </div>
                            <div
                              style={{
                                'font-size': '10px',
                                color: '#51cf66',
                                'margin-bottom': '6px',
                              }}
                            >
                              {item.value?.toLocaleString() || 0}
                            </div>
                            <Show when={getQuantity(item.id) > 0}>
                              <div
                                style={{
                                  display: 'flex',
                                  'align-items': 'center',
                                  gap: '4px',
                                  'justify-content': 'center',
                                }}
                                onClick={(e) => e.stopPropagation()}
                              >
                                <button
                                  style={{
                                    background: '#f24246',
                                    border: 'none',
                                    color: '#fff',
                                    width: '24px',
                                    height: '24px',
                                    'border-radius': '4px',
                                    cursor: 'pointer',
                                    'font-size': '14px',
                                  }}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    updateQuantity(item.id, -1);
                                  }}
                                >
                                  -
                                </button>
                                <span
                                  style={{
                                    'font-size': '12px',
                                    color: '#fff',
                                    'min-width': '20px',
                                    'text-align': 'center',
                                  }}
                                >
                                  {getQuantity(item.id)}
                                </span>
                                <button
                                  style={{
                                    background: '#51cf66',
                                    border: 'none',
                                    color: '#fff',
                                    width: '24px',
                                    height: '24px',
                                    'border-radius': '4px',
                                    cursor: 'pointer',
                                    'font-size': '14px',
                                  }}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    updateQuantity(item.id, 1);
                                  }}
                                >
                                  +
                                </button>
                              </div>
                            </Show>
                          </div>
                        )}
                      </For>
                    </div>
                  </Show>
                </div>

                {/* Right side - Current Inventory */}
                <div>
                  <h3 style={{ 'margin-bottom': '15px', color: '#fff' }}>
                    Current Inventory
                  </h3>

                  <div
                    style={{
                      padding: '12px',
                      background: '#1a1a1a',
                      'border-radius': '6px',
                      'margin-bottom': '12px',
                      border: '1px solid #333',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        'justify-content': 'space-between',
                        'margin-bottom': '8px',
                      }}
                    >
                      <span style={{ color: '#888' }}>Total Items:</span>
                      <span style={{ color: '#fff', 'font-weight': 'bold' }}>
                        {inventory().reduce(
                          (sum, item) => sum + item.quantity,
                          0
                        )}
                      </span>
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        'justify-content': 'space-between',
                      }}
                    >
                      <span style={{ color: '#888' }}>Total Value:</span>
                      <span style={{ color: '#51cf66', 'font-weight': 'bold' }}>
                        {calculateTotalValue().toLocaleString()}
                      </span>
                    </div>
                  </div>

                  <Show when={loadingInventory()}>
                    <Loader />
                  </Show>

                  <Show when={!loadingInventory()}>
                    <Show
                      when={inventory() && inventory().length > 0}
                      fallback={
                        <div
                          style={{
                            padding: '40px',
                            'text-align': 'center',
                            color: '#666',
                          }}
                        >
                          <p>Bot inventory is empty</p>
                        </div>
                      }
                    >
                      <div
                        style={{
                          'max-height': '500px',
                          'overflow-y': 'auto',
                          display: 'flex',
                          'flex-direction': 'column',
                          gap: '8px',
                        }}
                      >
                        <For each={inventory()}>
                          {(item) => (
                            <div
                              style={{
                                background: '#1a1a1a',
                                border: '1px solid #333',
                                'border-radius': '6px',
                                padding: '10px',
                                display: 'flex',
                                'align-items': 'center',
                                gap: '12px',
                              }}
                            >
                              <Show
                                when={item.image_url}
                                fallback={
                                  <div
                                    style={{
                                      width: '50px',
                                      height: '50px',
                                      background: '#0a0a0a',
                                      'border-radius': '4px',
                                      display: 'flex',
                                      'align-items': 'center',
                                      'justify-content': 'center',
                                    }}
                                  >
                                    <span
                                      style={{
                                        color: '#555',
                                        'font-size': '8px',
                                      }}
                                    >
                                      No Image
                                    </span>
                                  </div>
                                }
                              >
                                <img
                                  src={item.image_url}
                                  alt={item.game_name || item.itemName}
                                  style={{
                                    width: '50px',
                                    height: '50px',
                                    'object-fit': 'contain',
                                    'border-radius': '4px',
                                    background: '#0a0a0a',
                                  }}
                                  loading="lazy"
                                />
                              </Show>
                              <div style={{ flex: 1 }}>
                                <div
                                  style={{
                                    'font-size': '13px',
                                    color: '#fff',
                                    'margin-bottom': '4px',
                                  }}
                                >
                                  {item.game_name || item.itemName}
                                </div>
                                <div
                                  style={{
                                    'font-size': '11px',
                                    color: '#51cf66',
                                  }}
                                >
                                  {(
                                    item.value * item.quantity
                                  ).toLocaleString()}
                                </div>
                              </div>
                              <div
                                style={{
                                  display: 'flex',
                                  'align-items': 'center',
                                  gap: '8px',
                                }}
                              >
                                <div
                                  style={{
                                    display: 'flex',
                                    'align-items': 'center',
                                    gap: '4px',
                                    background: '#0a0a0a',
                                    padding: '4px',
                                    'border-radius': '4px',
                                  }}
                                >
                                  <button
                                    style={{
                                      background: '#f24246',
                                      border: 'none',
                                      color: '#fff',
                                      width: '24px',
                                      height: '24px',
                                      'border-radius': '4px',
                                      cursor: 'pointer',
                                      'font-size': '14px',
                                    }}
                                    onClick={() =>
                                      handleUpdateItemQuantity(
                                        item.itemName,
                                        item.quantity - 1
                                      )
                                    }
                                    disabled={loadingManageAction()}
                                  >
                                    -
                                  </button>
                                  <span
                                    style={{
                                      'font-size': '13px',
                                      color: '#fff',
                                      'min-width': '30px',
                                      'text-align': 'center',
                                      'font-weight': 'bold',
                                    }}
                                  >
                                    {item.quantity}
                                  </span>
                                  <button
                                    style={{
                                      background: '#51cf66',
                                      border: 'none',
                                      color: '#fff',
                                      width: '24px',
                                      height: '24px',
                                      'border-radius': '4px',
                                      cursor: 'pointer',
                                      'font-size': '14px',
                                    }}
                                    onClick={() =>
                                      handleUpdateItemQuantity(
                                        item.itemName,
                                        item.quantity + 1
                                      )
                                    }
                                    disabled={loadingManageAction()}
                                  >
                                    +
                                  </button>
                                </div>
                                <button
                                  class={styles.btnDanger}
                                  onClick={() =>
                                    handleDeleteItem(item.itemName)
                                  }
                                  disabled={loadingManageAction()}
                                  style={{
                                    padding: '6px 12px',
                                    'font-size': '11px',
                                  }}
                                >
                                  Delete
                                </button>
                              </div>
                            </div>
                          )}
                        </For>
                      </div>
                    </Show>
                  </Show>
                </div>
              </div>
            </div>
          </div>
        </div>
      </Show>
    </div>
  );
}

export default HolderBots;
