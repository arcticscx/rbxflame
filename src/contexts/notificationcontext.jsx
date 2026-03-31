import {
  createContext,
  useContext,
  createSignal,
  createEffect,
  onMount,
} from 'solid-js';
import { useWebsocket } from './socketprovider';
import { authedAPI } from '../util/api';

const NotificationContext = createContext({
  notifications: () => [],
  unreadCount: () => 0,
  addNotification: () => {},
  markAsRead: () => {},
  markAllAsRead: () => {},
  clearNotification: () => {},
  clearAllNotifications: () => {},
});

export function NotificationProvider(props) {
  const [notifications, setNotifications] = createSignal([]);
  const [unreadCount, setUnreadCount] = createSignal(0);
  const [ws] = useWebsocket();
  const [isLoaded, setIsLoaded] = createSignal(false);

  // Fetch notifications from API on mount
  onMount(async () => {
    try {
      const data = await authedAPI('/notifications', 'GET', null);
      if (data) {
        setNotifications(data);
        setUnreadCount(data.filter((n) => !n.isRead).length);
      }
    } catch (error) {
      console.error('Failed to fetch notifications:', error);
    } finally {
      setIsLoaded(true);
    }
  });

  // Listen for socket events
  createEffect(() => {
    const socket = ws();
    if (!socket) return;

    // Generic handler for all notification types
    const handleNotification = (notification) => {
      addNotification(notification);
    };

    // Listen to all notification types
    socket.on('notification:coinflip-created', handleNotification);
    socket.on('notification:item-taxed', handleNotification);
    socket.on('notification:trade-completed', handleNotification);
    socket.on('notification:trade-received', handleNotification);
    socket.on('notification:trade-created', handleNotification);
    socket.on('notification:tip-received', handleNotification);
    socket.on('notification:tip-sent', handleNotification);
    socket.on('notification:deposit-success', handleNotification);
    socket.on('notification:withdrawal-success', handleNotification);
    socket.on('notification:coinflip-won', handleNotification);
    socket.on('notification:coinflip-lost', handleNotification);
    socket.on('notification:jackpot-won', handleNotification);
    socket.on('notification:jackpot-lost', handleNotification);
    socket.on('notification:giveaway-created', handleNotification);
    socket.on('notification:giveaway-won', handleNotification);
    socket.on('notification:leaderboard-placement', handleNotification);
    socket.on('notification:champion-role', handleNotification);
    socket.on('notification:legend-role', handleNotification);
    socket.on('notification:marketplace-purchase', handleNotification);
    socket.on('notification:marketplace-sale', handleNotification);
    socket.on('notification:marketplace-listing-created', handleNotification);
    socket.on('notification:level-up', handleNotification);
    socket.on('notification:earn-payout', handleNotification);

    return () => {
      socket.off('notification:coinflip-created');
      socket.off('notification:item-taxed');
      socket.off('notification:trade-completed');
      socket.off('notification:trade-received');
      socket.off('notification:trade-created');
      socket.off('notification:tip-received');
      socket.off('notification:tip-sent');
      socket.off('notification:deposit-success');
      socket.off('notification:withdrawal-success');
      socket.off('notification:coinflip-won');
      socket.off('notification:coinflip-lost');
      socket.off('notification:jackpot-won');
      socket.off('notification:jackpot-lost');
      socket.off('notification:giveaway-created');
      socket.off('notification:giveaway-won');
      socket.off('notification:leaderboard-placement');
      socket.off('notification:champion-role');
      socket.off('notification:legend-role');
      socket.off('notification:marketplace-purchase');
      socket.off('notification:marketplace-sale');
      socket.off('notification:marketplace-listing-created');
      socket.off('notification:level-up');
      socket.off('notification:earn-payout');
    };
  });

  const playNotificationSound = () => {
    const soundHandler = document.getElementById('notification-sound-handler');
    if (soundHandler) {
      soundHandler.currentTime = 0;
      soundHandler.play().catch((error) => {
        const clickHandler = () => {
          soundHandler.play();
          document.removeEventListener('click', clickHandler);
        };

        document.addEventListener('click', clickHandler, { once: true });
      });
    }
  };

  function addNotification(notification) {
    setNotifications((prev) => [notification, ...prev].slice(0, 50));
    setUnreadCount((prev) => prev + 1);

    playNotificationSound();
  }

  async function markAsRead(id) {
    try {
      await authedAPI(`/notifications/${id}/read`, 'POST', null);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (error) {
      console.error('Failed to mark notification as read:', error);
    }
  }

  async function markAllAsRead() {
    try {
      await authedAPI('/notifications/read-all', 'POST', null);
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch (error) {
      console.error('Failed to mark all notifications as read:', error);
    }
  }

  async function clearNotification(id) {
    try {
      await authedAPI(`/notifications/${id}`, 'DELETE', null);
      const notification = notifications().find((n) => n.id === id);
      setNotifications((prev) => prev.filter((n) => n.id !== id));
      if (notification && !notification.isRead) {
        setUnreadCount((prev) => Math.max(0, prev - 1));
      }
    } catch (error) {
      console.error('Failed to delete notification:', error);
    }
  }

  async function clearAllNotifications() {
    try {
      await authedAPI('/notifications', 'DELETE', null);
      setNotifications([]);
      setUnreadCount(0);
    } catch (error) {
      console.error('Failed to clear all notifications:', error);
    }
  }

  const value = {
    notifications,
    unreadCount,
    addNotification,
    markAsRead,
    markAllAsRead,
    clearNotification,
    clearAllNotifications,
  };

  return (
    <NotificationContext.Provider value={value}>
      {props.children}
      <audio id="notification-sound-handler" preload="auto">
        <source src="/assets/sounds/notification2.mp3" type="audio/mpeg" />
        Your browser does not support the audio element.
      </audio>
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const context = useContext(NotificationContext);
  return context;
}
