import { createEffect, createSignal, For, onCleanup } from 'solid-js';
import ChatMessage from './message';
import SystemMessage from './systemmessage';
import StreakMessage from './streakmessage';
import TipMessage from './tipmessage';
import JackpotMessage from './jackpotmessage';
import CoinflipShareMessage from './coinflipsharemessage';
import { useUser } from '../../contexts/usercontextprovider';
import { addDropdown } from '../../util/api';

function Chat(props) {
  // Listen for chat:pushMessage and update messages
  createEffect(() => {
    if (!props.ws) return;
    const handler = (msgs) => {
      if (Array.isArray(msgs) && msgs.length > 0) {
        // Prepend new messages to the chat (or use your preferred update logic)
        if (typeof props.onNewMessages === 'function') {
          props.onNewMessages(msgs);
        }
      }
    };
    props.ws.on('chat:pushMessage', handler);
    return () => props.ws.off('chat:pushMessage', handler);
  });
  let sendRef;
  let messagesRef;
  let chatRef;
  let hasLoaded = false;

  const [user] = useUser();
  const [text, setText] = createSignal('');

  const [top, setTop] = createSignal(0);
  const [scroll, setScroll] = createSignal(true);
  const [showScrollButton, setShowScrollButton] = createSignal(false);

  const [replying, setReplying] = createSignal();

  const [emojisOpen, setEmojisOpen] = createSignal(false);
  addDropdown(setEmojisOpen);

  createEffect(() => {
    if (replying() || !replying()) sendRef.select();
  });

  createEffect(() => {
    if (!chatRef) return;

    chatRef.onscroll = (e) => {
      let maxScroll = e.target.scrollHeight - e.target.clientHeight;
      if (e.target.scrollTop >= maxScroll - 10) {
        setScroll(true);
        setShowScrollButton(false);
        return;
      }

      if (!top()) return setTop(e.target.scrollTop);

      if (e.target.scrollTop < top() - 100) {
        setScroll(false);
        setShowScrollButton(true);
        setTop(e.target.scrollTop);
        return;
      }
    };
  });

  // Keep chat pinned to bottom when layout height changes (e.g. giveaway widget appears)
  createEffect(() => {
    if (!chatRef || !messagesRef) return;
    if (typeof ResizeObserver === 'undefined') return;

    const observer = new ResizeObserver(() => {
      if (!scroll()) return;
      requestAnimationFrame(() => {
        if (!messagesRef) return;
        messagesRef.scrollIntoView({
          block: 'nearest',
          inline: 'end',
          behavior: hasLoaded ? 'instant' : 'instant',
        });
        setTop(chatRef.scrollTop);
      });
    });

    observer.observe(chatRef);
    onCleanup(() => observer.disconnect());
  });

  createEffect(() => {
    if (props.messages.length === 0 || !scroll()) return;

    messagesRef.scrollIntoView({
      block: 'nearest',
      inline: 'end',
      behavior: hasLoaded ? 'smooth' : 'instant',
    });
    setTop(chatRef.scrollTop);
    hasLoaded = true;
  });

  function resumeScrolling() {
    setScroll(true);
    setShowScrollButton(false);
    messagesRef.scrollIntoView({
      block: 'nearest',
      inline: 'end',
      behavior: 'smooth',
    });
    setTop(chatRef.scrollTop);
  }

  function sendMessage(message) {
    const trimmed = message.trim();
    if (trimmed.length < 1) {
      return;
    }

    // If replying, send as object with replyTo
    if (replying()) {
      props.ws.emit('chat:sendMessage', {
        content: trimmed,
        replyTo: replying(),
      });
    } else {
      props.ws.emit('chat:sendMessage', trimmed);
    }
    setTimeout(() => {
      setText('');
      setReplying(null);
    }, 1);
  }

  const handleKeyPress = (e, message) => {
    if (e.key === 'Backspace' && message.length === 0) {
      setReplying(null);
    }

    if (e.key === 'Enter' && props.ws) {
      sendMessage(message);
    }
  };

  function getReplyingTo() {
    return props?.messages?.find((msg) => msg.id === replying());
  }

  function getRepliedMessage(id) {
    if (!id) return 'Unknown';
    let msg = props?.messages?.find((m) => m.id === id);
    return msg?.content || 'Unknown';
  }

  return (
    <>
      <div class="chat-container">
        <div class="messages" ref={chatRef}>
          <div class="pusher" />
          <For each={props.messages}>
            {(message, index) => {
              if (message?.type === 'coinflip-share') {
                return (
                  <CoinflipShareMessage
                    key={message?.id || index()}
                    {...message}
                  />
                );
              } else if (message?.type === 'streak') {
                return (
                  <StreakMessage key={message?.id || index()} {...message} />
                );
              } else if (message?.type === 'system') {
                return (
                  <SystemMessage key={message?.id || index()} {...message} />
                );
              } else if (message?.type === 'tip') {
                return <TipMessage key={message?.id || index()} {...message} />;
              } else if (message?.type === 'jackpot') {
                return (
                  <JackpotMessage key={message?.id || index()} {...message} />
                );
              } else {
                return (
                  <ChatMessage
                    key={message?.id || index()}
                    {...message}
                    actualUser={user()}
                    ws={props?.ws}
                    emojis={props?.emojis}
                    onReply={(msg) =>
                      setReplying(replying() === msg.id ? null : msg.id)
                    }
                    replyTo={props.messages.find(
                      (m) => m.id === message.replyTo
                    )}
                    isReplyingTo={replying() === message.id}
                  />
                );
              }
            }}
          </For>
          <div ref={messagesRef} />
        </div>

        {showScrollButton() && (
          <div class="scroll-to-bottom" onClick={resumeScrolling}>
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M7 10L12 15L17 10"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
            <span>New Messages</span>
          </div>
        )}

        <div class="send-chat-message">
          {/* Remove reply-to banner, just show input */}
          <div class="message-wrapper">
            <input
              type="text"
              class="send-chat-message-input"
              placeholder="Send a message..."
              value={text()}
              ref={sendRef}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => handleKeyPress(e, e.target.value)}
            />
          </div>

          <div
            class="chat-emojis"
            onClick={(e) => {
              setEmojisOpen(!emojisOpen());
              e.stopPropagation();
            }}
          >
            <img src="/assets/icons/kekw-emoji.webp" height="20" alt="" />

            {emojisOpen() && (
              <div
                className="emojis-wrapper"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="emojis">
                  <For each={props?.emojis}>
                    {(emoji) => (
                      <img
                        src={emoji.url}
                        className="emoji"
                        alt={`:${emoji.name}:`}
                        height="24"
                        width="24"
                        onClick={() => setText(text() + ` :${emoji.name}:`)}
                      />
                    )}
                  </For>
                </div>
              </div>
            )}
          </div>
          <div
            class="send-chat-message-button Button__Secondary"
            onClick={() => sendMessage(text())}
          >
            <svg
              width="12"
              height="12"
              viewBox="0 0 22 19"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                fill-rule="evenodd"
                clip-rule="evenodd"
                d="M21.2638 0.198604C21.3641 0.291544 21.4332 0.409515 21.4626 0.53817C21.4919 0.666824 21.4803 0.800618 21.4292 0.923277L14.1098 18.5651C14.058 18.69 13.9675 18.7978 13.8498 18.8751C13.7321 18.9525 13.5923 18.9958 13.4481 18.9997C13.3039 19.0036 13.1616 18.9679 13.0392 18.8971C12.9168 18.8263 12.8197 18.7236 12.7601 18.6018L9.69913 12.3593L14.202 8.18357C14.396 7.99063 14.5015 7.73544 14.4965 7.47176C14.4915 7.20808 14.3763 6.9565 14.1751 6.77002C13.974 6.58355 13.7026 6.47673 13.4181 6.47208C13.1337 6.46742 12.8584 6.5653 12.6503 6.74508L8.14596 10.9194L1.41212 8.08315C1.28032 8.02797 1.16911 7.93783 1.09252 7.82411C1.01593 7.71039 0.977397 7.57819 0.981782 7.44419C0.986167 7.31018 1.03327 7.18039 1.11716 7.07118C1.20104 6.96198 1.31794 6.87825 1.4531 6.83058L20.4835 0.0452562C20.6156 -0.00186852 20.7597 -0.0124639 20.8982 0.0147537C21.0366 0.0419713 21.1636 0.105834 21.2638 0.198604Z"
                fill="#9AA0C1"
              />
            </svg>
          </div>
        </div>
      </div>

      <style jsx>{`
        .chat-container {
          width: 100%;
          height: 85%;

          padding: 0px 0px 20px 0px;

          display: flex;
          flex-direction: column;
          box-sizing: border-box;

          gap: 5px;
          overflow: hidden;
          position: relative;
        }

        .messages {
          width: 100%;
          height: 100%;

          padding: 0 15px;

          display: flex;
          flex-direction: column;
          position: relative;

          gap: 2px;
          overflow-y: scroll;

          mask-image: linear-gradient(
            to top,
            black 80%,
            rgba(0, 0, 0, 0.25) 99%
          );
          scrollbar-color: transparent transparent;
        }

        .messages::-webkit-scrollbar {
          display: none;
        }

        .pusher {
          flex: 1 1 auto;
        }

        .scroll-to-bottom {
          position: absolute;
          bottom: 80px;
          left: 50%;
          transform: translateX(-50%);

          background: #2a2d38;
          border: 1px solid #3a3f4f;
          border-radius: 20px;
          padding: 8px 16px;

          display: flex;
          align-items: center;
          gap: 6px;

          color: #e4e6eb;
          font-family: 'Montserrat', sans-serif;
          font-weight: 600;
          font-size: 12px;

          cursor: pointer;
          transition: all 0.2s ease;
          z-index: 10;
          user-select: none;
        }

        .scroll-to-bottom:hover {
          transform: translateX(-50%) translateY(-2px);
          background: #34373e;
          border-color: #4a4d57;
        }

        .send-chat-message {
          background: transparent;
          border-radius: 25px;
          border: 1px solid #3a3f4f;

          min-height: 45px;
          width: calc(100% - 30px);
          padding: 0 5px 0 20px;
          margin: 0 auto;

          display: flex;
          align-items: center;
          gap: 8px;

          position: relative;
        }

        .message-wrapper {
          display: flex;
          height: 100%;
          flex: 1;
          gap: 4px;
          align-items: center;
        }

        .send-chat-message-input {
          width: 100%;
          height: 100%;

          background: transparent;
          border: none;
          outline: none;

          font-family: 'Montserrat', sans-serif;
          font-weight: 400;
          font-size: 14px;
          color: #ffffff;
        }

        .send-chat-message-input::placeholder {
          font-family: 'Montserrat', sans-serif;
          font-weight: 400;
          font-size: 14px;
          color: #6b7280;
          user-select: none;
        }

        .send-chat-message-button {
          min-height: 30px;
          min-width: 30px;
          border-radius: 25%;
          background: #34373e;
          margin-right: 5px;

          display: flex;
          align-items: center;
          justify-content: center;

          cursor: pointer;
          transition: background-color 0.2s ease;
        }

        .send-chat-message-button:hover {
          background: #4a4d57;
        }

        .send-chat-message-button svg {
          transition: none;
        }

        .send-chat-message-button svg path {
          fill: #ffffff;
        }

        .chat-emojis {
          min-width: 30px;
          height: 30px;

          border-radius: 50%;
          border: none;
          background: transparent;

          display: flex;
          align-items: center;
          justify-content: center;

          cursor: pointer;
          transition: background-color 0.2s ease;
        }

        .emojis-wrapper {
          width: 270px;
          height: 170px;

          position: absolute;
          bottom: 80px; /* 20px padding, 50px message box, 10px from message box */

          border-radius: 3px;
          border: 1px solid #5a5d69;
          background: #12151c;
          padding: 12px 6px 12px 30px;
          overflow-y: scroll;

          display: flex;

          left: 0;
          right: 0;
          margin: 0 auto;
          cursor: initial;
        }

        .emojis-wrapper::-webkit-scrollbar {
          width: 3px;
        }

        .emojis-wrapper::-webkit-scrollbar-track {
          background: #221f3d;
        }

        .emojis-wrapper::-webkit-scrollbar-thumb {
          background: #635c9c;
        }

        .emojis {
          display: flex;
          flex-wrap: wrap;
          row-gap: 0px;
          column-gap: 12px;
          align-items: flex-start;
          line-height: 0;
        }

        .emoji {
          cursor: pointer;
          display: block;
          line-height: 0;
          margin: 0;
          padding: 0;
          vertical-align: top;
        }
      `}</style>
    </>
  );
}

export default Chat;
