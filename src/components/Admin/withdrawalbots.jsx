import {
  createResource,
  createSignal,
  For,
  Show,
  onCleanup,
  onMount,
} from 'solid-js';
import { authedAPI, createNotification } from '../../util/api';
import Loader from '../Loader/loader';
import styles from './depositbots.module.css'; // Reuse deposit bots styles

function WithdrawalBots() {
  const [showAddBot, setShowAddBot] = createSignal(false);
  const [robloxCookie, setRobloxCookie] = createSignal('');
  const [newBotPrivateServer, setNewBotPrivateServer] = createSignal('');
  const [isAdding, setIsAdding] = createSignal(false);
  const [showCookieModal, setShowCookieModal] = createSignal(null);
  const [newCookie, setNewCookie] = createSignal('');
  const [showPrivateServerModal, setShowPrivateServerModal] =
    createSignal(null);
  const [privateServerUrl, setPrivateServerUrl] = createSignal('');
  const [isUpdatingPrivateServer, setIsUpdatingPrivateServer] =
    createSignal(false);

  const [bots, { mutate: mutateBots, refetch: refetchBots }] =
    createResource(fetchBots);

  async function fetchBots() {
    try {
      const response = await authedAPI(
        '/admin/bots/withdrawal-bots',
        'GET',
        null
      );
      if (response && response.bots) {
        return response.bots;
      }
      return [];
    } catch (e) {
      console.error('Failed to fetch withdrawal bots:', e);
      createNotification('error', 'Failed to fetch withdrawal bots');
      return [];
    }
  }

  async function handleAddBot() {
    if (!robloxCookie().trim()) {
      createNotification('error', 'Please enter a Roblox cookie');
      return;
    }

    if (!newBotPrivateServer().trim()) {
      createNotification('error', 'Please enter a private server URL');
      return;
    }

    // Validate URL format
    if (
      !newBotPrivateServer().includes('privateServerLinkCode=') &&
      !newBotPrivateServer().includes('/share?code=')
    ) {
      createNotification(
        'error',
        'Invalid URL format. Must be either a share link or privateServerLinkCode URL'
      );
      return;
    }

    setIsAdding(true);
    try {
      const response = await authedAPI(
        '/admin/bots/withdrawal-bots',
        'POST',
        JSON.stringify({
          robloxCookie: robloxCookie(),
          privateServerUrl: newBotPrivateServer(),
        }),
        true
      );

      if (response && response.success) {
        createNotification(
          'success',
          `Withdrawal bot ${response.name} added successfully!`
        );
        setShowAddBot(false);
        setRobloxCookie('');
        setNewBotPrivateServer('');
        refetchBots();
      } else {
        createNotification(
          'error',
          response?.message || 'Failed to add withdrawal bot'
        );
      }
    } catch (e) {
      console.error('Failed to add withdrawal bot:', e);
      createNotification('error', e?.message || 'Failed to add withdrawal bot');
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
        `/admin/bots/withdrawal-bots/${botId}`,
        'PUT',
        JSON.stringify({ robloxCookie: newCookie() }),
        true
      );

      if (response && response.success) {
        createNotification(
          'success',
          'Withdrawal bot cookie updated successfully!'
        );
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
        `/admin/bots/withdrawal-bots/${botId}`,
        'PUT',
        JSON.stringify({ status: newStatus }),
        true
      );

      if (response && response.success) {
        createNotification(
          'success',
          `Withdrawal bot ${newStatus} successfully!`
        );
        refetchBots();
      } else {
        createNotification('error', 'Failed to update withdrawal bot status');
      }
    } catch (e) {
      console.error('Failed to toggle status:', e);
      createNotification('error', 'Failed to update withdrawal bot status');
    }
  }

  async function handleDeleteBot(botId, botName) {
    if (
      !confirm(`Are you sure you want to delete withdrawal bot "${botName}"?`)
    ) {
      return;
    }

    try {
      const response = await authedAPI(
        `/admin/bots/withdrawal-bots/${botId}`,
        'DELETE',
        null,
        true
      );

      if (response && response.success) {
        createNotification('success', 'Withdrawal bot deleted successfully!');
        refetchBots();
      } else {
        createNotification(
          'error',
          response?.error || 'Failed to delete withdrawal bot'
        );
      }
    } catch (e) {
      console.error('Failed to delete withdrawal bot:', e);
      createNotification('error', 'Failed to delete withdrawal bot');
    }
  }

  async function handleSetPrivateServer(bot) {
    setShowPrivateServerModal(bot);
    setPrivateServerUrl(bot.privateServerUrl || '');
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
              <h2>Add SAB Withdrawal Bot</h2>
              <button
                class={styles.closeBtn}
                onClick={() => setShowAddBot(false)}
              >
                ×
              </button>
            </div>
            <div class={styles.modalBody}>
              <p class={styles.helpText}>
                Enter the bot's Roblox cookie and private server URL. Bot info
                will be fetched automatically.
              </p>
              <div class={styles.inputGroup}>
                <label class={styles.inputLabel}>Roblox Cookie *</label>
                <textarea
                  class={styles.cookieInput}
                  placeholder="Paste Roblox cookie here..."
                  value={robloxCookie()}
                  onInput={(e) => setRobloxCookie(e.target.value)}
                  rows="3"
                />
              </div>
              <div class={styles.inputGroup}>
                <label class={styles.inputLabel}>Private Server URL *</label>
                <input
                  type="text"
                  class={styles.textInput}
                  placeholder="Share link or privateServerLinkCode URL (will auto-convert)"
                  value={newBotPrivateServer()}
                  onInput={(e) => setNewBotPrivateServer(e.target.value)}
                />
              </div>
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
        <div class={styles.header}>
          <div class={styles.titleSection}>
            <h1>SAB Withdrawal Bots</h1>
            <p class={styles.subtitle}>
              Manage your Steal A Brainrot withdrawal bot accounts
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
                <p>No withdrawal bots added yet</p>
                <button
                  class={styles.btnPrimary}
                  onClick={() => setShowAddBot(true)}
                >
                  Add Your First Withdrawal Bot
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
                      <div class={styles.stat}>
                        <span class={styles.statLabel}>Cap:</span>
                        <span class={styles.statValue}>
                          {bot.currentCapacity || 0}/{bot.maxCapacity || 10}
                        </span>
                      </div>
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

export default WithdrawalBots;
