import Chat from '../Chat/chat';
import Chats from './chats';
import { createEffect, createSignal, onCleanup } from 'solid-js';
import { A } from '@solidjs/router';
import { useWebsocket } from '../../contexts/socketprovider';
import { createNotification } from '../../util/api';
import { useItemGiveaway } from '../../contexts/itemgiveawaycontext';
import { useGame } from '../../contexts/gamecontext';
import SidebarItemGiveaway from './giveaway';

function SideBar(props) {
  let previousState = false;
  const [giveaway] = useItemGiveaway();
  const [game, setGame, getTheme] = useGame();
  const [messages, setMessages] = createSignal([], { equals: false });
  const [room, setRoom] = createSignal('EN');
  const [online, setOnline] = createSignal({
    total: 0,
    channels: {
      VIP: 0,
      EN: 1,
      BEG: 0,
    },
  });
  const [emojis, setEmojis] = createSignal([]);
  const [ws] = useWebsocket();
  const [chatVisible, setChatVisible] = createSignal(true);

  createEffect(() => {
    if (props.onChatVisibilityChange) {
      props.onChatVisibilityChange(chatVisible());
    }
  });

  createEffect(() => {
    if (ws() && !previousState) {
      ws().emit('chat:join', 'EN');
    }

    if (ws()) {
      ws().on('chat:pushMessage', (m) => {
        const newMessages = [...messages(), ...m].slice(-50);
        setMessages(newMessages);
      });

      ws().on('toast', (type, content) => {
        createNotification(type, content, { duration: 8000 });
      });

      ws().on('chat:emojis', setEmojis);
      ws().on('chat:clear', () => setMessages([]));
      ws().on('misc:onlineUsers', setOnline);

      ws().on('chat:join', (response) => {
        if (!response.success) return;
        setRoom(response.channel);
        setMessages([]);
      });

      ws().on('chat:deleteMessage', (id) => {
        const index = messages().findIndex((message) => message.id === +id);
        if (index < 0) return;
        setMessages([
          ...messages().slice(0, index),
          ...messages().slice(index + 1),
        ]);
      });
    }

    previousState = ws() && ws().connected;
  });

  onCleanup(() => {
    if (!ws()) return;
    ws().off('chat:pushMessage');
    ws().off('chat:clear');
    ws().off('misc:onlineUsers');
    ws().off('chat:join');
    ws().off('chat:deleteMessage');
  });

  return (
    <>
      <button
        class={'chat-toggle-btn ' + (chatVisible() ? '' : 'chat-hidden')}
        onClick={() => setChatVisible(!chatVisible())}
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 640 640"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M64 416V192C64 139 107 96 160 96H480C533 96 576 139 576 192V416C576 469 533 512 480 512H360C354.8 512 349.8 513.7 345.6 516.8L230.4 603.2C226.2 606.3 221.2 608 216 608C202.7 608 192 597.3 192 584V512H160C107 512 64 469 64 416Z"
            fill="currentColor"
          />
        </svg>
      </button>

      <div
        class={
          'sidebar-logo ' +
          (props.chat ? 'active' : '') +
          (chatVisible() ? '' : ' sidebar-hidden')
        }
      >
        <div class="side-container">
          <div className="sidebar-header">
            <div>
              <A href="/">
                <img src={getTheme().logo} height="50" alt={getTheme().name} />
              </A>
            </div>
          </div>
        </div>

        {giveaway() && (
          <div>
            <SidebarItemGiveaway />
          </div>
        )}

        {chatVisible() && (
          <>
            <div class="Chat__Info__View">
              <Chats online={online()} ws={ws()} room={room()} />
            </div>
            <Chat messages={messages()} ws={ws()} emojis={emojis()} />
          </>
        )}
      </div>

      <style jsx>{`
        .sidebar-logo {
          min-width: 350px;
          width: 350px;
          height: 100vh;
          max-height: 100vh;

          display: flex;
          flex-direction: column;

          background: #1f2229;

          overflow: hidden;
          transition:
            transform 0.3s ease,
            width 0.3s ease,
            min-width 0.3s ease;
          transform: translateX(0);
        }

        @media (max-width: 1440px) {
          .sidebar-logo {
            min-width: 300px;
            width: 300px;
          }
        }

        .Chat__Info__View {
          padding: 15px 15px;

          display: flex;
          flex-direction: column;
          gap: 10px;
        }

        .side-container {
          width: 100%;
          min-height: 85px;
          background: #1f2229;
          border-bottom: 2px solid #34373e;
          position: relative;
        }

        .sidebar-header {
          width: 100%;
          min-height: 100%;

          display: flex;
          flex-direction: row;

          align-items: center;
          justify-content: center;
          padding: 0 15px;
          gap: 20px;

          position: relative;

          background: #1f2229;
        }

        .chat-toggle-btn {
          position: fixed;
          left: 350px;
          top: 50%;
          transform: translateY(-50%);
          background: #1f2229;
          border: 1px solid #2a2d38;
          border-left: none;
          padding: 12px 10px;
          cursor: pointer;
          color: #737985;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 0 8px 8px 0;
          transition: all 0.3s ease;
          z-index: 5;
        }

        @media (max-width: 1440px) {
          .chat-toggle-btn {
            left: 300px;
          }
        }

        .chat-toggle-btn:hover {
          color: #e4e6eb;
          background: #2a2d38;
        }

        .chat-toggle-btn.chat-hidden {
          left: 0;
        }

        .sidebar-logo.sidebar-hidden {
          transform: translateX(-350px);
        }

        .sidebar-header > * {
          position: relative;
          z-index: 1;
        }

        .sidebar-header:after {
          position: absolute;
          left: 0;
          top: 0;

          content: '';

          width: 100%;
          height: 100%;
          background: #1f2229;

          z-index: 0;
        }

        @media only screen and (max-width: 1250px) {
          .chat-toggle-btn {
            display: none;
          }
          .sidebar-logo {
            position: fixed;
            top: 0;
            transform: translateX(-100%);
            height: calc(100% - 60px);
            transition: transform 0.3s;
            width: 100%;
            min-width: 100%;
            z-index: 4;
          }

          .sidebar-logo.sidebar-hidden {
            transform: translateX(-100%);
          }

          .sidebar-logo.active {
            top: 0;
            transform: translateX(0);
          }

          .online {
            padding: 3px 5px;
            background: transparent;
            border-radius: 3px;

            font-family: 'Montserrat';
            font-weight: 700;
            font-size: 11px;
            color: #59e878;

            margin-left: auto;
            position: relative;
            z-index: 0;

            display: flex;
            align-items: center;
            gap: 10px;
            margin-right: 10px;
          }

          .online:before {
            position: absolute;
            top: 1px;
            left: 1px;

            content: '';

            width: calc(100% - 2px);
            height: calc(100% - 2px);
            border-radius: 3px;
            margin-right: 10px;

            z-index: -1;
            background: transparent;
          }

          .Online__Icon {
            width: 10px;
            height: 10px;

            background: transparent;
            border-radius: 2px;

            display: flex;
            align-items: center;
            justify-content: center;

            position: relative;
          }

          .Online__Icon:after {
            height: 5px;
            width: 5px;

            content: '';

            background: #59e878;
            box-shadow: 0px 0px 4px #59e878;
            border-radius: 2px;
          }
        }
      `}</style>
    </>
  );
}

export default SideBar;
