import {
  createResource,
  createSignal,
  createEffect,
  For,
  Show,
  onMount,
  onCleanup,
} from 'solid-js';
import { useSearchParams } from '@solidjs/router';
import { getCents } from '../../util/balance';
import { useUser } from '../../contexts/usercontextprovider';
import { authedAPI, createNotification } from '../../util/api';
import SquareItem from '../Items/squareitem';
import Loader from '../Loader/loader';
import { useWebsocket } from '../../contexts/socketprovider';

function WithdrawModalOld(props) {
  const [items, { mutate }] = createResource(
    () => props?.refetch?.toString(),
    fetchInventory
  );
  const [selectedItems, setSelectedItems] = createSignal([]);
  const [user] = useUser();
  const [searchParams, setSearchParams] = useSearchParams();
  const [searchQuery, setSearchQuery] = createSignal('');
  const [isSubmitting, setIsSubmitting] = createSignal(false);

  // Withdrawal tracking
  const [activeWithdrawal, setActiveWithdrawal] = createSignal(null);
  const [withdrawalStep, setWithdrawalStep] = createSignal(0); // 0=none, 1=preparing, 2=ready, 3=collecting, 4=completed, -1=failed
  const [withdrawalStatus, setWithdrawalStatus] = createSignal('');
  const [withdrawalError, setWithdrawalError] = createSignal('');
  const [isCreatingWithdrawal, setIsCreatingWithdrawal] = createSignal(false);
  const [socket] = useWebsocket();
  const [showRulesConfirm, setShowRulesConfirm] = createSignal(false);
  const [countdown, setCountdown] = createSignal(10);
  const [estimatedWait, setEstimatedWait] = createSignal(0);
  const [dontShowWithdrawRules, setDontShowWithdrawRules] = createSignal(false);

  // Calculate estimated wait time based on item count and status
  const calculateEstimatedWait = (status, itemCount) => {
    if (!itemCount) itemCount = 1;

    switch (status) {
      case 'pending':
        return 30; // Fixed time for initial queue
      case 'queued':
        return 60; // Fixed time for bot assignment
      case 'processing':
      case 'preparing':
      case 'busy':
        return 60 + itemCount * 5; // Base 60s + 5s per item
      case 'collecting':
        return 60 + itemCount * 20; // Base 60s + 20s per item (main bottleneck)
      default:
        return 0;
    }
  };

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

  // Check for active withdrawal periodically while modal is open
  createEffect(() => {
    const interval = setInterval(() => {
      if (
        !activeWithdrawal() ||
        [
          'pending',
          'queued',
          'processing',
          'preparing',
          'busy',
          'collecting',
          'ready',
          'ready_for_user',
          'user_collecting',
        ].includes(activeWithdrawal()?.status)
      ) {
        checkActiveWithdrawal();
      }
    }, 5000); // Check every 5 seconds

    onCleanup(() => clearInterval(interval));
  });

  // Listen for socket events to update withdrawal status in real-time
  createEffect(() => {
    const sock = socket();
    if (!sock) return;

    const handleWithdrawalStatus = (data) => {
      // If this is for our active withdrawal, immediately update UI
      if (activeWithdrawal() && data.withdrawalId === activeWithdrawal().id) {
        setActiveWithdrawal({
          ...activeWithdrawal(),
          status: data.status,
          errorMessage: data.errorMessage,
        });

        // Update step and status message
        if (data.status === 'pending') {
          setWithdrawalStep(0);
          setWithdrawalStatus('Queuing your withdrawal...');
          setEstimatedWait(
            calculateEstimatedWait('pending', activeWithdrawal()?.itemCount)
          );
        } else if (data.status === 'queued') {
          setWithdrawalStep(1);
          setWithdrawalStatus('Waiting for bot assignment...');
          setEstimatedWait(
            calculateEstimatedWait('queued', activeWithdrawal()?.itemCount)
          );
        } else if (['processing', 'preparing', 'busy'].includes(data.status)) {
          setWithdrawalStep(1);
          setWithdrawalStatus('Preparing your withdrawal...');
          setEstimatedWait(
            calculateEstimatedWait('preparing', activeWithdrawal()?.itemCount)
          );
        } else if (data.status === 'collecting') {
          setWithdrawalStep(1);
          setWithdrawalStatus('Collecting items from storage bots...');
          setEstimatedWait(
            calculateEstimatedWait('collecting', activeWithdrawal()?.itemCount)
          );
        } else if (['ready', 'ready_for_user'].includes(data.status)) {
          setWithdrawalStep(2);
          setWithdrawalStatus('Ready! Send friend request to the bot');
        } else if (data.status === 'user_collecting') {
          setWithdrawalStep(3);
          setWithdrawalStatus('Join the bot and collect your items!');
        } else if (data.status === 'completed') {
          setWithdrawalStep(4);
          setWithdrawalStatus('Withdrawal completed successfully!');
        } else if (data.status === 'failed') {
          setWithdrawalStep(-1);
          setWithdrawalStatus('Withdrawal failed');
          setWithdrawalError(data.errorMessage || 'An unknown error occurred');
        } else if (data.status === 'cancelled') {
          resetWithdrawal();
        }
      }
    };

    sock.on('withdrawal:status', handleWithdrawalStatus);

    onCleanup(() => {
      sock.off('withdrawal:status', handleWithdrawalStatus);
    });
  });

  // Fetch active withdrawal on mount
  onMount(() => {
    checkActiveWithdrawal();
  });

  async function checkActiveWithdrawal() {
    try {
      const res = await authedAPI('/trading/withdrawal-bot/active', 'GET');
      if (res.success && res.withdrawal) {
        setActiveWithdrawal(res.withdrawal);
        // Set appropriate step based on status
        const status = res.withdrawal.status;
        if (status === 'pending')
          setWithdrawalStep(0); // Initial queue
        else if (status === 'queued') setWithdrawalStep(1);
        else if (['processing', 'preparing', 'busy'].includes(status))
          setWithdrawalStep(1);
        else if (status === 'collecting') setWithdrawalStep(1);
        else if (['ready', 'ready_for_user'].includes(status))
          setWithdrawalStep(2);
        else if (status === 'user_collecting') setWithdrawalStep(3);
        else if (status === 'completed') setWithdrawalStep(4);
        else if (status === 'failed') setWithdrawalStep(-1);

        // Set status message
        if (status === 'pending') {
          setWithdrawalStatus('Queuing your withdrawal...');
          setEstimatedWait(
            calculateEstimatedWait('pending', res.withdrawal.itemCount)
          );
        } else if (status === 'queued') {
          setWithdrawalStatus('Waiting for bot assignment...');
          setEstimatedWait(
            calculateEstimatedWait('queued', res.withdrawal.itemCount)
          );
        } else if (['processing', 'preparing', 'busy'].includes(status)) {
          setWithdrawalStatus('Preparing your withdrawal...');
          setEstimatedWait(
            calculateEstimatedWait('preparing', res.withdrawal.itemCount)
          );
        } else if (status === 'collecting') {
          setWithdrawalStatus('Collecting items from storage bots...');
          setEstimatedWait(
            calculateEstimatedWait('collecting', res.withdrawal.itemCount)
          );
        } else if (status === 'ready' || status === 'ready_for_user') {
          setWithdrawalStatus('Ready! Send friend request to the bot');
        } else if (status === 'user_collecting') {
          setWithdrawalStatus('Join the bot and collect your items!');
        } else if (status === 'completed') {
          setWithdrawalStatus('Withdrawal completed successfully!');
        } else if (status === 'failed') {
          setWithdrawalStatus('Withdrawal failed');
          setWithdrawalError(
            res.withdrawal.errorMessage || 'An unknown error occurred'
          );
        }
      }
    } catch (e) {
      console.error('[WITHDRAWAL] Failed to check active withdrawal:', e);
    }
  }

  function resetWithdrawal() {
    setActiveWithdrawal(null);
    setWithdrawalStep(0);
    setWithdrawalStatus('');
    setWithdrawalError('');
    setSelectedItems([]);
    setIsCreatingWithdrawal(false);
    fetchInventory();
  }

  async function fetchInventory() {
    try {
      let res = await authedAPI('/user/inventory', 'GET', null);
      if (!res || !Array.isArray(res)) return mutate(null);

      // Filter out locked items
      let filteredRes = res.filter((item) => !item.locked);

      if (props?.bot) {
        filteredRes = filteredRes.filter(
          (item) => item.botId === props.bot.robloxId
        );
      }

      return mutate(filteredRes);
    } catch (e) {
      return mutate([]);
    }
  }

  function toggleItemSelection(item) {
    setSelectedItems((prev) => {
      const isSelected = prev.some((i) => i.itemId === item.itemId);
      if (isSelected) {
        return prev.filter((i) => i.itemId !== item.itemId);
      } else {
        if (prev.length >= 10) {
          createNotification('error', 'You can only select up to 10 items');
          return prev;
        }
        return [...prev, item];
      }
    });
  }

  const filteredItems = () => {
    const query = searchQuery().toLowerCase();
    return items()
      ?.filter((item) => item.name.toLowerCase().includes(query))
      .sort((a, b) => b.value - a.value);
  };

  const calculateTotalValue = () => {
    return selectedItems().reduce((total, item) => total + item.value, 0);
  };

  const isLoading = () =>
    items.loading || items() === null || !items() || !items;

  const hasActiveWithdrawal = () =>
    activeWithdrawal() !== null || isCreatingWithdrawal();

  async function handleWithdrawRequest() {
    if (selectedItems().length === 0) {
      return createNotification('error', 'Please select at least 1 item');
    }

    if (selectedItems().length > 10) {
      return createNotification(
        'error',
        'You can only withdraw up to 10 items at a time'
      );
    }

    // Check if user has disabled the rules modal
    const hideWithdrawRules =
      localStorage.getItem('hideWithdrawRules') === 'true';
    if (hideWithdrawRules) {
      confirmWithdrawal();
    } else {
      setShowRulesConfirm(true);
    }
  }

  async function confirmWithdrawal() {
    // Save preference if checkbox is checked
    if (dontShowWithdrawRules()) {
      localStorage.setItem('hideWithdrawRules', 'true');
    }
    setShowRulesConfirm(false);
    setIsSubmitting(true);
    setIsCreatingWithdrawal(true);

    try {
      const userItemIds = selectedItems().map((item) => item.itemId);

      let res = await authedAPI(
        '/trading/withdraw/queue',
        'POST',
        JSON.stringify({ userItemIds }),
        true
      );

      if (res.success) {
        createNotification(
          'success',
          `Withdrawal request #${res.withdrawalId} created!`
        );
        const itemCount = res.itemCount || selectedItems().length;
        setActiveWithdrawal(
          res.withdrawal || {
            id: res.withdrawalId,
            status: res.status || 'pending',
            itemCount: itemCount,
            totalValue: res.totalValue || calculateTotalValue(),
          }
        );
        setWithdrawalStep(1);
        setWithdrawalStatus('Waiting for bot assignment...');
        setEstimatedWait(calculateEstimatedWait('queued', itemCount));
        setSelectedItems([]);
        fetchInventory();
      } else {
        createNotification(
          'error',
          res.message || 'Failed to create withdrawal'
        );
      }
    } catch (e) {
      createNotification('error', 'Failed to create withdrawal request');
    } finally {
      setIsSubmitting(false);
      setIsCreatingWithdrawal(false);
    }
  }

  async function handleCancelWithdrawal() {
    if (!activeWithdrawal()) return;

    try {
      const res = await authedAPI(
        `/trading/withdraw/cancel/${activeWithdrawal().id}`,
        'POST',
        null,
        true
      );

      if (res.success) {
        createNotification(
          'success',
          'Withdrawal cancelled. Your items have been returned.'
        );
        resetWithdrawal();
        fetchInventory();
      } else {
        createNotification(
          'error',
          res.message || 'Failed to cancel withdrawal'
        );
      }
    } catch (e) {
      createNotification('error', 'Failed to cancel withdrawal');
    }
  }

  async function handleConfirmFriend() {
    if (!activeWithdrawal()) return;

    try {
      const res = await authedAPI(
        `/trading/withdraw/confirm-friend-request/${activeWithdrawal().id}`,
        'POST',
        null,
        true
      );

      if (res.success) {
        createNotification(
          'success',
          'Friend request confirmed! You can now join the bot.'
        );
        setActiveWithdrawal({
          ...activeWithdrawal(),
          status: 'user_collecting',
        });
        setWithdrawalStatus('Join the bot and collect your items!');
        setWithdrawalStep(3);
      } else {
        createNotification(
          'error',
          res.message || 'Failed to confirm friend request'
        );
      }
    } catch (e) {
      createNotification('error', 'Failed to confirm friend request');
    }
  }

  fetchInventory();

  return (
    <>
      <div class="modal fadein" onClick={() => props.close()}>
        <div class="withdraw-modal" onClick={(e) => e.stopPropagation()}>
          <div class="header">
            <p class="title">Withdraw Items (OLD - AUTOMATED)</p>
            <button class="close" onClick={() => props.close()}>
              ✕
            </button>
          </div>

          <div class="body">
            {/* Active Withdrawal Status */}
            <Show when={hasActiveWithdrawal()}>
              <div class="deposit-result">
                <p class="warning-text">
                  This is the OLD automated withdrawal system. Use the new
                  Discord ticket system instead.
                </p>
              </div>
            </Show>

            {/* Item Selection (only when no active withdrawal) */}
            <Show when={!hasActiveWithdrawal()}>
              <p class="warning-text">
                This is the OLD automated withdrawal system. Please use the new
                Discord ticket withdrawal system.
              </p>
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
          background: rgba(0, 0, 0, 0.6);
          backdrop-filter: blur(2px);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1000;
        }

        .withdraw-modal {
          max-width: 900px;
          width: 90%;
          background: #191c25;
          border: 1px solid #34373e;
          border-radius: 12px;
          overflow: hidden;
        }

        .header {
          padding: 24px;
          border-bottom: 1px solid #2a2d38;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .title {
          color: #fff;
          font-size: 18px;
          font-weight: 600;
          margin: 0;
        }

        .close {
          background: none;
          border: none;
          color: #737985;
          cursor: pointer;
          font-size: 20px;
        }

        .body {
          padding: 24px;
        }

        .warning-text {
          color: #fbbf24;
          text-align: center;
          padding: 40px;
          font-size: 16px;
        }
      `}</style>
    </>
  );
}

export default WithdrawModalOld;
