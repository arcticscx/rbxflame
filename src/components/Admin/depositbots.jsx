import { createResource, createSignal, For, Show } from 'solid-js';
import { authedAPI, createNotification } from '../../util/api';
import Loader from '../Loader/loader';
import styles from './depositbots.module.css';

function DepositBots() {
  const [showAddBot, setShowAddBot] = createSignal(false);
  const [robloxCookie, setRobloxCookie] = createSignal('');
  const [isAdding, setIsAdding] = createSignal(false);
  const [showCookieModal, setShowCookieModal] = createSignal(null);
  const [newCookie, setNewCookie] = createSignal('');
  const [showInventoryModal, setShowInventoryModal] = createSignal(null);
  const [inventoryData, setInventoryData] = createSignal(null);
  const [isLoadingInventory, setIsLoadingInventory] = createSignal(false);
  const [showPrivateServerModal, setShowPrivateServerModal] =
    createSignal(null);
  const [privateServerUrl, setPrivateServerUrl] = createSignal('');
  const [privateServerNotes, setPrivateServerNotes] = createSignal('');
  const [isUpdatingPrivateServer, setIsUpdatingPrivateServer] =
    createSignal(false);
  const [selectedGame, setSelectedGame] = createSignal('SAB');

  const [bots, { mutate: mutateBots, refetch: refetchBots }] = createResource(
    selectedGame,
    fetchBots
  );

  async function fetchBots(game) {
    try {
      const response = await authedAPI(
        `/admin/bots/deposit-bots?game=${game}`,
        'GET',
        null
      );
      if (response && response.bots) {
        return response.bots;
      }
      return [];
    } catch (e) {
      console.error('Failed to fetch bots:', e);
      createNotification('error', 'Failed to fetch bots');
      return [];
    }
  }

  async function handleAddBot() {
    if (!robloxCookie().trim()) {
      createNotification('error', 'Please enter a Roblox cookie');
      return;
    }

    setIsAdding(true);
    try {
      const response = await authedAPI(
        '/admin/bots/deposit-bots',
        'POST',
        JSON.stringify({
          robloxCookie: robloxCookie(),
          game: selectedGame(),
        }),
        true
      );

      if (response && response.success) {
        createNotification(
          'success',
          `Bot ${response.name} added successfully!`
        );
        setShowAddBot(false);
        setRobloxCookie('');
        refetchBots();
      } else {
        createNotification('error', response?.message || 'Failed to add bot');
      }
    } catch (e) {
      console.error('Failed to add bot:', e);
      createNotification('error', e?.message || 'Failed to add bot');
    } finally {
      setIsAdding(false);
    }
  }

  async function handleUpdateCookie(botId) {
    if (!newCookie().trim()) {
      createNotification('error', 'Please enter a new cookie');
      return;
    }

    try {
      const response = await authedAPI(
        `/admin/bots/deposit-bots/${botId}`,
        'PUT',
        JSON.stringify({ robloxCookie: newCookie() }),
        true
      );

      if (response && response.success) {
        createNotification('success', 'Bot cookie updated successfully!');
        setShowCookieModal(null);
        setNewCookie('');
        refetchBots();
      } else {
        createNotification(
          'error',
          response?.message || 'Failed to update cookie'
        );
      }
    } catch (e) {
      console.error('Failed to update cookie:', e);
      createNotification('error', e?.message || 'Failed to update cookie');
    }
  }

  async function handleToggleStatus(botId, currentStatus) {
    try {
      const newStatus = currentStatus === 'enabled' ? 'disabled' : 'enabled';
      const response = await authedAPI(
        `/admin/bots/deposit-bots/${botId}`,
        'PUT',
        JSON.stringify({ status: newStatus }),
        true
      );

      if (response && response.success) {
        createNotification('success', `Bot ${newStatus} successfully!`);
        refetchBots();
      } else {
        createNotification('error', 'Failed to update bot status');
      }
    } catch (e) {
      console.error('Failed to toggle status:', e);
      createNotification('error', 'Failed to update bot status');
    }
  }

  async function handleDeleteBot(botId, botName) {
    if (!confirm(`Are you sure you want to delete bot "${botName}"?`)) {
      return;
    }

    try {
      const response = await authedAPI(
        `/admin/bots/deposit-bots/${botId}`,
        'DELETE',
        null,
        true
      );

      if (response && response.success) {
        createNotification('success', 'Bot deleted successfully!');
        refetchBots();
      } else {
        createNotification('error', 'Failed to delete bot');
      }
    } catch (e) {
      console.error('Failed to delete bot:', e);
      createNotification('error', 'Failed to delete bot');
    }
  }

  async function handleViewInventory(botName) {
    setIsLoadingInventory(true);
    setShowInventoryModal(botName);
    setInventoryData(null);

    try {
      const response = await authedAPI(
        `/trading/items/bot-system/bot/${botName}/inventory`,
        'GET',
        null
      );

      if (response && response.success) {
        setInventoryData(response);
      } else {
        createNotification(
          'error',
          response?.message || 'Failed to fetch inventory'
        );
        setShowInventoryModal(null);
      }
    } catch (e) {
      console.error('Failed to fetch inventory:', e);
      createNotification('error', 'Failed to fetch inventory');
      setShowInventoryModal(null);
    } finally {
      setIsLoadingInventory(false);
    }
  }

  async function handleSetPrivateServer(bot) {
    setShowPrivateServerModal(bot);
    setPrivateServerUrl(bot.privateServerUrl || '');
    setPrivateServerNotes('');
  }

  async function handleUpdatePrivateServer() {
    const bot = showPrivateServerModal();
    if (!bot) return;

    if (!privateServerUrl().trim()) {
      createNotification('error', 'Please enter a private server URL');
      return;
    }

    // Validate URL format (backend will auto-convert share links)
    if (
      !privateServerUrl().includes('privateServerLinkCode=') &&
      !privateServerUrl().includes('/share?code=')
    ) {
      createNotification(
        'error',
        'Invalid URL format. Must be either a share link or privateServerLinkCode URL'
      );
      return;
    }

    setIsUpdatingPrivateServer(true);
    try {
      const response = await authedAPI(
        `/admin/bots/${bot.robloxId}/set-private-server`,
        'POST',
        JSON.stringify({
          privateServerUrl: privateServerUrl(),
          notes: privateServerNotes(),
        }),
        true
      );

      if (response && response.success) {
        createNotification(
          'success',
          'Private server URL updated successfully!'
        );
        setShowPrivateServerModal(null);
        setPrivateServerUrl('');
        setPrivateServerNotes('');
        refetchBots();
      } else {
        createNotification(
          'error',
          response?.error || 'Failed to update private server'
        );
      }
    } catch (e) {
      console.error('Failed to update private server:', e);
      createNotification(
        'error',
        e?.message || 'Failed to update private server'
      );
    } finally {
      setIsUpdatingPrivateServer(false);
    }
  }

  return (
    <>
      <Show when={showAddBot()}>
        <div class={styles.modalBackdrop} onClick={() => setShowAddBot(false)}>
          <div class={styles.modal} onClick={(e) => e.stopPropagation()}>
            <div class={styles.modalHeader}>
              <h2>Add {selectedGame()} Deposit Bot</h2>
              <button
                class={styles.closeBtn}
                onClick={() => setShowAddBot(false)}
              >
                ×
              </button>
            </div>
            <div class={styles.modalBody}>
              <p class={styles.helpText}>
                Enter the bot's Roblox cookie. All other information (username,
                ID, thumbnail) will be fetched automatically.
              </p>
              <textarea
                class={styles.cookieInput}
                placeholder="Paste Roblox cookie here..."
                value={robloxCookie()}
                onInput={(e) => setRobloxCookie(e.target.value)}
                rows="4"
              />
            </div>
            <div class={styles.modalFooter}>
              <button
                class={styles.btnPrimary}
                onClick={handleAddBot}
                disabled={isAdding()}
              >
                {isAdding() ? 'Adding...' : 'Add Bot'}
              </button>
              <button
                class={styles.btnSecondary}
                onClick={() => setShowAddBot(false)}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      </Show>

      <Show when={showCookieModal()}>
        <div
          class={styles.modalBackdrop}
          onClick={() => setShowCookieModal(null)}
        >
          <div class={styles.modal} onClick={(e) => e.stopPropagation()}>
            <div class={styles.modalHeader}>
              <h2>Update Bot Cookie</h2>
              <button
                class={styles.closeBtn}
                onClick={() => setShowCookieModal(null)}
              >
                ×
              </button>
            </div>
            <div class={styles.modalBody}>
              <p class={styles.helpText}>
                Enter the new Roblox cookie. Bot information will be updated
                automatically.
              </p>
              <textarea
                class={styles.cookieInput}
                placeholder="Paste new Roblox cookie here..."
                value={newCookie()}
                onInput={(e) => setNewCookie(e.target.value)}
                rows="4"
              />
            </div>
            <div class={styles.modalFooter}>
              <button
                class={styles.btnPrimary}
                onClick={() => handleUpdateCookie(showCookieModal())}
              >
                Update Cookie
              </button>
              <button
                class={styles.btnSecondary}
                onClick={() => setShowCookieModal(null)}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      </Show>

      <Show when={showInventoryModal()}>
        <div
          class={styles.modalBackdrop}
          onClick={() => setShowInventoryModal(null)}
        >
          <div
            class={styles.inventoryModal}
            onClick={(e) => e.stopPropagation()}
          >
            <div class={styles.modalHeader}>
              <h2>Bot Inventory - {showInventoryModal()}</h2>
              <button
                class={styles.closeBtn}
                onClick={() => setShowInventoryModal(null)}
              >
                ×
              </button>
            </div>
            <div class={styles.modalBody}>
              <Show when={isLoadingInventory()}>
                <Loader />
              </Show>
              <Show when={!isLoadingInventory() && inventoryData()}>
                <div class={styles.inventoryStats}>
                  <div class={styles.inventoryStat}>
                    <span class={styles.statLabel}>Status:</span>
                    <span
                      class={`${styles.statusBadge} ${
                        inventoryData()?.status === 'online'
                          ? styles.statusOnline
                          : styles.statusOffline
                      }`}
                    >
                      {inventoryData()?.status || 'offline'}
                    </span>
                  </div>
                  <div class={styles.inventoryStat}>
                    <span class={styles.statLabel}>Total Items:</span>
                    <span class={styles.statValue}>
                      {inventoryData()?.totalItems || 0}
                    </span>
                  </div>
                  <div class={styles.inventoryStat}>
                    <span class={styles.statLabel}>Total Value:</span>
                    <span class={styles.statValue}>
                      {inventoryData()?.totalValue?.toLocaleString() || 0}
                    </span>
                  </div>
                </div>

                <Show
                  when={
                    inventoryData()?.inventory &&
                    inventoryData().inventory.length > 0
                  }
                  fallback={
                    <div class={styles.emptyInventory}>
                      <p>Bot inventory is empty</p>
                    </div>
                  }
                >
                  <div class={styles.inventoryGrid}>
                    <For each={inventoryData()?.inventory}>
                      {(item) => (
                        <div class={styles.inventoryCard}>
                          <Show
                            when={item.imageUrl}
                            fallback={
                              <div class={styles.itemImagePlaceholder}>
                                <span>No Image</span>
                              </div>
                            }
                          >
                            <img
                              src={item.imageUrl}
                              alt={item.name}
                              class={styles.itemImage}
                              loading="lazy"
                            />
                          </Show>
                          <div class={styles.itemDetails}>
                            <h4 class={styles.itemName}>{item.name}</h4>
                            <div class={styles.mutationContainer}>
                              <Show when={item.mutation}>
                                <span class={styles.mutationBadge}>
                                  {item.mutation}
                                </span>
                              </Show>
                              <Show
                                when={
                                  item.Float !== undefined &&
                                  item.Float !== null
                                }
                              >
                                <span class={styles.mutationBadge}>
                                  Float: {item.Float.toFixed(4)}
                                </span>
                              </Show>
                            </div>
                            <div class={styles.itemMeta}>
                              <span class={styles.itemValue}>
                                {item.value?.toLocaleString() || 0} coins
                              </span>
                              <span class={styles.itemLocation}>
                                {item.location === 'Slot '
                                  ? item.location
                                  : item.slot
                                    ? `Slot ${item.slot}`
                                    : item.UID
                                      ? 'SD Item'
                                      : 'Direct'}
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

      <Show when={showPrivateServerModal()}>
        <div
          class={styles.modalBackdrop}
          onClick={() => setShowPrivateServerModal(null)}
        >
          <div class={styles.modal} onClick={(e) => e.stopPropagation()}>
            <div class={styles.modalHeader}>
              <h2>Set Private Server</h2>
              <button
                class={styles.closeBtn}
                onClick={() => setShowPrivateServerModal(null)}
              >
                ×
              </button>
            </div>
            <div class={styles.modalBody}>
              <div class={styles.inputGroup}>
                <label class={styles.inputLabel}>Private Server URL</label>
                <input
                  type="text"
                  class={styles.textInput}
                  placeholder="Share link or privateServerLinkCode URL (will auto-convert)"
                  value={privateServerUrl()}
                  onInput={(e) => setPrivateServerUrl(e.target.value)}
                />
              </div>
            </div>
            <div class={styles.modalFooter}>
              <button
                class={styles.btnPrimary}
                onClick={handleUpdatePrivateServer}
                disabled={isUpdatingPrivateServer()}
              >
                {isUpdatingPrivateServer()
                  ? 'Updating...'
                  : 'Update Private Server'}
              </button>
              <button
                class={styles.btnSecondary}
                onClick={() => setShowPrivateServerModal(null)}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      </Show>

      <div class={styles.container}>
        <div class={styles.gameTabs}>
          <button
            class={`${styles.gameTab} ${selectedGame() === 'SAB' ? styles.gameTabActive : ''}`}
            onClick={() => setSelectedGame('SAB')}
          >
            SAB (Steal A Brainrot)
          </button>
          <button
            class={`${styles.gameTab} ${selectedGame() === 'SD' ? styles.gameTabActive : ''}`}
            onClick={() => setSelectedGame('SD')}
          >
            SD (Sniper Duels)
          </button>
        </div>

        <div class={styles.header}>
          <div class={styles.titleSection}>
            <h1>{selectedGame()} Deposit Bots</h1>
            <p class={styles.subtitle}>
              Manage your {selectedGame()} deposit bot accounts
            </p>
          </div>
          <button class={styles.addButton} onClick={() => setShowAddBot(true)}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path
                d="M8 1V15M1 8H15"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
              />
            </svg>
            Add Bot
          </button>
        </div>

        <Show when={!bots.loading} fallback={<Loader />}>
          <Show
            when={bots() && bots().length > 0}
            fallback={
              <div class={styles.emptyState}>
                <p>No bots added yet</p>
                <button
                  class={styles.btnPrimary}
                  onClick={() => setShowAddBot(true)}
                >
                  Add Your First Bot
                </button>
              </div>
            }
          >
            <div class={styles.tableHeader}>
              <p>Bot Name</p>
              <p>Roblox ID</p>
              <p>Status</p>
              <Show when={selectedGame() === 'SAB'}>
                <p>Capacity</p>
              </Show>
              <p>Actions</p>
            </div>

            <div class={styles.botsGrid}>
              <For each={bots()}>
                {(bot) => (
                  <div class={styles.botCard}>
                    <div class={styles.botInfo}>
                      <img
                        src={bot.image_url}
                        alt={bot.name}
                        class={styles.botAvatar}
                      />
                      <span class={styles.botName}>{bot.name}</span>
                    </div>

                    <div class={styles.botId}>{bot.robloxId}</div>

                    <div class={styles.botStats}>
                      <span
                        class={`${styles.statusBadge} ${
                          bot.onlineStatus === 'online'
                            ? styles.statusOnline
                            : styles.statusOffline
                        }`}
                      >
                        {bot.onlineStatus || 'offline'}
                      </span>
                      <Show when={selectedGame() === 'SAB'}>
                        <div class={styles.stat}>
                          <span class={styles.statLabel}>Cap:</span>
                          <span class={styles.statValue}>
                            {bot.currentCapacity || 0}/{bot.maxCapacity || 0}
                          </span>
                        </div>
                      </Show>
                      <div class={styles.stat}>
                        <span class={styles.statLabel}>Enabled:</span>
                        <span class={styles.statValue}>
                          {bot.status === 'enabled' ? 'Yes' : 'No'}
                        </span>
                      </div>
                    </div>

                    <div class={styles.botActions}>
                      <button
                        class={styles.btnAction}
                        onClick={() => handleViewInventory(bot.name)}
                      >
                        View Inventory
                      </button>
                      <button
                        class={styles.btnAction}
                        onClick={() => handleSetPrivateServer(bot)}
                      >
                        Private Server
                      </button>
                      <button
                        class={styles.btnAction}
                        onClick={() => setShowCookieModal(bot.botId)}
                      >
                        Update Cookie
                      </button>
                      <button
                        class={`${styles.btnToggle} ${
                          bot.status === 'enabled'
                            ? styles.btnEnabled
                            : styles.btnDisabled
                        }`}
                        onClick={() =>
                          handleToggleStatus(bot.botId, bot.status)
                        }
                      >
                        {bot.status === 'enabled' ? 'Disable' : 'Enable'}
                      </button>
                      <button
                        class={styles.btnDanger}
                        onClick={() => handleDeleteBot(bot.botId, bot.name)}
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
    </>
  );
}

export default DepositBots;
