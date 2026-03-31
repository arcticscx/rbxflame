import { createContext, useContext, createResource } from 'solid-js';
import io from 'socket.io-client';
import { getJWT, createNotification } from '../util/api';
import { useUser } from './usercontextprovider';

const WebsocketContext = createContext();

const playCreditSound = () => {
  const soundHandler = document.getElementById('sound-handler');
  soundHandler.play().catch((error) => {
    const clickHandler = () => {
      soundHandler.play();
      document.removeEventListener('click', clickHandler);
    };

    document.addEventListener('click', clickHandler, { once: true });
  });
};

export function WebsocketProvider(props) {
  const [ws, { mutate }] = createResource(connectSocket);
  const socket = [ws];

  const [user, { setGems }] = useUser();

  async function connectSocket() {
    let socketIo = io(import.meta.env.VITE_SOCKET_URL + '', {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 10,
    });

    socketIo.on('connect', () => {
      socketIo.emit('auth', getJWT());
      mutate(socketIo);

      // Notify components that connection restored (for state restoration)
      socketIo.emit('client:reconnected', { userId: user()?.id });
    });

    socketIo.on('reconnect', (attemptNumber) => {
      console.log(`Reconnected to WS after ${attemptNumber} attempts`);
      socketIo.emit('auth', getJWT());

      // Notify components to restore state
      socketIo.emit('client:reconnected', { userId: user()?.id });
    });

    socketIo.on('disconnect', (reason) => {
      console.log(`Disconnected from WS: ${reason}`);

      if (reason === 'io server disconnect') {
        mutate(null);

        let retrying = setInterval(() => {
          socketIo.removeAllListeners();
          socketIo = io(import.meta.env.VITE_SERVER_URL, {
            transports: ['websocket', 'polling'],
            reconnection: true,
            reconnectionDelay: 1000,
            reconnectionAttempts: 10,
          });
          mutate(socketIo);
          clearInterval(retrying);
        }, 1000);
      }
    });

    socketIo.on('connect_error', (error) => {
      console.error('WebSocket connection error:', error);
    });

    socketIo.on('notify', (type, message, options) => {
      const [id, ...messageParts] = message.split(' ');
      const actualMessage = messageParts.join(' ');

      if (user() && user().id && id == user().id) {
        playCreditSound();

        const config = { duration: 7000 };
        createNotification('success', actualMessage, config);
      }
    });

    socketIo.on('gems', (action, amount) => {
      const currentUser = user();
      if (!currentUser) return;
      const current = currentUser.sd_gems || 0;
      setGems(
        action === 'add' ? current + amount : Math.max(0, current - amount)
      );
    });

    socketIo.on('withdrawal:completed', (data) => {
      if (data?.type === 'gems') {
        playCreditSound();
        createNotification(
          'success',
          `Your gems withdrawal of ${(data.gems || 0).toLocaleString()} gems has been completed!`,
          { duration: 7000 }
        );
      }
    });
  }

  return (
    <WebsocketContext.Provider value={socket}>
      {props.children}
      <audio id="sound-handler">
        <source src="/assets/sounds/notification.mp3" type="audio/mpeg" />
        Your browser does not support the audio element.
      </audio>
    </WebsocketContext.Provider>
  );
}

export function useWebsocket() {
  return useContext(WebsocketContext);
}
