import {
  createSignal,
  createResource,
  Show,
  For,
  onMount,
  onCleanup,
  createEffect,
} from 'solid-js';
import { authedAPI, createNotification } from '../../util/api';
import Loader from '../Loader/loader';
import { useWebsocket } from '../../contexts/socketprovider';

function SABDeposit(props) {
  const [selectedItems, setSelectedItems] = createSignal([]);
  const [searchQuery, setSearchQuery] = createSignal('');
  const [isSubmitting, setIsSubmitting] = createSignal(false);
  const [assignedBot, setAssignedBot] = createSignal(null);
  const [depositResult, setDepositResult] = createSignal(null);
  const [currentStep, setCurrentStep] = createSignal(0);
  const [depositId, setDepositId] = createSignal(null);
  const [showMutationModal, setShowMutationModal] = createSignal(false);
  const [selectedBaseItem, setSelectedBaseItem] = createSignal(null);
  const [queueStatus, setQueueStatus] = createSignal(null);
  const [queuePosition, setQueuePosition] = createSignal(null);
  const [isProcessing, setIsProcessing] = createSignal(false);
  const [queueLength, setQueueLength] = createSignal(0);
  const [estimatedWait, setEstimatedWait] = createSignal(0);
  const [bots, setBots] = createSignal([]);
  const [botsLoading, setBotsLoading] = createSignal(true);
  const [botQueues, setBotQueues] = createSignal({}); // Track queue lengths per bot
  const [depositLimit, setDepositLimit] = createSignal(null);
  const [depositLimitLoading, setDepositLimitLoading] = createSignal(true);
  const [showRulesConfirm, setShowRulesConfirm] = createSignal(false);
  const [countdown, setCountdown] = createSignal(5);
  const [dontShowDepositRules, setDontShowDepositRules] = createSignal(false);
  const [termsAccepted, setTermsAccepted] = createSignal(false);

  const [socket] = useWebsocket();

  // Countdown timer for rules confirmation
  createEffect(() => {
    if (showRulesConfirm() && countdown() > 0) {
      const timer = setTimeout(() => {
        setCountdown(countdown() - 1);
      }, 1000);
      return () => clearTimeout(timer);
    } else if (!showRulesConfirm()) {
      setCountdown(10); // Reset when modal closes
    }
  });

  // Fetch mutations with multipliers from backend
  const [mutations] = createResource(async () => {
    const res = await authedAPI('/trading/values/sab', 'GET', null);
    if (res.error) return [{ name: 'None', multiplier: 1 }];

    const mutationArray = Object.entries(res).map(([name, multiplier]) => ({
      name,
      multiplier,
    }));

    return mutationArray;
  });

  // Fetch base SAB items from itemDict (backend already filters out mutations)
  const [availableItems] = createResource(async () => {
    const res = await authedAPI('/trading/items/sab-items', 'GET', null);
    if (res.error) return [];
    return res;
  });

  // Fetch deposit limit info
  const fetchDepositLimit = async () => {
    const res = await authedAPI(
      '/trading/items/bot-system/deposit-limit',
      'GET',
      null
    );
    if (!res.error) {
      setDepositLimit(res);
    }
    setDepositLimitLoading(false);
  };

  // Fetch available bots
  const fetchBots = async () => {
    const res = await authedAPI(
      '/trading/items/bot-system/available-bots',
      'GET',
      null
    );
    if (!res.error) {
      setBots(res.bots || []);
    }
    setBotsLoading(false);
  };

  // Socket.io listeners for real-time queue updates
  onMount(() => {
    // Initial fetch
    fetchBots();
    fetchDepositLimit();

    // Set up periodic refresh for deposit limit (every 30 seconds)
    const depositLimitInterval = setInterval(() => {
      fetchDepositLimit();
    }, 30000);

    const ws = socket();
    if (!ws) {
      console.warn('[QUEUE] No socket connection available');
      return;
    }

    // Define persistent handlers that won't be removed
    const handleQueued = (data) => {
      setQueueStatus(data);
      setQueuePosition(data.position);
      setQueueLength(data.queueLength || 0);
      setEstimatedWait(data.estimatedWait || 0);
      // If position is 0, user is being processed
      setIsProcessing(data.position === 0);
      createNotification('success', data.message);
    };

    const handleProcessing = (data) => {
      // Only update if this is for our bot OR if we're at step 0 (waiting in queue)
      if (
        (assignedBot() && data.botId === assignedBot().robloxId) ||
        currentStep() === 0
      ) {
        setIsProcessing(true);
        setQueuePosition(0);
        setCurrentStep(data.currentStep || 1);
        createNotification('success', data.message);
      } else {
        console.log(
          '[QUEUE] Ignoring processing event - bot mismatch or not in queue'
        );
      }
    };

    const handleQueuePosition = (data) => {
      // Only update if this is for our bot
      if (assignedBot() && data.botId === assignedBot().robloxId) {
        setQueuePosition(data.position);
        setQueueLength(data.queueLength || 0);
        setIsProcessing(data.isProcessing || false);
        setEstimatedWait(data.estimatedWait || 0);

        // Only update step if we're processing and still at step 0
        // Don't override manual step progression (step 2, 3)
        if (data.isProcessing && currentStep() === 0) {
          setCurrentStep(1);
        }
        // If we're no longer processing but at step 1 or 2, something went wrong
        if (
          !data.isProcessing &&
          (currentStep() === 1 || currentStep() === 2)
        ) {
          console.warn(
            '[QUEUE] No longer processing but user is at step',
            currentStep()
          );
        }
      }
    };

    const handleCompleted = (data) => {
      console.log('[DEPOSIT] Deposit completed successfully! Data:', data);
      console.log('[DEPOSIT] Current step before update:', currentStep());
      setCurrentStep(3);
      setQueuePosition(null);
      setIsProcessing(false);
      setIsSubmitting(false);
      createNotification('success', data.message);

      // Auto-clear after 30 seconds
      setTimeout(() => {
        if (currentStep() === 3) {
          setCurrentStep(0);
          setAssignedBot(null);
          setQueueStatus(null);
          setDepositResult(null);
          setDepositId(null);
          setSelectedItems([]);
        }
      }, 30000);
    };

    const handleSkipped = (data) => {
      // Don't override if already completed
      if (currentStep() === 3) {
        console.log(
          '[DEPOSIT] Ignoring skip event - deposit already completed'
        );
        return;
      }

      setCurrentStep(0);
      setAssignedBot(null);
      setQueueStatus(null);
      setQueuePosition(null);
      setIsProcessing(false);
      setIsSubmitting(false);
      setQueueLength(0);
      setDepositResult(null);
      setDepositId(null);
      createNotification('error', data.message || 'Deposit was skipped');
    };

    const handleCancelled = (data) => {
      // Don't override if already completed
      if (currentStep() === 3) {
        console.log(
          '[DEPOSIT] Ignoring cancel event - deposit already completed'
        );
        return;
      }

      setCurrentStep(0);
      setAssignedBot(null);
      setQueueStatus(null);
      setQueuePosition(null);
      setIsProcessing(false);
      setIsSubmitting(false);
      setQueueLength(0);
      setDepositResult(null);
      setDepositId(null);
      createNotification('error', data.message || 'Deposit was cancelled');
    };

    const handleBotOffline = (data) => {
      setCurrentStep(0);
      setAssignedBot(null);
      setQueueStatus(null);
      setQueuePosition(null);
      setIsProcessing(false);
      setIsSubmitting(false);
      setQueueLength(0);
      setDepositResult(null);
      setDepositId(null);
      createNotification(
        'error',
        data.message || 'Your assigned bot went offline. Please try again.'
      );
    };

    const handleBotMaintenance = (data) => {
      setCurrentStep(0);
      setAssignedBot(null);
      setQueueStatus(null);
      setQueuePosition(null);
      setIsProcessing(false);
      setIsSubmitting(false);
      setQueueLength(0);
      setDepositResult(null);
      setDepositId(null);
      createNotification(
        'error',
        data.message ||
          'Your assigned bot is now in maintenance mode. Please try again later.'
      );
    };

    const handleQueueStatus = (data) => {
      if (data.userPosition !== null && data.userPosition !== undefined) {
        setQueuePosition(data.userPosition);
        setQueueLength(data.queueLength || 0);
        // Check if user is being processed
        if (data.isProcessing !== undefined) {
          setIsProcessing(data.isProcessing);
        } else if (data.userPosition === 0) {
          setIsProcessing(true);
        }
      }
    };

    const handlePositionUpdate = (data) => {
      if (data.position !== null && data.position !== undefined) {
        setQueuePosition(data.position);
        setQueueLength(data.queueLength || 0);
        // Check if user is being processed
        if (data.isProcessing !== undefined) {
          setIsProcessing(data.isProcessing);
        } else if (data.position === 0) {
          setIsProcessing(true);
        }
      }
    };

    // Remove any existing listeners first to prevent duplicates
    ws.off('deposit:queued', handleQueued);
    ws.off('deposit:processing', handleProcessing);
    ws.off('deposit:queue-position', handleQueuePosition);
    ws.off('deposit:completed', handleCompleted);
    ws.off('deposit:skipped', handleSkipped);
    ws.off('deposit:cancelled', handleCancelled);
    ws.off('deposit:bot-offline', handleBotOffline);
    ws.off('deposit:bot-maintenance', handleBotMaintenance);
    ws.off('deposit:queue-status', handleQueueStatus);
    ws.off('deposit:position-update', handlePositionUpdate);

    // Attach listeners
    ws.on('deposit:queued', handleQueued);
    ws.on('deposit:processing', handleProcessing);
    ws.on('deposit:queue-position', handleQueuePosition);
    ws.on('deposit:completed', handleCompleted);
    ws.on('deposit:skipped', handleSkipped);
    ws.on('deposit:cancelled', handleCancelled);
    ws.on('deposit:bot-offline', handleBotOffline);
    ws.on('deposit:bot-maintenance', handleBotMaintenance);
    ws.on('deposit:queue-status', handleQueueStatus);
    ws.on('deposit:position-update', handlePositionUpdate);

    // Listen for real-time bot updates (replaces polling)
    const handleBotsUpdated = (data) => {
      if (data.bot) {
        // Update specific bot in the list
        setBots((prev) => {
          const index = prev.findIndex((b) => b.robloxId === data.bot.robloxId);
          if (index !== -1) {
            const updated = [...prev];
            updated[index] = data.bot;
            return updated;
          }
          // Bot not in list, add it
          return [...prev, data.bot];
        });
      } else if (data.bots) {
        // Full bot list update
        setBots(data.bots);
      }
    };

    ws.on('bots:updated', handleBotsUpdated);

    // Listen for queue status updates for all bots
    const handleQueueBotStatus = (data) => {
      if (data.botId) {
        setBotQueues((prev) => ({
          ...prev,
          [data.botId]: {
            queueLength: data.queueLength || 0,
            hasProcessing: data.hasProcessing || false,
            estimatedWait: data.estimatedWait || 0,
          },
        }));
      }
    };

    ws.on('queue:bot-status', handleQueueBotStatus);

    onCleanup(() => {
      // Clear intervals
      clearInterval(depositLimitInterval);

      // Remove listeners to prevent memory leaks
      ws.off('deposit:queued', handleQueued);
      ws.off('deposit:processing', handleProcessing);
      ws.off('deposit:queue-position', handleQueuePosition);
      ws.off('deposit:completed', handleCompleted);
      ws.off('deposit:skipped', handleSkipped);
      ws.off('deposit:cancelled', handleCancelled);
      ws.off('deposit:bot-offline', handleBotOffline);
      ws.off('deposit:bot-maintenance', handleBotMaintenance);
      ws.off('deposit:queue-status', handleQueueStatus);
      ws.off('deposit:position-update', handlePositionUpdate);
      ws.off('bots:updated', handleBotsUpdated);
      ws.off('queue:bot-status', handleQueueBotStatus);
      // Don't unsubscribe - let backend maintain the queue state
    });
  });

  // Check for active deposit on mount
  onMount(async () => {
    try {
      const res = await authedAPI(
        '/trading/items/bot-system/active-deposit',
        'GET',
        null
      );

      if (!res.error && res.hasActiveDeposit) {
        // Check if assigned bot is still online
        const botsRes = await authedAPI(
          '/trading/items/bot-system/available-bots',
          'GET',
          null
        );

        const assignedBotOnline = botsRes.bots?.find(
          (bot) => bot.robloxId === res.assignedBot.robloxId
        )?.isOnline;

        if (!assignedBotOnline) {
          createNotification(
            'error',
            'Your assigned bot is currently offline. Please wait or try again later.'
          );
          return;
        }

        // Restore deposit state
        setCurrentStep(res.currentStep);
        setAssignedBot(res.assignedBot);
        setDepositId(res.depositId);
        setDepositResult({
          itemsDeposited: res.itemsDeposited,
          totalValue: res.totalValue,
        });

        // Restore queue position from response
        if (res.queuePosition !== null && res.queuePosition !== undefined) {
          setQueuePosition(res.queuePosition);
          setIsProcessing(res.isProcessing || res.queuePosition === 0);
          setQueueLength(res.queueLength || 0);
        }

        // Re-subscribe to queue updates for this bot
        const ws = socket();
        if (ws && res.assignedBot) {
          // Subscribe and immediately request current position
          ws.emit('deposit:subscribe', res.assignedBot.robloxId);

          // Request position update after a short delay to ensure subscription is registered
          setTimeout(() => {
            ws.emit('deposit:check-position', res.assignedBot.robloxId);
          }, 100);
        }

        createNotification(
          'success',
          `You have a deposit in progress with ${res.assignedBot.name}`
        );
      }
    } catch (error) {
      console.error('Error checking active deposit:', error);
    }
  });

  const openMutationSelector = (item) => {
    const limit = depositLimit()?.remainingSlots || 5;
    if (selectedItems().length >= limit) {
      createNotification(
        'error',
        `You can only deposit ${limit} items at this time`
      );
      return;
    }
    setSelectedBaseItem(item);
    setShowMutationModal(true);
  };

  const selectMutation = (mutation) => {
    const baseItem = selectedBaseItem();
    if (!baseItem) return;

    const finalName =
      mutation.name === 'None'
        ? baseItem.name
        : `${mutation.name} ${baseItem.name}`;

    const newItem = {
      id: Date.now() + Math.random(),
      name: finalName,
      value: Math.floor(baseItem.value * mutation.multiplier),
      image_url: baseItem.image_url,
      baseName: baseItem.name,
      mutation: mutation.name,
    };

    setSelectedItems((prev) => [...prev, newItem]);
    setShowMutationModal(false);
    setSelectedBaseItem(null);
  };

  const removeSelectedItem = (item) => {
    setSelectedItems((prev) => prev.filter((i) => i.id !== item.id));
  };

  const calculateTotalValue = () => {
    return selectedItems().reduce((sum, item) => {
      return sum + (item.value || 0);
    }, 0);
  };

  const attemptAcceptFriendRequest = async () => {
    setIsSubmitting(true);
    try {
      const res = await authedAPI(
        '/trading/items/bot-system/bot/accept-friend-request',
        'POST',
        JSON.stringify({
          botName: assignedBot().name,
        })
      );

      if (res.error) {
        const errorMsg =
          res.message || 'Friend request not found. Please send it first.';
        createNotification('error', errorMsg);
        setIsSubmitting(false);
        return;
      }

      setCurrentStep(2); // Move to join step
      createNotification(
        'success',
        'Friend request accepted! Now join the bot.'
      );
    } catch (error) {
      createNotification(
        'error',
        'Failed to accept friend request. Make sure you sent it first.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetDeposit = () => {
    setCurrentStep(0);
    setDepositResult(null);
    setAssignedBot(null);
    setDepositId(null);
    setSelectedItems([]);
  };

  const handleDeposit = async () => {
    if (selectedItems().length === 0) {
      createNotification('error', 'Please select items to deposit');
      return;
    }

    // Check if user has accepted terms
    if (!termsAccepted()) {
      createNotification(
        'error',
        'Please accept the Terms of Service and Refund Policy'
      );
      return;
    }

    // Prevent deposit if user already has active one
    if (currentStep() > 0 || queuePosition() !== null) {
      createNotification(
        'error',
        'You already have an active deposit in progress'
      );
      return;
    }

    // Check if user has disabled the rules modal
    const hideDepositRules =
      localStorage.getItem('hideDepositRules') === 'true';
    if (hideDepositRules) {
      confirmDeposit();
    } else {
      setShowRulesConfirm(true);
    }
  };

  const confirmDeposit = async () => {
    // Save preference if checkbox is checked
    if (dontShowDepositRules()) {
      localStorage.setItem('hideDepositRules', 'true');
    }
    setShowRulesConfirm(false);
    setIsSubmitting(true);

    try {
      const itemNames = selectedItems().map((item) => item.name);

      const res = await authedAPI(
        '/trading/items/bot-system/deposit',
        'POST',
        JSON.stringify({
          itemNames: itemNames,
        })
      );

      if (res.error) {
        const errorMessage = res.message || res.error;
        createNotification('error', errorMessage);
        setIsSubmitting(false);
        return;
      }

      // New queue system response
      setDepositResult({
        itemsDeposited: res.itemCount,
        totalValue: res.totalValue,
      });
      setAssignedBot(res.bot);
      setDepositId(res.depositId);
      setQueuePosition(res.queuePosition);
      setQueueLength(res.queueLength);
      // If position is 0, user is being processed
      setIsProcessing(res.isProcessing || res.queuePosition === 0);

      // Subscribe to queue updates for this bot
      const ws = socket();
      if (ws && res.bot) {
        ws.emit('deposit:subscribe', res.bot.robloxId);
      } else {
        console.warn('[QUEUE] Cannot subscribe - no socket or bot info');
      }

      if (res.isProcessing) {
        // User is being processed immediately
        setCurrentStep(1);
        createNotification('success', res.message);
      } else {
        // User is in queue
        createNotification('success', res.message);
      }

      // Clear selection
      setSelectedItems([]);

      // Refresh inventory
      props.onDepositComplete?.();
    } catch (error) {
      createNotification('error', 'Failed to process deposit');
    } finally {
      setIsSubmitting(false);
    }
  };

  const cancelDeposit = async () => {
    const bot = assignedBot();
    if (!bot) return;

    const ws = socket();
    if (ws) {
      ws.emit('deposit:cancel', { botId: bot.robloxId });
    }

    resetDeposit();
  };

  const filteredItems = () => {
    const items = availableItems() || [];
    const query = searchQuery().toLowerCase();
    if (!query) return items;
    return items.filter((item) => item.name?.toLowerCase().includes(query));
  };

  return (
    <>
      <div class="sab-deposit-container">
        <div class="deposit-info-banner">
          <div class="banner-left">
            <img
              src="/assets/icons/sablogo.png"
              alt="SAB"
              class="banner-logo"
            />
            <div class="banner-text">
              <h3>Steal A Brainrot Deposits</h3>
              <p>Select the items and the mutations to deposit</p>
            </div>
          </div>
          <Show when={depositLimit()}>
            <div class="deposit-limit-badge">
              <span class="limit-number">
                {depositLimit()?.remainingSlots || 0}/5
              </span>
              <span class="limit-label">Items Available</span>
              <Show when={depositLimit()?.resetsIn}>
                <span class="limit-reset">
                  Resets in {Math.floor(depositLimit().resetsIn / 60)}m
                </span>
              </Show>
            </div>
          </Show>
        </div>

        {/* Queue Waiting Display - when user has deposit but not being processed yet */}
        <Show
          when={
            currentStep() === 0 && assignedBot() && queuePosition() !== null
          }
        >
          <div class="deposit-result">
            <div class="queue-waiting-container">
              <div class="bot-details">
                <img
                  src={assignedBot().image_url}
                  alt={assignedBot().name}
                  class="assigned-bot-avatar"
                />
                <div class="assignment-info">
                  <p class="bot-name-large">{assignedBot().name}</p>
                  <p class="instructions-title">Waiting in Queue</p>

                  <div class="queue-position-display">
                    <div class="queue-position-large">#{queuePosition()}</div>
                    <div class="queue-details">
                      <p class="queue-text">Your position in queue</p>
                      <p class="queue-subtext">
                        {queueLength()} total in queue
                      </p>
                      <Show when={estimatedWait() > 0}>
                        <p class="queue-subtext">
                          Estimated wait: ~{Math.ceil(estimatedWait() / 60)}{' '}
                          minutes
                        </p>
                      </Show>
                    </div>
                  </div>

                  <div class="queue-waiting-info">
                    <p>
                      Please wait while others are being processed. You will be
                      notified when it's your turn.
                    </p>
                    <p class="queue-notice">
                      You can close this page - we'll keep your spot in queue!
                    </p>
                  </div>

                  <button class="cancel-button" onClick={cancelDeposit}>
                    Cancel Deposit
                  </button>
                </div>
              </div>
            </div>
          </div>
        </Show>

        {/* Bot Status */}
        <Show when={bots() && currentStep() === 0 && !assignedBot()}>
          <div class="bots-status">
            <p class="section-title">Available Bots</p>
            <div class="bots-grid">
              <For each={bots()}>
                {(bot) => (
                  <div class="bot-card" classList={{ offline: !bot.isOnline }}>
                    <img
                      src={bot.image_url}
                      alt={bot.name}
                      class="bot-avatar"
                    />
                    <div class="bot-info">
                      <p class="bot-name">{bot.name}</p>
                      <p class="bot-capacity">
                        {bot.availableSpace}/{bot.maxCapacity} slots available
                      </p>
                      <p class="bot-status">
                        <span
                          class="dot"
                          classList={{ offline: !bot.isOnline }}
                        />
                        {bot.isOnline ? 'Online' : 'Offline'}
                      </p>
                    </div>
                  </div>
                )}
              </For>
            </div>
          </div>
        </Show>

        {/* Queue Position Display */}
        <Show
          when={
            queuePosition() !== null &&
            assignedBot() &&
            currentStep() > 0 &&
            currentStep() < 3 &&
            (queuePosition() > 0 || isProcessing())
          }
        >
          <div class="queue-position-banner">
            <Show
              when={isProcessing()}
              fallback={
                <>
                  <div class="queue-icon">
                    <div class="queue-number">{queuePosition()}</div>
                  </div>
                  <div class="queue-info">
                    <Show
                      when={queuePosition() === 1}
                      fallback={
                        <>
                          <p class="queue-title">You are in queue</p>
                          <p class="queue-subtitle">
                            Position #{queuePosition()} •{' '}
                            {queueLength() > 0
                              ? `${queueLength() - 1} ahead of you`
                              : '0 ahead'}{' '}
                            • Bot: {assignedBot()?.name}
                          </p>
                        </>
                      }
                    >
                      <p class="queue-title">Next in queue!</p>
                      <p class="queue-subtitle">
                        You're next • Bot: {assignedBot()?.name}
                      </p>
                    </Show>
                    <Show when={estimatedWait() > 0}>
                      <p class="queue-wait">
                        Estimated wait: {Math.ceil(estimatedWait() / 60)}{' '}
                        {Math.ceil(estimatedWait() / 60) === 1
                          ? 'minute'
                          : 'minutes'}
                      </p>
                    </Show>
                  </div>
                  <button class="cancel-queue-btn" onClick={cancelDeposit}>
                    Cancel
                  </button>
                </>
              }
            >
              <div class="queue-icon processing">
                <div class="spinner"></div>
              </div>
              <div class="queue-info">
                <p class="queue-title processing">You're being processed!</p>
                <p class="queue-subtitle">
                  Bot: {assignedBot()?.name} • Follow the instructions below
                </p>
              </div>
            </Show>
          </div>
        </Show>

        {/* Multi-Step Deposit Process */}
        <Show when={currentStep() > 0 && assignedBot()}>
          <div class="deposit-result">
            <div class="bot-assignment">
              <div class="step-indicator">
                <div
                  class="step"
                  classList={{
                    active: currentStep() >= 1,
                    complete: currentStep() > 1,
                  }}
                >
                  <div class="step-number">1</div>
                  <div class="step-label">Send Friend Request</div>
                </div>
                <div
                  class="step-connector"
                  classList={{ active: currentStep() > 1 }}
                />
                <div
                  class="step"
                  classList={{
                    active: currentStep() >= 2,
                    complete: currentStep() > 2,
                  }}
                >
                  <div class="step-number">2</div>
                  <div class="step-label">Join Bot</div>
                </div>
                <div
                  class="step-connector"
                  classList={{ active: currentStep() > 2 }}
                />
                <div class="step" classList={{ active: currentStep() >= 3 }}>
                  <div class="step-number">3</div>
                  <div class="step-label">Complete</div>
                </div>
              </div>

              <div class="bot-details">
                <img
                  src={assignedBot().image_url}
                  alt={assignedBot().name}
                  class="assigned-bot-avatar"
                />
                <div class="assignment-info">
                  <p class="bot-name-large">{assignedBot().name}</p>

                  {/* Step 1: Send Friend Request */}
                  <Show when={currentStep() === 1}>
                    <p class="instructions-title">
                      Step 1: Send Friend Request
                    </p>
                    <ol class="instructions-list">
                      <li>Click "Open Bot Profile" below</li>
                      <li>Send a friend request to the bot on Roblox</li>
                      <li>Come back and click "Accept Friend Request"</li>
                      <li>The bot will verify and accept your request</li>
                    </ol>
                    <a
                      href={assignedBot().profileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      class="bot-profile-btn"
                    >
                      Open Bot Profile
                    </a>
                    <button
                      class="confirm-btn"
                      onClick={attemptAcceptFriendRequest}
                      disabled={isSubmitting()}
                    >
                      {isSubmitting()
                        ? 'Accepting...'
                        : 'Accept Friend Request'}
                    </button>
                  </Show>

                  {/* Step 2: Join Bot */}
                  <Show when={currentStep() === 2}>
                    <p class="instructions-title">Step 2: Join Bot</p>

                    <ol class="instructions-list">
                      <li>Click "Open Bot Profile & Join" below</li>
                      <li>Join the bot from its Roblox profile</li>
                      <li>Wait in-game for the bot to process your deposit</li>
                      <li>Stay away from the bot and its base</li>
                      <li>Do NOT leave until deposit completes</li>
                    </ol>
                    <a
                      href={
                        'https://www.roblox.com/games/109983668079237/Steal-a-Brainrot#!/game-instances'
                      }
                      target="_blank"
                      rel="noopener noreferrer"
                      class="bot-profile-btn"
                    >
                      Open Bot Profile & Join
                    </a>
                    <div class="waiting-notice">
                      <p class="waiting-title">
                        You are now friends with the bot!
                      </p>
                      <p class="waiting-subtitle">
                        Join the bot and stay in-game until your deposit
                        completes
                      </p>
                    </div>
                  </Show>

                  {/* Step 3: Complete */}
                  <Show when={currentStep() === 3}>
                    <p class="instructions-title">Deposit Complete!</p>
                    <p class="complete-message">
                      Your deposit has been processed. The bot will unfriend you
                      shortly.
                    </p>
                    <button class="new-deposit-btn" onClick={resetDeposit}>
                      Start New Deposit
                    </button>
                  </Show>

                  <p class="deposit-stats">
                    Items: {depositResult()?.itemsDeposited || 0} | Value:{' '}
                    {depositResult()?.totalValue.toLocaleString() || 0}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </Show>

        {/* Search */}
        <div class="search-section">
          <input
            type="text"
            placeholder="Search items..."
            class="search-input"
            value={searchQuery()}
            onInput={(e) => setSearchQuery(e.target.value)}
          />
          <p class="selected-count">
            Selected: {selectedItems().length} | Total Value:{' '}
            {calculateTotalValue().toLocaleString()}
          </p>
        </div>

        {/* Selected Items Display */}
        <Show when={selectedItems().length > 0}>
          <div class="selected-items-section">
            <p class="section-title">Selected Items to Deposit</p>
            <div class="selected-items-list">
              <For each={selectedItems()}>
                {(item) => (
                  <div class="selected-item-chip">
                    <img
                      src={item.image_url}
                      alt={item.name}
                      class="chip-image"
                    />
                    <div class="chip-info">
                      <p class="chip-name">{item.name}</p>
                      <p class="chip-value">{item.value?.toLocaleString()}</p>
                    </div>
                    <button
                      class="chip-remove"
                      onClick={() => removeSelectedItem(item)}
                    >
                      ✕
                    </button>
                  </div>
                )}
              </For>
            </div>
          </div>
        </Show>

        <Show when={selectedItems().length > 0}>
          <div class="terms-checkbox-container">
            <label class="terms-checkbox-label">
              <input
                type="checkbox"
                checked={termsAccepted()}
                onChange={(e) => setTermsAccepted(e.target.checked)}
                class="terms-checkbox"
              />
              <span class="terms-text">
                I accept the{' '}
                <a href="/tos" target="_blank" rel="noopener noreferrer">
                  Terms of Service
                </a>
                ,{' '}
                <a href="/refund" target="_blank" rel="noopener noreferrer">
                  Refund Policy
                </a>
                ,{' '}
                <a href="/aml" target="_blank" rel="noopener noreferrer">
                  AML Policy
                </a>
                , and{' '}
                <a href="/kyc" target="_blank" rel="noopener noreferrer">
                  KYC Policy
                </a>
              </span>
            </label>
          </div>
          <button
            class="deposit-btn"
            onClick={handleDeposit}
            disabled={
              isSubmitting() ||
              currentStep() > 0 ||
              queuePosition() !== null ||
              !termsAccepted()
            }
          >
            {isSubmitting()
              ? 'Processing...'
              : currentStep() > 0 || queuePosition() !== null
                ? 'Complete Current Deposit First'
                : !termsAccepted()
                  ? 'Accept Terms to Continue'
                  : `Deposit ${selectedItems().length} Items`}
          </button>
        </Show>

        {/* Available Items Grid */}
        <Show when={!availableItems.loading} fallback={<Loader />}>
          <Show
            when={filteredItems().length > 0}
            fallback={
              <div class="no-items">
                <p>No SAB items available</p>
              </div>
            }
          >
            <div class="inventory-grid">
              <For each={filteredItems()}>
                {(item) => (
                  <div
                    class="item-card"
                    onClick={() => openMutationSelector(item)}
                  >
                    <img
                      src={item.image_url}
                      alt={item.name}
                      class="item-image"
                    />
                    <p class="item-name">{item.name}</p>
                    <p class="item-value">{item.value?.toLocaleString()}</p>
                  </div>
                )}
              </For>
            </div>
          </Show>
        </Show>

        {/* Rules Confirmation Modal */}
        <Show when={showRulesConfirm()}>
          <div
            class="mutation-modal-backdrop"
            onClick={() => setShowRulesConfirm(false)}
          >
            <div class="rules-modal" onClick={(e) => e.stopPropagation()}>
              <div class="mutation-header">
                <p class="mutation-title">Deposit Rules</p>
                <button
                  class="mutation-close"
                  onClick={() => setShowRulesConfirm(false)}
                >
                  ✕
                </button>
              </div>
              <div class="rules-intro">
                Please read and follow these rules carefully to avoid penalties.
              </div>
              <div class="rules-warning">
                <strong>
                  Breaking any rule automatically results in a deposit ban.
                </strong>
                <br />
                You can appeal your deposit ban in our Discord server.
              </div>
              <div class="rules-list">
                <div class="rule-item">
                  <div class="rule-number">1</div>
                  <div class="rule-content">
                    <div class="rule-title">
                      DO NOT approach the bot or its base
                    </div>
                    <div class="rule-desc">
                      You will be kicked and receive a strike
                    </div>
                  </div>
                </div>
                <div class="rule-item">
                  <div class="rule-number">2</div>
                  <div class="rule-content">
                    <div class="rule-title">
                      DO NOT steal or attempt to steal items
                    </div>
                    <div class="rule-desc">Results in PERMANENT BAN</div>
                  </div>
                </div>
                <div class="rule-item">
                  <div class="rule-number">3</div>
                  <div class="rule-content">
                    <div class="rule-title">
                      DO NOT move your items during deposit
                    </div>
                    <div class="rule-desc">
                      Keep items in place until complete
                    </div>
                  </div>
                </div>
                <div class="rule-item">
                  <div class="rule-number">4</div>
                  <div class="rule-content">
                    <div class="rule-title">Stay in-game until completion</div>
                    <div class="rule-desc">Leaving early may cause issues</div>
                  </div>
                </div>
                <div class="rule-item">
                  <div class="rule-number">5</div>
                  <div class="rule-content">
                    <div class="rule-title">Use your common sense</div>
                    <div class="rule-desc">
                      Don't do anything you think will get you deposit banned
                    </div>
                  </div>
                </div>
              </div>
              <div class="rules-actions">
                <button
                  class="rules-confirm-btn"
                  onClick={confirmDeposit}
                  disabled={countdown() > 0}
                >
                  {countdown() > 0
                    ? `Read Rules (${countdown()}s)`
                    : 'I Understand'}
                </button>
                <label class="rules-checkbox">
                  <input
                    type="checkbox"
                    checked={dontShowDepositRules()}
                    onChange={(e) => setDontShowDepositRules(e.target.checked)}
                  />
                  <span>Don't show this again</span>
                </label>
              </div>
            </div>
          </div>
        </Show>

        {/* Mutation Selection Modal */}
        <Show when={showMutationModal()}>
          <div
            class="mutation-modal-backdrop"
            onClick={() => setShowMutationModal(false)}
          >
            <div class="mutation-modal" onClick={(e) => e.stopPropagation()}>
              <div class="mutation-header">
                <p class="mutation-title">Select Mutation</p>
                <button
                  class="mutation-close"
                  onClick={() => setShowMutationModal(false)}
                >
                  ✕
                </button>
              </div>
              <Show when={selectedBaseItem()}>
                <div class="mutation-item-preview">
                  <img
                    src={selectedBaseItem().image_url}
                    alt={selectedBaseItem().name}
                    class="mutation-preview-image"
                  />
                  <p class="mutation-preview-name">{selectedBaseItem().name}</p>
                  <p class="mutation-preview-value">
                    Base: {selectedBaseItem().value?.toLocaleString()}
                  </p>
                </div>
              </Show>
              <div class="mutation-grid">
                <For each={mutations()}>
                  {(mutation, index) => {
                    const mut = mutation; // Create stable reference
                    return (
                      <button
                        class="mutation-option"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          selectMutation(mut);
                        }}
                        data-mutation={mut.name}
                      >
                        <p class="mutation-name">{mut.name}</p>
                        <p class="mutation-multiplier">{mut.multiplier}x</p>
                        <Show when={selectedBaseItem()}>
                          <p class="mutation-result-value">
                            {Math.floor(
                              selectedBaseItem().value * mut.multiplier
                            ).toLocaleString()}
                          </p>
                        </Show>
                      </button>
                    );
                  }}
                </For>
              </div>
            </div>
          </div>
        </Show>
      </div>

      <style jsx>{`
        .sab-deposit-container {
          width: 100%;
          height: fit-content;
          display: flex;
          flex-direction: column;
          gap: 10px;
          padding: 0;
        }

        .deposit-info-banner {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 20px;
          background: linear-gradient(135deg, #1f2229 0%, #23262d 100%);
          border: 1px solid #2a2d38;
          border-radius: 12px;
          margin-bottom: 20px;
        }

        .banner-left {
          display: flex;
          align-items: center;
          gap: 16px;
        }

        .banner-logo {
          width: 80px;
          height: 80px;
          border-radius: 12px;
          object-fit: cover;
          border: 2px solid #2a2d38;
        }

        .banner-text h3 {
          color: #ffffff;
          font-family: 'Montserrat', sans-serif;
          font-size: 18px;
          font-weight: 700;
          margin: 0 0 4px;
        }

        .banner-text p {
          color: #737985;
          font-family: 'Montserrat', sans-serif;
          font-size: 13px;
          margin: 0;
        }

        .deposit-limit-badge {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 4px;
          padding: 12px 16px;
          background: rgba(var(--primary-color-rgb), 0.15);
          border: 1px solid var(--primary-color);
          border-radius: 8px;
        }

        .limit-number {
          color: var(--primary-color);
          font-family: 'Montserrat', sans-serif;
          font-size: 20px;
          font-weight: 700;
        }

        .limit-label {
          color: var(--primary-color);
          font-family: 'Montserrat', sans-serif;
          font-size: 11px;
          font-weight: 600;
          text-transform: uppercase;
        }

        .limit-reset {
          color: #737985;
          font-family: 'Montserrat', sans-serif;
          font-size: 10px;
        }

        /* Queue Status Banner */
        .queue-status-banner {
          display: flex;
          align-items: center;
          gap: 16px;
          padding: 20px;
          margin: 0 20px 20px;
          background: linear-gradient(135deg, #1f2229 0%, #23262d 100%);
          border: 1px solid #fb9724;
          border-radius: 12px;
          animation: fadeIn 0.3s ease;
        }

        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(-10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .queue-icon {
          font-size: 32px;
          animation: spin 2s linear infinite;
        }

        @keyframes spin {
          0% {
            transform: rotate(0deg);
          }
          100% {
            transform: rotate(360deg);
          }
        }

        .queue-info {
          flex: 1;
        }

        .queue-title {
          color: #fbbf24;
          font-family: 'Montserrat', sans-serif;
          font-size: 16px;
          font-weight: 700;
          margin: 0 0 4px;
        }

        .queue-subtitle {
          color: #9aa0c1;
          font-family: 'Montserrat', sans-serif;
          font-size: 13px;
          margin: 0;
        }

        .queue-badge {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 4px;
          padding: 12px 16px;
          background: rgba(251, 191, 36, 0.15);
          border: 1px solid #fbbf24;
          border-radius: 8px;
        }

        .queue-count {
          color: #fbbf24;
          font-family: 'Montserrat', sans-serif;
          font-size: 20px;
          font-weight: 700;
        }

        .queue-label {
          color: #fbbf24;
          font-family: 'Montserrat', sans-serif;
          font-size: 11px;
          font-weight: 600;
          text-transform: uppercase;
        }

        /* Bot Status Section */
        .bots-status {
          width: 100%;
          padding: 0 20px;
        }

        .section-title {
          color: #ffffff;
          font-family: 'Montserrat', sans-serif;
          font-size: 16px;
          font-weight: 700;
          margin-bottom: 12px;
        }

        .bots-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
          gap: 12px;
        }

        .bot-card {
          background: #1f2229;
          border: 1px solid #2a2d38;
          border-radius: 8px;
          padding: 16px;
          display: flex;
          gap: 12px;
          align-items: center;
          transition: all 0.2s;
        }

        .bot-card:hover {
          background: #23262d;
          border-color: #34373e;
          transform: translateY(-2px);
        }

        .bot-card.offline {
          opacity: 0.5;
        }

        .bot-avatar {
          width: 48px;
          height: 48px;
          border-radius: 50%;
          border: 2px solid #2a2d38;
        }

        .bot-info {
          flex: 1;
        }

        .bot-name {
          color: #ffffff;
          font-family: 'Montserrat', sans-serif;
          font-size: 14px;
          font-weight: 600;
          margin-bottom: 4px;
        }

        .bot-capacity {
          color: #737985;
          font-family: 'Montserrat', sans-serif;
          font-size: 12px;
          margin-bottom: 4px;
        }

        .bot-status {
          color: #737985;
          font-family: 'Montserrat', sans-serif;
          font-size: 11px;
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .dot {
          position: relative;
          width: 8px;
          height: 8px;
          flex-shrink: 0;
        }

        .dot:before {
          content: '';
          position: relative;
          display: block;
          width: 200%;
          height: 200%;
          box-sizing: border-box;
          margin-left: -50%;
          margin-top: -50%;
          border-radius: 50%;
          background-color: #00d828;
          animation: pulse-ring 1.25s cubic-bezier(0.215, 0.61, 0.355, 1)
            infinite;
        }

        .dot:after {
          content: '';
          position: absolute;
          left: 0;
          top: 0;
          display: block;
          width: 100%;
          height: 100%;
          background-color: #00d828;
          border-radius: 50%;
          box-shadow: 0 0 8px rgba(0, 0, 0, 0.3);
          animation: pulse-dot 1.25s
            cubic-bezier(0.455, 0.03, 0.515, 0.955) -0.4s infinite;
        }

        .dot.offline {
          width: 4px;
          height: 4px;
        }

        .dot.offline:before,
        .dot.offline:after {
          background-color: #ef4444;
          animation: none;
          box-shadow: none;
          border-radius: 50%;
        }

        @keyframes pulse-ring {
          0% {
            transform: scale(0.33);
          }
          80%,
          100% {
            opacity: 0;
          }
        }

        @keyframes pulse-dot {
          0% {
            transform: scale(0.8);
          }
          50% {
            transform: scale(1);
          }
          100% {
            transform: scale(0.8);
          }
        }

        /* Queue Position Banner */
        .queue-position-banner {
          display: flex;
          align-items: center;
          gap: 20px;
          padding: 24px;
          margin: 0 20px 20px;
          background: linear-gradient(135deg, #1f2229 0%, #23262d 100%);
          border: 1px solid #2a2d38;
          border-radius: 12px;
          animation: slideIn 0.3s ease;
        }

        @keyframes slideIn {
          from {
            opacity: 0;
            transform: translateY(-10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .queue-icon {
          width: 64px;
          height: 64px;
          border-radius: 12px;
          background: rgba(251, 191, 36, 0.15);
          border: 2px solid #fbbf24;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .queue-icon.processing {
          background: rgba(74, 222, 128, 0.15);
          border-color: #4ade80;
          animation: pulse-border 2s ease-in-out infinite;
        }

        @keyframes pulse-border {
          0%, 100% {
            border-color: #4ade80;
            box-shadow: 0 0 0 0 rgba(74, 222, 128, 0.4);
          }
          50% {
            border-color: #6ee7b7;
            box-shadow: 0 0 0 8px rgba(74, 222, 128, 0);
          }
        }

        .queue-number {
          font-size: 32px;
          font-weight: 800;
          color: #fbbf24;
          font-family: 'Montserrat', sans-serif;
        }

        .spinner {
          width: 32px;
          height: 32px;
          border: 4px solid rgba(74, 222, 128, 0.2);
          border-top-color: #4ade80;
          border-radius: 50%;
          animation: spin 1s linear infinite;
        }

        @keyframes spin {
          to {
            transform: rotate(360deg);
          }
        }

        .queue-info {
          flex: 1;
        }

        .queue-title {
          color: #fbbf24;
          font-family: 'Montserrat', sans-serif;
          font-size: 18px;
          font-weight: 700;
          margin: 0 0 8px;
        }

        .queue-title.processing {
          color: #4ade80;
        }

        .queue-subtitle {
          color: #9aa0c1;
          font-family: 'Montserrat', sans-serif;
          font-size: 14px;
          margin: 0 0 6px;
        }

        .queue-wait {
          color: #737985;
          font-family: 'Montserrat', sans-serif;
          font-size: 12px;
          margin: 0;
        }

        .cancel-queue-btn {
          padding: 12px 24px;
          background: rgba(239, 68, 68, 0.15);
          border: 1px solid #ef4444;
          border-radius: 8px;
          color: #ef4444;
          font-family: 'Montserrat', sans-serif;
          font-size: 13px;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.2s;
        }

        .cancel-queue-btn:hover {
          background: rgba(239, 68, 68, 0.25);
          transform: translateY(-2px);
        }

        /* Deposit Result */
        .deposit-result {
          width: 100%;
          background: #1f2229;
          border: 1px solid #2a2d38;
          border-radius: 12px;
          padding: 20px;
          margin: 0 20px;
        }

        .bot-assignment {
          width: 100%;
        }

        .result-title {
          color: #4ade80;
          font-family: 'Montserrat', sans-serif;
          font-size: 18px;
          font-weight: 700;
          margin-bottom: 15px;
          text-align: center;
        }

        .bot-details {
          display: flex;
          gap: 20px;
          align-items: flex-start;
        }

        .assigned-bot-avatar {
          width: 80px;
          height: 80px;
          border-radius: 50%;
          border: 2px solid #2a2d38;
        }

        .assignment-info {
          flex: 1;
        }

        .bot-name-large {
          color: #fff;
          font-family: 'Montserrat', sans-serif;
          font-size: 16px;
          font-weight: 700;
          margin-bottom: 10px;
        }

        .instructions-title {
          color: var(--primary-color);
          font-family: 'Montserrat', sans-serif;
          font-size: 14px;
          font-weight: 700;
          margin-bottom: 8px;
        }

        .instructions-list {
          color: #ffffff;
          font-family: 'Montserrat', sans-serif;
          font-size: 12px;
          line-height: 1.6;
          margin-left: 20px;
          margin-bottom: 15px;
        }

        .queue-waiting-container {
          width: 100%;
        }

        .queue-position-display {
          display: flex;
          align-items: center;
          gap: 20px;
          background: #2a2d38;
          border-radius: 12px;
          padding: 20px;
          margin: 15px 0;
        }

        .queue-position-large {
          font-size: 48px;
          font-weight: 700;
          color: #ff8c32;
          font-family: 'Montserrat', sans-serif;
          line-height: 1;
        }

        .queue-details {
          flex: 1;
        }

        .queue-text {
          color: #fff;
          font-family: 'Montserrat', sans-serif;
          font-size: 16px;
          font-weight: 600;
          margin: 0 0 5px 0;
        }

        .queue-subtext {
          color: #9ca3af;
          font-family: 'Montserrat', sans-serif;
          font-size: 13px;
          margin: 2px 0;
        }

        .queue-waiting-info {
          background: #2a2d38;
          border-left: 3px solid #ff8c32;
          border-radius: 6px;
          padding: 15px;
          margin: 15px 0;
        }

        .queue-waiting-info p {
          color: #d1d5db;
          font-family: 'Montserrat', sans-serif;
          font-size: 13px;
          margin: 8px 0;
          line-height: 1.5;
        }

        .queue-notice {
          color: #9ca3af;
          font-style: italic;
        }

        .bot-profile-btn {
          display: inline-block;
          background: linear-gradient(90deg, var(--primary-color) 0%, var(--secondary-color) 100%);
          color: #fff;
          font-family: 'Montserrat', sans-serif;
          font-size: 13px;
          font-weight: 700;
          padding: 12px 24px;
          border-radius: 8px;
          text-decoration: none;
          transition: all 0.2s;
          margin-bottom: 10px;
        }

        .bot-profile-btn:hover {
          transform: translateY(-2px);
        }

        .cancel-button {
          width: 100%;
          background: #ef4444;
          color: #fff;
          font-family: 'Montserrat', sans-serif;
          font-size: 13px;
          font-weight: 700;
          padding: 12px 24px;
          border: none;
          border-radius: 8px;
          cursor: pointer;
          transition: all 0.2s;
          margin-top: 15px;
        }

        .cancel-button:hover {
          background: #dc2626;
          transform: translateY(-2px);
        }

        /* Step Indicator */
        .step-indicator {
          display: flex;
          justify-content: center;
          align-items: center;
          margin-bottom: 30px;
          padding: 20px 0;
        }

        .step {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 8px;
        }

        .step-number {
          width: 40px;
          height: 40px;
          border-radius: 8px;
          background: #1f2229;
          border: 1px solid #2a2d38;
          color: #737985;
          display: flex;
          align-items: center;
          justify-content: center;
          font-family: 'Montserrat', sans-serif;
          font-size: 14px;
          font-weight: 600;
          transition: all 0.3s;
        }

        .step.active .step-number {
          background: var(--primary-color);
          border-color: var(--primary-color);
          color: #fff;
        }

        .step.complete .step-number {
          background: #4ade80;
          border-color: #4ade80;
          color: #fff;
        }

        .step-label {
          color: #737985;
          font-family: 'Montserrat', sans-serif;
          font-size: 11px;
          font-weight: 600;
          text-align: center;
          max-width: 100px;
        }

        .step.active .step-label {
          color: #fff;
          font-weight: 700;
        }

        .step-connector {
          width: 80px;
          height: 2px;
          background: #2a2d38;
          margin: 0 10px;
          margin-bottom: 32px;
          transition: all 0.3s;
        }

        .step-connector.active {
          background: #4ade80;
        }

        /* Warning Banner */
        .warning-banner {
          background: rgba(239, 68, 68, 0.15);
          border: 2px solid #ef4444;
          border-radius: 8px;
          padding: 16px;
          margin-bottom: 16px;
          animation: pulse 2s ease-in-out infinite;
        }

        @keyframes pulse {
          0%, 100% {
            border-color: #ef4444;
            box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.4);
          }
          50% {
            border-color: #ff6b6b;
            box-shadow: 0 0 0 4px rgba(239, 68, 68, 0.2);
          }
        }

        .warning-text {
          color: #ef4444;
          font-family: 'Montserrat', sans-serif;
          font-size: 14px;
          font-weight: 800;
          text-align: center;
          margin: 0;
          letter-spacing: 0.5px;
          text-transform: uppercase;
        }

        /* Action Buttons */
        .confirm-btn,
        .new-deposit-btn {
          width: 100%;
          background: #08b326
          color: #fff;
          font-family: 'Montserrat', sans-serif;
          font-size: 14px;
          font-weight: 700;
          padding: 15px;
          border: none;
          border-radius: 8px;
          cursor: pointer;
          transition: all 0.2s;
          margin-top: 10px;
        }

        .confirm-btn:hover:not(:disabled),
        .new-deposit-btn:hover {
          transform: translateY(-2px);
        }

        .confirm-btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .waiting-message {
          color: #fbbf24;
          font-family: 'Montserrat', sans-serif;
          font-size: 13px;
          font-weight: 700;
          text-align: center;
          margin-top: 15px;
          padding: 12px;
          background: rgba(251, 191, 36, 0.1);
          border: 1px solid rgba(251, 191, 36, 0.3);
          border-radius: 6px;
        }

        .waiting-notice {
          margin-top: 20px;
          padding: 20px;
          background: #1f2229;
          border: 1px solid #2a2d38;
          border-radius: 8px;
          text-align: center;
        }

        .waiting-title {
          color: var(--primary-color);
          font-family: 'Montserrat', sans-serif;
          font-size: 14px;
          font-weight: 700;
          margin-bottom: 8px;
        }

        .waiting-subtitle {
          color: #737985;
          font-family: 'Montserrat', sans-serif;
          font-size: 12px;
          line-height: 1.5;
        }

        .complete-message {
          color: #ffffff;
          font-family: 'Montserrat', sans-serif;
          font-size: 13px;
          line-height: 1.6;
          margin-bottom: 15px;
        }

        .deposit-stats {
          color: #737985;
          font-family: 'Montserrat', sans-serif;
          font-size: 12px;
          margin-top: 10px;
        }

        .queue-notice {
          background: rgba(251, 191, 36, 0.1);
          border: 1px solid rgba(251, 191, 36, 0.3);
          border-radius: 6px;
          padding: 15px;
          text-align: center;
          margin-top: 15px;
        }

        .queue-notice p {
          color: #fbbf24;
          font-family: 'Montserrat', sans-serif;
          font-size: 13px;
          font-weight: 700;
        }

        .queue-text {
          color: #9aa0c1 !important;
          font-size: 11px !important;
          font-weight: 500 !important;
          margin-top: 5px;
        }

        /* Search */
        .search-section {
          width: 100%;
          display: flex;
          gap: 15px;
          align-items: center;
          padding: 0 20px;
        }

        .search-input {
          flex: 1;
          background: #1f2229;
          border: 1px solid #2a2d38;
          border-radius: 8px;
          padding: 12px 16px;
          color: #ffffff;
          font-family: 'Montserrat', sans-serif;
          font-size: 14px;
          outline: none;
          transition: all 0.2s;
        }

        .search-input:focus {
          border-color: #34373e;
          background: #23262d;
        }

        .search-input::placeholder {
          color: #737985;
        }

        .selected-count {
          color: #ffffff;
          font-family: 'Montserrat', sans-serif;
          font-size: 13px;
          font-weight: 600;
          white-space: nowrap;
          padding: 12px 16px;
          background: #1f2229;
          border: 1px solid #2a2d38;
          border-radius: 8px;
        }

        /* Inventory Grid */
        .inventory-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
          gap: 12px;
          width: 100%;
          padding: 20px;
        }

        .item-card {
          background: #1f2229;
          border: 1px solid #2a2d38;
          border-radius: 8px;
          padding: 14px;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 8px;
          cursor: pointer;
          transition: all 0.2s;
          position: relative;
        }

        .item-card:hover {
          background: #23262d;
          border-color: #34373e;
          transform: translateY(-2px);
        }

        .item-card.selected {
          border-color: var(--primary-color);
          background: rgba(var(--primary-color-rgb), 0.15);
        }

        .item-image {
          width: 80px;
          height: 80px;
          object-fit: contain;
          border-radius: 6px;
        }

        .item-name {
          color: #ffffff;
          font-family: 'Montserrat', sans-serif;
          font-size: 11px;
          font-weight: 600;
          text-align: center;
          line-height: 1.3;
        }

        .item-value {
          color: #de5519;
          font-family: 'Montserrat', sans-serif;
          font-size: 12px;
          font-weight: 700;
        }

        .selected-badge {
          position: absolute;
          top: 8px;
          right: 8px;
          background: #4ade80;
          color: #fff;
          width: 24px;
          height: 24px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 14px;
          font-weight: 700;
        }

        .no-items {
          width: 100%;
          padding: 40px;
          text-align: center;
          color: #9aa0c1;
          font-family: 'Montserrat', sans-serif;
          font-size: 14px;
        }

        /* Selected Items Section */
        .selected-items-section {
          width: 100%;
          background: #1f2229;
          border: 1px solid #2a2d38;
          border-radius: 12px;
          padding: 16px 20px;
          margin: 0 20px;
        }

        .selected-items-list {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
          margin-top: 10px;
        }

        .selected-item-chip {
          display: flex;
          align-items: center;
          gap: 10px;
          background: #23262d;
          border-radius: 8px;
          padding: 10px 14px;
          transition: all 0.2s;
        }

        .selected-item-chip:hover {
          background: #2a2d38;
        }

        .chip-image {
          width: 40px;
          height: 40px;
          object-fit: contain;
          border-radius: 6px;
        }

        .chip-info {
          display: flex;
          flex-direction: column;
          gap: 3px;
        }

        .chip-name {
          color: #ffffff;
          font-family: 'Montserrat', sans-serif;
          font-size: 12px;
          font-weight: 600;
          margin: 0;
        }

        .chip-value {
          color: #de5519;
          font-family: 'Montserrat', sans-serif;
          font-size: 11px;
          font-weight: 700;
          margin: 0;
        }

        .chip-remove {
          background: none;
          border: none;
          color: #ef4444;
          cursor: pointer;
          font-size: 16px;
          padding: 0 4px;
          margin-left: 8px;
          transition: color 0.2s;
        }

        .chip-remove:hover {
          color: #ff6b6b;
        }

        /* Rules Confirmation Modal */
        .rules-modal {
          background: #191c25;
          border: 1px solid #2a2d38;
          border-radius: 12px;
          width: 90%;
          max-width: 550px;
          max-height: 80vh;
          overflow-y: auto;
          padding: 24px;
          animation: slideUp 0.3s cubic-bezier(0.25, 0.46, 0.45, 0.94);
          box-shadow: 0 20px 40px rgba(0, 0, 0, 0.5);
        }

        .rules-intro {
          color: #737985;
          font-family: 'Montserrat', sans-serif;
          font-size: 13px;
          margin: 0 0 12px 0;
          line-height: 1.5;
        }

        .rules-warning {
          background: rgba(222, 85, 25, 0.1);
          border: 1px solid rgba(222, 85, 25, 0.3);
          border-radius: 8px;
          padding: 12px 16px;
          margin-bottom: 20px;
          color: #de5519;
          font-family: 'Montserrat', sans-serif;
          font-size: 13px;
          line-height: 1.6;
        }

        .rules-warning strong {
          color: #ff6b35;
          font-weight: 700;
          font-size: 14px;
        }

        .rules-list {
          display: flex;
          flex-direction: column;
          gap: 12px;
          margin-bottom: 24px;
        }

        .rule-item {
          display: flex;
          gap: 14px;
          padding: 16px;
          background: #1f2229;
          border: 1px solid #2a2d38;
          border-radius: 8px;
          transition: all 0.2s;
        }

        .rule-item:hover {
          background: #23262d;
          border-color: #34373e;
        }

        .rule-number {
          width: 28px;
          height: 28px;
          border-radius: 6px;
          background: #2a2d38;
          color: #ffffff;
          display: flex;
          align-items: center;
          justify-content: center;
          font-family: 'Montserrat', sans-serif;
          font-size: 13px;
          font-weight: 700;
          flex-shrink: 0;
        }

        .rule-content {
          flex: 1;
        }

        .rule-title {
          color: #ffffff;
          font-family: 'Montserrat', sans-serif;
          font-size: 13px;
          font-weight: 700;
          margin-bottom: 4px;
        }

        .rule-desc {
          color: #737985;
          font-family: 'Montserrat', sans-serif;
          font-size: 12px;
          margin: 0;
        }

        .rules-actions {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .rules-checkbox {
          display: flex;
          align-items: center;
          gap: 10px;
          cursor: pointer;
          user-select: none;
          justify-content: center;
          color: #a8adb8;
          font-size: 13px;
          font-family: 'Montserrat', sans-serif;
          transition: color 0.2s;
        }

        .rules-checkbox input[type="checkbox"] {
          appearance: none;
          -webkit-appearance: none;
          width: 19px;
          height: 19px;
          background: #22252d;
          border: 1px solid #34373e;
          border-radius: 3px;
          cursor: pointer;
          position: relative;
          transition: all 0.3s;
          flex-shrink: 0;
        }

        .rules-checkbox input[type="checkbox"]:checked {
          background: rgba(34, 197, 94, 0.15);
          border: 1px solid #22c55e;
        }

        .rules-checkbox input[type="checkbox"]:checked::after {
          content: '';
          position: absolute;
          left: 50%;
          top: 50%;
          transform: translate(-50%, -50%);
          width: 9px;
          height: 7px;
          background-image: url("data:image/svg+xml,%3Csvg width='9' height='7' viewBox='0 0 9 7' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M3.44629 6.86513C3.36035 6.95167 3.24317 7 3.12139 7C2.99962 7 2.88244 6.95167 2.7965 6.86513L0.201966 4.26582C-0.0673219 3.99609 -0.0673219 3.5588 0.201966 3.28953L0.526857 2.9641C0.796145 2.69436 1.23224 2.69436 1.50153 2.9641L3.12139 4.58665L7.49847 0.202302C7.76776 -0.0674338 8.20431 -0.0674338 8.47314 0.202302L8.79803 0.527733C9.06732 0.797469 9.06732 1.23475 8.79803 1.50403L3.44629 6.86513Z' fill='%2322c55e'/%3E%3C/svg%3E");
          background-repeat: no-repeat;
          background-position: center;
        }

        .rules-checkbox:hover {
          color: #ffffff;
        }

        .rules-confirm-btn {
          width: 100%;
          padding: 14px;
          background: linear-gradient(90deg, #de5519 0%, #ff6b35 100%);
          border: none;
          border-radius: 8px;
          color: #ffffff;
          font-family: 'Montserrat', sans-serif;
          font-size: 13px;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.2s;
        }

        .rules-confirm-btn:hover:not(:disabled) {
          transform: translateY(-2px);
        }

        .rules-confirm-btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
          background: #2a2d38;
        }

        .mutation-modal-backdrop {
          position: fixed;
          top: 0;
          left: 0;
          width: 100vw;
          height: 100vh;
          background: rgba(0, 0, 0, 0.6);
          backdrop-filter: blur(8px);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 2000;
          animation: fadeIn 0.2s ease;
        }

        @keyframes fadeIn {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }

        .mutation-modal {
          background: #191c25;
          border: 1px solid #2a2d38;
          border-radius: 12px;
          width: 90%;
          max-width: 600px;
          max-height: 80vh;
          overflow-y: auto;
          padding: 24px;
          animation: slideUp 0.3s cubic-bezier(0.25, 0.46, 0.45, 0.94);
          box-shadow: 0 20px 40px rgba(0, 0, 0, 0.5);
        }

        @keyframes slideUp {
          from {
            transform: translateY(20px);
            opacity: 0;
          }
          to {
            transform: translateY(0);
            opacity: 1;
          }
        }

        .mutation-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 20px;
        }

        .mutation-title {
          color: #fff;
          font-family: 'Montserrat', sans-serif;
          font-size: 18px;
          font-weight: 700;
          margin: 0;
        }

        .mutation-close {
          background: none;
          border: none;
          color: #737985;
          cursor: pointer;
          font-size: 20px;
          padding: 4px 8px;
          transition: all 0.2s;
          border-radius: 6px;
        }

        .mutation-close:hover {
          color: #ffffff;
          background: rgba(154, 160, 193, 0.1);
        }

        .mutation-item-preview {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 10px;
          background: #1f2229;
          border: 1px solid #2a2d38;
          border-radius: 12px;
          padding: 24px;
          margin-bottom: 24px;
        }

        .mutation-preview-image {
          width: 100px;
          height: 100px;
          object-fit: contain;
          border-radius: 8px;
        }

        .mutation-preview-name {
          color: #ffffff;
          font-family: 'Montserrat', sans-serif;
          font-size: 16px;
          font-weight: 700;
          margin: 0;
        }

        .mutation-preview-value {
          color: #de5519;
          font-family: 'Montserrat', sans-serif;
          font-size: 14px;
          font-weight: 700;
          margin: 0;
        }

        .mutation-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(110px, 1fr));
          gap: 12px;
        }

        .mutation-option {
          background: #1f2229;
          border: 1px solid #2a2d38;
          border-radius: 8px;
          padding: 16px;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 8px;
          cursor: pointer;
          transition: all 0.2s;
        }

        .mutation-option:hover {
          background: #23262d;
          border-color: #34373e;
          transform: translateY(-2px);
        }

        .mutation-name {
          color: #ffffff;
          font-family: 'Montserrat', sans-serif;
          font-size: 13px;
          font-weight: 700;
          margin: 0;
        }

        .mutation-multiplier {
          color: #fbbf24;
          font-family: 'Montserrat', sans-serif;
          font-size: 12px;
          font-weight: 600;
          margin: 0;
        }

        .mutation-result-value {
          color: #de5519;
          font-family: 'Montserrat', sans-serif;
          font-size: 12px;
          font-weight: 700;
          margin: 0;
        }

        .terms-checkbox-container {
          width: calc(100% - 40px);
          max-width: 400px;
          margin: 24px auto 8px auto;
          padding: 16px;
          background: #1f2229;
          border: 1px solid #2a2d38;
          border-radius: 8px;
        }

        .terms-checkbox-label {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          cursor: pointer;
        }

        .terms-checkbox {
          margin-top: 2px;
          width: 18px;
          height: 18px;
          cursor: pointer;
          flex-shrink: 0;
          accent-color: #ff8c32;
        }

        .terms-text {
          color: #b8bcc8;
          font-family: 'Montserrat', sans-serif;
          font-size: 13px;
          line-height: 1.5;
        }

        .terms-text a {
          color: #ff8c32;
          text-decoration: none;
          font-weight: 600;
          transition: color 0.2s;
        }

        .terms-text a:hover {
          color: #ffa355;
          text-decoration: underline;
        }

        .deposit-btn {
          width: calc(100% - 40px);
          max-width: 400px;
          margin: 20px auto;
          background: linear-gradient(90deg, #de5519 0%, #ff6b35 100%);
          color: #ffffff;
          font-family: 'Montserrat', sans-serif;
          font-size: 15px;
          font-weight: 700;
          padding: 16px;
          border: none;
          border-radius: 8px;
          cursor: pointer;
          transition: all 0.2s;
        }

        .deposit-btn:hover:not(:disabled) {
          transform: translateY(-2px);
        }

        .deposit-btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        @media (max-width: 768px) {
          .deposit-info-banner {
            flex-direction: column;
            gap: 16px;
            text-align: center;
          }

          .banner-left {
            flex-direction: column;
          }

          .deposit-limit-badge {
            width: 100%;
          }

          .bots-grid {
            grid-template-columns: 1fr;
          }

          .inventory-grid {
            grid-template-columns: repeat(auto-fill, minmax(90px, 1fr));
            gap: 10px;
            padding: 15px;
          }

          .item-card {
            padding: 10px;
          }

          .item-image {
            width: 60px;
            height: 60px;
          }

          .item-name {
            font-size: 10px;
          }

          .item-value {
            font-size: 11px;
          }

          .search-section {
            flex-direction: column;
            padding: 0 15px;
          }

          .selected-count {
            width: 100%;
            text-align: center;
          }

          .bot-details {
            flex-direction: column;
            align-items: center;
            text-align: center;
          }

          .instructions-list {
            text-align: left;
          }

          .mutation-modal {
            width: 95%;
            padding: 20px;
          }

          .mutation-grid {
            grid-template-columns: repeat(auto-fill, minmax(90px, 1fr));
            gap: 10px;
          }

          .step-indicator {
            flex-wrap: wrap;
          }

          .step-connector {
            width: 40px;
          }

          .deposit-btn {
            width: calc(100% - 30px);
            margin: 15px;
          }
        }

        .ambience-text {
          color: #0077db;
        }
      `}</style>
    </>
  );
}

export default SABDeposit;
