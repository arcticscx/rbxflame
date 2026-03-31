import { createSignal, Show, For } from 'solid-js';
import { useUser } from '../../../contexts/usercontextprovider';
import { authedAPI, createNotification } from '../../../util/api';
import styles from './tradedetailsmodal.module.css';

function TradeDetailsModal(props) {
  const [user] = useUser();
  const [loading, setLoading] = createSignal(false);
  const [error, setError] = createSignal('');

  const trade = () => props.trade;

  const creatorItems = () =>
    trade()?.items?.filter((item) => item.side === 'creator') || [];
  const targetItems = () =>
    trade()?.items?.filter((item) => item.side === 'target') || [];

  const canAccept = () => {
    const t = trade();
    if (!t || !user()) return false;
    if (t.status !== 'pending') return false;
    if (t.creatorUserId === user().id) return false;
    if (t.targetUserId && t.targetUserId !== user().id) return false;
    return true;
  };

  const canCancel = () => {
    const t = trade();
    if (!t || !user()) return false;
    if (t.status !== 'pending') return false;
    if (t.creatorUserId !== user().id) return false;
    return true;
  };

  const canDecline = () => {
    const t = trade();
    if (!t || !user()) return false;
    if (t.status !== 'pending') return false;
    if (t.creatorUserId === user().id) return false;
    if (t.targetUserId && t.targetUserId !== user().id) return false;
    return true;
  };

  const handleAccept = async () => {
    setError('');
    setLoading(true);

    try {
      const data = await authedAPI(
        `/trading/trades/${trade().id}/accept`,
        'POST',
        JSON.stringify({ selectedItems: [] }),
        true
      );

      if (data && data.success) {
        createNotification('success', 'Trade accepted successfully!');
        props.onUpdate?.();
        props.onClose();
      } else {
        setError(data?.error || 'Failed to accept trade');
      }
    } catch (error) {
      setError('Network error');
      console.error('Error accepting trade:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDecline = async () => {
    setLoading(true);

    try {
      const data = await authedAPI(
        `/api/trading/trades/${trade().id}/decline`,
        'POST',
        null,
        true
      );

      if (data && data.success) {
        createNotification('success', 'Trade declined');
        props.onUpdate?.();
        props.onClose();
      }
    } catch (error) {
      console.error('Error declining trade:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = async () => {
    setLoading(true);

    try {
      const data = await authedAPI(
        `/trading/trades/${trade().id}/cancel`,
        'POST',
        null,
        true
      );

      if (data && data.success) {
        createNotification('success', 'Trade cancelled');
        props.onUpdate?.();
        props.onClose();
      }
    } catch (error) {
      console.error('Error cancelling trade:', error);
    } finally {
      setLoading(false);
    }
  };

  const getTotalValue = (items) => {
    return items.reduce((sum, item) => sum + parseInt(item.itemValue || 0), 0);
  };

  return (
    <div class={styles.modalOverlay} onClick={props.onClose}>
      <div class={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div class={styles.modalHeader}>
          <h2>Trade Details</h2>
          <button class={styles.closeButton} onClick={props.onClose}>
            ×
          </button>
        </div>

        <Show when={error()}>
          <div class={styles.error}>{error()}</div>
        </Show>

        <div class={styles.tradeInfo}>
          <div class={styles.creatorSection}>
            <img
              src={`${import.meta.env.VITE_SERVER_URL}/user/${
                trade()?.creatorUserId
              }/img`}
              alt={trade()?.creatorUsername}
              class={styles.creatorAvatar}
            />
            <div class={styles.creatorDetails}>
              <div class={styles.creatorName}>{trade()?.creatorUsername}</div>
              <div class={styles.creatorLabel}>Trade Creator</div>
            </div>
          </div>

          <div class={styles.tradeMetadata}>
            <div class={styles.metaItem}>
              <span class={styles.metaLabel}>Status</span>
              <span
                class={`${styles.metaValue} ${styles[`status${trade()?.status?.charAt(0).toUpperCase()}${trade()?.status?.slice(1)}`]}`}
              >
                {trade()?.status?.toUpperCase()}
              </span>
            </div>
            <div class={styles.metaItem}>
              <span class={styles.metaLabel}>Created</span>
              <span class={styles.metaValue}>
                {new Date(trade()?.createdAt).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            </div>
          </div>

          <Show when={trade()?.message}>
            <div class={styles.messageBox}>{trade()?.message}</div>
          </Show>
        </div>

        <div class={styles.tradeContent}>
          <div class={styles.tradeSection}>
            <h3>Offering ({creatorItems().length} items)</h3>
            <div class={styles.itemsContainer}>
              <For each={creatorItems()}>
                {(item) => {
                  const count = creatorItems().filter(
                    (i) => i.itemName === item.itemName
                  ).length;
                  const isFirst =
                    creatorItems().findIndex(
                      (i) => i.itemName === item.itemName
                    ) === creatorItems().findIndex((i) => i === item);
                  return (
                    <Show when={isFirst}>
                      <div class={styles.itemCard}>
                        <Show when={count > 1}>
                          <div class={styles.quantityBadge}>x{count}</div>
                        </Show>
                        <img src={item.itemImage} alt={item.itemName} />
                        <div class={styles.itemInfo}>
                          <div class={styles.itemName}>{item.itemName}</div>
                          <div class={styles.itemValue}>
                            {parseInt(item.itemValue).toLocaleString()}
                          </div>
                        </div>
                      </div>
                    </Show>
                  );
                }}
              </For>
            </div>
            <div class={styles.totalValue}>
              {getTotalValue(creatorItems()).toLocaleString()} value
            </div>
          </div>

          <div class={styles.tradeSection}>
            <h3>Requesting ({targetItems().length} items)</h3>
            <div class={styles.itemsContainer}>
              <For each={targetItems()}>
                {(item) => {
                  const count = targetItems().filter(
                    (i) => i.itemName === item.itemName
                  ).length;
                  const isFirst =
                    targetItems().findIndex(
                      (i) => i.itemName === item.itemName
                    ) === targetItems().findIndex((i) => i === item);
                  return (
                    <Show when={isFirst}>
                      <div class={styles.itemCard}>
                        <Show when={count > 1}>
                          <div class={styles.quantityBadge}>x{count}</div>
                        </Show>
                        <img src={item.itemImage} alt={item.itemName} />
                        <div class={styles.itemInfo}>
                          <div class={styles.itemName}>{item.itemName}</div>
                          <div class={styles.itemValue}>
                            {parseInt(item.itemValue).toLocaleString()}
                          </div>
                        </div>
                      </div>
                    </Show>
                  );
                }}
              </For>
            </div>
            <div class={styles.totalValue}>
              {getTotalValue(targetItems()).toLocaleString()} value
            </div>
          </div>
        </div>

        <div class={styles.actions}>
          <Show when={canCancel()}>
            <button
              class={styles.cancelButton}
              onClick={handleCancel}
              disabled={loading()}
            >
              Cancel Trade
            </button>
          </Show>

          <Show when={canDecline()}>
            <button
              class={styles.declineButton}
              onClick={handleDecline}
              disabled={loading()}
            >
              Decline
            </button>
          </Show>

          <Show when={canAccept()}>
            <button
              class={styles.acceptButton}
              onClick={handleAccept}
              disabled={loading()}
            >
              {loading() ? 'Processing...' : 'Accept Trade'}
            </button>
          </Show>
        </div>
      </div>
    </div>
  );
}

export default TradeDetailsModal;
