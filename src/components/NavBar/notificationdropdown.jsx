import { Show, For } from 'solid-js';
import { useNotifications } from '../../contexts/notificationcontext';

function NotificationDropdown(props) {
  const {
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead,
    clearNotification,
    clearAllNotifications,
  } = useNotifications();

  function getNotificationIcon(type) {
    switch (type) {
      case 'coinflip-created':
      case 'coinflip-won':
      case 'coinflip-lost':
        return '/assets/icons/coinflip-home.svg';
      case 'jackpot-won':
      case 'jackpot-lost':
        return '/assets/icons/jackpot-home.svg';
      case 'trade-completed':
      case 'trade-received':
      case 'trade-created':
        return '/assets/icons/trade-home.svg';
      case 'tip-received':
      case 'tip-sent':
        return '/assets/icons/balance-coin3.svg';
      case 'item-taxed':
      case 'deposit-success':
      case 'withdrawal-success':
        return '/assets/icons/balance-coin3.svg';
      case 'level-up':
      case 'leaderboard-placement':
      case 'champion-role':
      case 'legend-role':
        return '/assets/icons/leaderboard-home.svg';
      case 'giveaway-created':
      case 'giveaway-won':
        return '/assets/icons/giveaway-home2.svg';
      case 'marketplace-purchase':
      case 'marketplace-sale':
      case 'marketplace-listing-created':
        return '/assets/icons/marketplace-home.svg';
      default:
        return '/assets/icons/balance-coin3.svg';
    }
  }

  function getNotificationColor(type) {
    switch (type) {
      case 'coinflip-won':
      case 'jackpot-won':
      case 'deposit-success':
      case 'trade-completed':
      case 'level-up':
        return '#10b981'; // green
      case 'coinflip-lost':
      case 'jackpot-lost':
      case 'item-taxed':
        return '#ef4444'; // red
      case 'trade-received':
        return '#3b82f6'; // blue
      default:
        return '#f59e0b'; // yellow/orange
    }
  }

  function formatTimestamp(timestamp) {
    const now = Date.now();
    const diff = now - timestamp;
    const seconds = Math.floor(diff / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) return `${days}d ago`;
    if (hours > 0) return `${hours}h ago`;
    if (minutes > 0) return `${minutes}m ago`;
    return 'Just now';
  }

  function handleNotificationClick(notification) {
    if (!notification.isRead) {
      markAsRead(notification.id);
    }
  }

  return (
    <Show when={props.active}>
      <div class="notification-dropdown" onClick={(e) => e.stopPropagation()}>
        <div class="notification-header">
          <div class="notification-title">
            <span>Notifications</span>
          </div>
          <div class="notification-actions">
            <Show when={unreadCount() > 0}>
              <button
                class="mark-all-read-btn"
                onClick={markAllAsRead}
                title="Mark all as read"
              >
                Mark all read
              </button>
            </Show>
            <Show when={notifications().length > 0}>
              <button
                class="clear-all-btn"
                onClick={clearAllNotifications}
                title="Clear all notifications"
              >
                Clear all
              </button>
            </Show>
          </div>
        </div>

        <div class="notification-list">
          <Show
            when={notifications().length > 0}
            fallback={
              <div class="notification-empty">
                <svg
                  width="48"
                  height="48"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                >
                  <path d="M12,22A2,2 0 0,1 10,20H14A2,2 0 0,1 12,22M18,16V11C18,7.93 16.37,5.36 13.5,4.68V4A1.5,1.5 0 0,0 12,2.5A1.5,1.5 0 0,0 10.5,4V4.68C7.63,5.36 6,7.92 6,11V16L4,18V19H20V18L18,16M12,6A5,5 0 0,1 17,11V17H7V11A5,5 0 0,1 12,6Z" />
                </svg>
                <p>No new notifications</p>
              </div>
            }
          >
            <For each={notifications()}>
              {(notification) => (
                <div
                  class={`notification-item ${!notification.isRead ? 'unread' : ''}`}
                  onClick={() => handleNotificationClick(notification)}
                >
                  <div class="notification-icon-wrapper">
                    <img
                      src={getNotificationIcon(notification.type)}
                      class="notification-icon"
                      classList={{
                        'giveaway-icon':
                          notification.type === 'giveaway-created' ||
                          notification.type === 'giveaway-won',
                      }}
                    />
                  </div>
                  <div class="notification-content">
                    <div class="notification-item-title">
                      {notification.title}
                    </div>
                    <div class="notification-message">
                      {notification.message}
                    </div>
                    <div class="notification-time">
                      {formatTimestamp(notification.timestamp)}
                    </div>
                  </div>
                  <button
                    class="notification-close"
                    onClick={(e) => {
                      e.stopPropagation();
                      clearNotification(notification.id);
                    }}
                    title="Remove notification"
                  >
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                    >
                      <path d="M19,6.41L17.59,5L12,10.59L6.41,5L5,6.41L10.59,12L5,17.59L6.41,19L12,13.41L17.59,19L19,17.59L13.41,12L19,6.41Z" />
                    </svg>
                  </button>
                </div>
              )}
            </For>
          </Show>
        </div>
      </div>

      <style jsx>{`
        .notification-dropdown {
          --tx: 0px;
          position: absolute;
          top: calc(100% + 8px);
          right: 0;
          width: 380px;
          max-height: 500px;
          background: #12151c;
          border: 1px solid #34373e;
          border-radius: 12px;
          box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
          overflow: hidden;
          z-index: 1000;
          transform: translate(var(--tx), 0);
          animation: slideDown 0.2s ease;
        }

        @keyframes slideDown {
          from {
            opacity: 0;
            transform: translate(var(--tx), -10px);
          }
          to {
            opacity: 1;
            transform: translate(var(--tx), 0);
          }
        }

        .notification-header {
          padding: 16px;
          border-bottom: 1px solid #34373e;
          background: rgba(255, 255, 255, 0.02);
        }

        .notification-title {
          display: flex;
          align-items: center;
          gap: 8px;
          font-family: 'Montserrat', sans-serif;
          font-weight: 600;
          font-size: 14px;
          color: #fff;
          margin-bottom: 12px;
        }

        .unread-badge {
          background: #ef4444;
          color: #fff;
          font-size: 11px;
          font-weight: 700;
          padding: 2px 6px;
          border-radius: 10px;
          min-width: 18px;
          text-align: center;
        }

        .notification-actions {
          display: flex;
          gap: 8px;
        }

        .mark-all-read-btn,
        .clear-all-btn {
          font-family: 'Montserrat', sans-serif;
          font-size: 12px;
          font-weight: 600;
          padding: 6px 12px;
          border: none;
          border-radius: 6px;
          cursor: pointer;
          transition: all 0.2s;
        }

        .mark-all-read-btn {
          background: rgba(5, 180, 39, 0.15);
          color: #05b427;
        }

        .mark-all-read-btn:hover {
          background: rgba(5, 180, 39, 0.25);
        }

        .clear-all-btn {
          background: rgba(239, 68, 68, 0.15);
          color: #fca5a5;
        }

        .clear-all-btn:hover {
          background: rgba(239, 68, 68, 0.25);
        }

        .notification-list {
          max-height: 400px;
          overflow-y: auto;
        }

        .notification-list::-webkit-scrollbar {
          width: 6px;
        }

        .notification-list::-webkit-scrollbar-track {
          background: rgba(0, 0, 0, 0.2);
        }

        .notification-list::-webkit-scrollbar-thumb {
          background: rgba(52, 55, 62, 0.6);
          border-radius: 3px;
        }

        .notification-list::-webkit-scrollbar-thumb:hover {
          background: rgba(52, 55, 62, 0.8);
        }

        .notification-empty {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 48px 24px;
          color: rgba(255, 255, 255, 0.4);
        }

        .notification-empty svg {
          margin-bottom: 12px;
          opacity: 0.5;
        }

        .notification-empty p {
          font-family: 'Montserrat', sans-serif;
          font-size: 14px;
          margin: 0;
        }

        .notification-item {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          padding: 12px 16px;
          border-bottom: 1px solid rgba(255, 255, 255, 0.05);
          cursor: pointer;
          transition: background 0.2s;
          position: relative;
        }

        .notification-item:hover {
          background: rgba(255, 255, 255, 0.03);
        }

        .notification-item.unread {
          background: rgba(255, 255, 255, 0.02);
          border-left: 3px solid #ef4444;
        }

        .notification-icon-wrapper {
          position: relative;
          flex-shrink: 0;
        }

        .notification-icon {
          width: 32px;
          height: 32px;
          padding: 6px;
          background: rgba(0, 0, 0, 0.3);
          border-radius: 8px;
        }

        .notification-icon.giveaway-icon {
          width: 28px;
          height: 28px;
          padding: 5px;
        }

        .notification-unread-dot {
          position: absolute;
          top: -2px;
          right: -2px;
          width: 10px;
          height: 10px;
          background: #ef4444;
          border: 2px solid #1a1d2e;
          border-radius: 50%;
        }

        .notification-content {
          flex: 1;
          min-width: 0;
        }

        .notification-item-title {
          font-family: 'Montserrat', sans-serif;
          font-weight: 700;
          font-size: 13px;
          color: #fff;
          margin-bottom: 4px;
        }

        .notification-message {
          font-family: 'Montserrat', sans-serif;
          font-size: 12px;
          color: rgba(255, 255, 255, 0.7);
          line-height: 1.4;
          margin-bottom: 4px;
        }

        .notification-time {
          font-family: 'Montserrat', sans-serif;
          font-size: 11px;
          color: rgba(255, 255, 255, 0.4);
        }

        .notification-close {
          background: none;
          border: none;
          cursor: pointer;
          padding: 4px;
          color: rgba(255, 255, 255, 0.4);
          transition: color 0.2s;
          flex-shrink: 0;
        }

        .notification-close:hover {
          color: #ef4444;
        }

        @media (max-width: 1024px) {
          .notification-dropdown {
            width: 340px;
            max-height: 450px;
          }
        }

        @media (max-width: 768px) {
          .notification-dropdown {
            width: 320px;
            max-height: 400px;
          }
        }

        @media (max-width: 480px) {
          .notification-dropdown {
            width: calc(100vw - 32px);
            left: 50%;
            right: auto;
            --tx: -50%;
          }
        }
      `}</style>
    </Show>
  );
}

export default NotificationDropdown;
