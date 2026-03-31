import Avatar from '../Level/avatar';
import { STAFF_ROLES } from '../../resources/users';
import { useSearchParams } from '@solidjs/router';
import { For } from 'solid-js';

import { createSignal, Show } from 'solid-js';

function Message(props) {
  const [params, setParams] = useSearchParams();
  const [showReplyPreview, setShowReplyPreview] = createSignal(false);

  const tryToParseWord = (word) => {
    if (word.startsWith('@')) {
      const mentionedUser = word.substring(1);
      const isCurrentUser =
        mentionedUser.toLowerCase() ===
        props?.actualUser?.username?.toLowerCase();

      return (
        <span class={isCurrentUser ? 'mention mention-current' : 'mention'}>
          {word}{' '}
        </span>
      );
    }

    const isOwnerOrAdmin =
      props?.user?.role === 'OWNER' || props?.user?.role === 'ADMIN';

    // Check for image files (allowed for OWNER/ADMIN)
    if (
      isOwnerOrAdmin &&
      (word.startsWith('http') || word.startsWith('https')) &&
      (word.includes('.png') ||
        word.includes('.jpg') ||
        word.includes('.jpeg') ||
        word.includes('.gif') ||
        word.includes('lossless') ||
        /\d+&height=\d+$/.test(word))
    ) {
      return (
        <div className="centered-image-container">
          <img
            src={word}
            alt="User uploaded"
            style={{ width: '100%', height: 'auto' }}
          />
        </div>
      );
    }

    // Check for Spotify links (allowed for OWNER/ADMIN)
    if (
      isOwnerOrAdmin &&
      (word.includes('open.spotify.com/track') ||
        word.includes('open.spotify.com/playlist'))
    ) {
      let embedUrl = word.replace('open.spotify.com', 'open.spotify.com/embed');
      return (
        <div className="spotify-embed">
          <iframe
            src={embedUrl}
            width="240"
            height="80"
            frameBorder="0"
            allowTransparency="true"
            allow="encrypted-media"
            title="Spotify"
          ></iframe>
        </div>
      );
    }

    // Video links (mp4, mov, webm, or video hosting services)
    const videoExtensions = ['.mp4', '.mov', '.webm', '.avi', '.mkv', '.flv'];
    const videoHostingDomains = [
      'streamable.com',
      'youtube.com',
      'youtu.be',
      'vimeo.com',
      'twitch.tv',
    ];
    const isVideoUrl = (url) => {
      const lowerUrl = url.toLowerCase();
      return (
        videoExtensions.some((ext) => lowerUrl.includes(ext)) ||
        videoHostingDomains.some((domain) => lowerUrl.includes(domain))
      );
    };

    if (
      isOwnerOrAdmin &&
      (word.startsWith('http') || word.startsWith('https')) &&
      isVideoUrl(word)
    ) {
      return (
        <div className="video-container">
          <video controls src={word} style={{ width: '100%', height: 'auto' }}>
            Your browser does not support the video tag.
          </video>
        </div>
      );
    }

    // Check for emojis
    if (word[0] === ':' || word[word.length - 1] === ':') {
      let emojiName = word.replaceAll(':', '').trim();
      let emoji = props?.emojis.find((emoji) => emoji.name === emojiName);
      if (!emoji) return <>{word + ' '}</>;

      return (
        <>
          <img
            style={{ verticalAlign: 'bottom' }}
            src={emoji.url}
            height="24px"
            alt=""
          />
          &nbsp;
        </>
      );
    }

    return <span>{word} </span>;
  };

  const wasMentioned = () => {
    return props?.content
      ?.toLowerCase()
      ?.includes('@' + props?.actualUser?.username?.toLowerCase());
  };

  const getRoleColor = (role) => {
    switch (role) {
      case 'OWNER':
        return '#ff8534ff';
      case 'ADMIN':
        return '#ff4040';
      case 'MOD':
        return '#6fffa0';
      case 'VIP':
        return '#00f1ff';
      case 'DIAMOND WHALE':
        return '#848484ff';
      case 'WHALE':
        return '#0179f1ff';
      case 'HIGHROLLER':
        return '#b366ff';
      case 'LEGEND':
        return '#4ade80';
      case 'CHAMPION':
        return '#ffd700';
      default:
        return '#FFF';
    }
  };

  const getRoleIcon = (role) => {
    switch (role) {
      case 'OWNER':
        return (
          <svg
            width="18"
            height="18"
            viewBox="0 0 640 640"
            fill="currentColor"
            style="vertical-align: middle; transform: translateY(3px);"
          >
            <path d="M345 151.2C354.2 143.9 360 132.6 360 120C360 97.9 342.1 80 320 80C297.9 80 280 97.9 280 120C280 132.6 285.9 143.9 295 151.2L226.6 258.8C216.6 274.5 195.3 278.4 180.4 267.2L120.9 222.7C125.4 216.3 128 208.4 128 200C128 177.9 110.1 160 88 160C65.9 160 48 177.9 48 200C48 221.8 65.5 239.6 87.2 240L119.8 457.5C124.5 488.8 151.4 512 183.1 512L456.9 512C488.6 512 515.5 488.8 520.2 457.5L552.8 240C574.5 239.6 592 221.8 592 200C592 177.9 574.1 160 552 160C529.9 160 512 177.9 512 200C512 208.4 514.6 216.3 519.1 222.7L459.7 267.3C444.8 278.5 423.5 274.6 413.5 258.9L345 151.2z" />
          </svg>
        );
      case 'MANAGER':
        return (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
            <path d="M5 16L3 5h5.5l1.5 9 1.5-9H17l-2 11H5zm2.5-7h9l-.5 3h-8L8.5 9z" />
          </svg>
        );
      case 'ADMIN':
        return (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12,1L3,5V11C3,16.55 6.84,21.74 12,23C17.16,21.74 21,16.55 21,11V5L12,1M12,7C13.4,7 14.8,8.6 14.8,10V11.5C14.8,12.6 13.9,13.5 12.9,13.5H11.1C10.1,13.5 9.2,12.6 9.2,11.5V10C9.2,8.6 10.6,7 12,7Z" />
          </svg>
        );
      case 'MOD':
        return (
          <svg width="16" height="16" viewBox="0 0 640 640" fill="currentColor">
            <path d="M246.9 82.3L271 67.8C292.6 54.8 317.3 48 342.5 48C379.3 48 414.7 62.6 440.7 88.7L504.6 152.6C519.6 167.6 528 188 528 209.2L528 240.1L547.7 259.8L547.7 259.8C563.3 244.2 588.6 244.2 604.3 259.8C620 275.4 619.9 300.7 604.3 316.4L540.3 380.4C524.7 396 499.4 396 483.7 380.4C468 364.8 468.1 339.5 483.7 323.8L464 304L433.1 304C411.9 304 391.5 295.6 376.5 280.6L327.4 231.5C312.4 216.5 304 196.1 304 174.9L304 162.2C304 151 298.1 140.5 288.5 134.8L246.9 109.8C236.5 103.6 236.5 88.6 246.9 82.4zM50.7 466.7L272.8 244.6L363.3 335.1L141.2 557.2C116.2 582.2 75.7 582.2 50.7 557.2C25.7 532.2 25.7 491.7 50.7 466.7z" />
          </svg>
        );
      case 'VIP':
        return (
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="currentColor"
            style="transform: translateY(3px);"
          >
            <path d="M12,2A10,10 0 0,0 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2M11,16.5L6.5,12L7.91,10.59L11,13.67L16.59,8.09L18,9.5L11,16.5Z" />
          </svg>
        );
      case 'WHALE':
        return (
          <svg
            width="16"
            height="16"
            viewBox="0 0 640 512"
            fill="currentColor"
            style="transform: translateY(1px);"
          >
            <path d="M480 128C388.91 128 303.3 163.47 238.9 227.87L153.24 310.56C146.928 316.654 138.62 319.997 129.83 319.997C111.2 320 96 304.8 96 286.2C96 254.64 108.28 225 130.58 202.68L140.391 192.869C197.141 206.479 207.6 208.6 226 197.7L283.28 140.42C292.296 131.404 287.612 115.94 275.059 113.46L191.3 96.6999L174.5 12.8999C172 0.352339 156.6 -4.33306 147.6 4.68194L90.28 61.9599C82.68 69.5599 79.41 80.4299 81.53 90.8599L95.14 147.6L49.13 193.6C17.44 225.3 0 267.4 0 312.3C0 404.8 75.25 480 167.8 480H544C596.94 480 640 436.94 640 384.9V288C640 199.8 568.2 128 480 128ZM384 312C370.75 312 360 301.25 360 288C360 274.74 370.75 264 384 264C397.25 264 408 274.74 408 288C408 301.3 397.3 312 384 312Z" />
          </svg>
        );
      case 'DIAMOND WHALE':
        return (
          <img
            src="/assets/icons/diamond-whale.png"
            width="20"
            height="20"
            alt="Diamond Whale"
            style="vertical-align: middle; transform: translateY(6px);"
          />
        );
      case 'HIGHROLLER':
        return (
          <svg width="16" height="16" viewBox="0 0 548 447" fill="currentColor">
            <path d="M383.528 195.562C383.528 184.597 379.426 173.623 371.218 165.215L221.187 12.5195C213.681 4.17666 202.873 0 191.378 0C181.341 0 170.619 4.17666 162.298 12.5282L12.3096 165.18C4.10374 173.649 -0.000976562 184.562 -0.000976562 194.777C-0.000976562 205.742 4.10451 216.76 12.3086 225.159L162.34 377.855C170.597 386.204 181.375 390.383 192.149 390.383C202.923 390.383 213.706 386.208 221.958 377.855L371.989 225.159C380.182 217.476 383.528 206.563 383.528 195.562ZM82.3499 216.516C70.9839 216.516 62.5345 207.13 62.5345 196.348C62.5345 185.566 71.756 176.181 82.3499 176.181C92.9439 176.181 102.165 185.566 102.165 196.348C102.165 207.13 93.7589 216.516 82.3499 216.516ZM192.15 328.266C180.784 328.266 172.334 318.88 172.334 308.098C172.334 297.316 181.556 287.931 192.15 287.931C203.516 287.931 211.965 297.316 211.965 308.098C211.965 318.88 203.559 328.266 192.15 328.266ZM192.15 216.516C180.784 216.516 172.334 207.13 172.334 196.348C172.334 185.566 181.556 176.181 192.15 176.181C202.744 176.181 211.965 185.566 211.965 196.348C211.965 207.13 203.559 216.516 192.15 216.516ZM192.15 104.766C180.784 104.766 172.334 95.3804 172.334 84.5982C172.334 73.8161 181.556 64.4309 192.15 64.4309C203.516 64.4309 211.965 73.8161 211.965 84.5982C211.965 95.3804 203.559 104.766 192.15 104.766ZM301.95 216.516C290.584 216.516 282.134 207.13 282.134 196.348C282.134 185.566 291.356 176.181 301.95 176.181C312.544 176.181 321.765 185.566 321.765 196.348C321.765 207.13 313.359 216.516 301.95 216.516Z" />
            <path d="M507.053 167.625H405.231C409.021 176.591 410.896 186.177 410.896 195.763C410.896 213.835 404.149 231.89 390.626 245.649L273.792 364.558V405.041C274.5 428.23 292.943 447 315.675 447H507.053C529.785 447 547.456 428.229 547.456 405.879V209.531C548.228 186.396 530.557 167.625 507.053 167.625ZM410.978 328.266C399.612 328.266 391.163 318.88 391.163 308.098C391.163 297.316 400.384 287.931 410.978 287.931C421.572 287.931 430.794 297.316 430.794 308.098C430.794 318.88 423.073 328.266 410.978 328.266Z" />
          </svg>
        );
      case 'LEGEND':
        return (
          <svg
            width="16"
            height="16"
            viewBox="0 0 576 512"
            fill="currentColor"
            style="vertical-align: middle; transform: translateY(3px);"
          >
            <path d="M400 0H176c-26.5 0-48.1 21.8-47.1 48.2c.2 5.3 .4 10.6 .7 15.8H24C10.7 64 0 74.7 0 88c0 92.6 33.5 157 78.5 200.7c44.3 43.1 98.3 64.8 138.1 75.8c23.4 6.5 39.4 26 39.4 45.6c0 20.9-17 37.9-37.9 37.9H192c-17.7 0-32 14.3-32 32s14.3 32 32 32H384c17.7 0 32-14.3 32-32s-14.3-32-32-32H357.9C337 448 320 431 320 410.1c0-19.6 15.9-39.2 39.4-45.6c39.9-11 93.9-32.7 138.2-75.8C542.5 245 576 180.6 576 88c0-13.3-10.7-24-24-24H446.4c.3-5.2 .5-10.4 .7-15.8C448.1 21.8 426.5 0 400 0zM48.9 112h84.4c9.1 90.1 29.2 150.3 51.9 190.6c-24.9-11-50.8-26.5-73.2-48.3c-32-31.1-58-76-63-142.3zM464.1 254.3c-22.4 21.8-48.3 37.3-73.2 48.3c22.7-40.3 42.8-100.5 51.9-190.6h84.4c-5.1 66.3-31.1 111.2-63 142.3z" />
          </svg>
        );
      case 'CHAMPION':
        return (
          <svg
            width="16"
            height="16"
            viewBox="0 0 512 512"
            fill="currentColor"
            style="vertical-align: middle; transform: translateY(3px);"
          >
            <path d="M4.1 38.2C1.4 34.2 0 29.4 0 24.6C0 11 11 0 24.6 0H133.9c11.2 0 21.7 5.9 27.4 15.5l68.5 114.1c-48.2 6.1-91.3 28.6-123.4 61.9L4.1 38.2zm503.7 0L405.6 191.5c-32.1-33.3-75.2-55.8-123.4-61.9L350.7 15.5C356.5 5.9 366.9 0 378.1 0H487.4C501 0 512 11 512 24.6c0 4.8-1.4 9.6-4.1 13.6zM80 336a176 176 0 1 1 352 0A176 176 0 1 1 80 336zm184.4-94.9c-3.4-7-13.3-7-16.8 0l-22.4 45.4c-1.4 2.8-4 4.7-7 5.1L168 298.9c-7.7 1.1-10.7 10.5-5.2 16l36.3 35.4c2.2 2.2 3.2 5.2 2.7 8.3l-8.6 49.9c-1.3 7.6 6.7 13.5 13.6 9.9l44.8-23.6c2.7-1.4 6-1.4 8.7 0l44.8 23.6c6.9 3.6 14.9-2.2 13.6-9.9l-8.6-49.9c-.5-3 .5-6.1 2.7-8.3l36.3-35.4c5.6-5.4 2.5-14.8-5.2-16l-50.1-7.3c-3-.4-5.7-2.4-7-5.1l-22.4-45.4z" />
          </svg>
        );
      default:
        return null;
    }
  };

  return (
    <>
      <div
        class={
          'message-container ' +
          props?.user?.role +
          (wasMentioned() ? ' mentioned' : '') +
          (props.isReplyingTo ? ' replying-to' : '')
        }
        onMouseEnter={() => setShowReplyPreview(true)}
        onMouseLeave={() => setShowReplyPreview(false)}
      >
        <div class="message-layout">
          <div
            class="avatar-container"
            onClick={() => setParams({ user: props?.user?.id })}
          >
            <Avatar id={props?.user?.id} xp={props?.user?.xp} height={32} />
          </div>
          <div class={'message-content' + (props.replyTo ? ' replying' : '')}>
            {/* Username/header above reply bubble if replying */}
            <div class="message-header">
              <span
                class={
                  'username-display' +
                  (props?.user?.role === 'DIAMOND WHALE'
                    ? ' diamond-whale'
                    : '') +
                  (props?.user?.role === 'CHAMPION' ? ' champion-shimmer' : '')
                }
                onClick={() => setParams({ user: props?.user?.id })}
                style={
                  props?.user?.role !== 'USER' &&
                  props?.user?.role !== 'DIAMOND WHALE' &&
                  props?.user?.role !== 'CHAMPION'
                    ? `color: ${getRoleColor(props?.user?.role)}`
                    : ''
                }
              >
                {props?.user?.username}
              </span>
              {props?.user?.role !== 'USER' && (
                <span
                  class={
                    'role-icon' +
                    (props?.user?.role === 'CHAMPION' ? ' champion-icon' : '')
                  }
                  style={`color: ${getRoleColor(props?.user?.role)}`}
                >
                  {getRoleIcon(props?.user?.role)}
                </span>
              )}
              <span class="timestamp">
                {new Date(props?.createdAt || Date.now()).toLocaleTimeString(
                  [],
                  { hour: '2-digit', minute: '2-digit' }
                )}
              </span>
              {/* Reply button */}
              <button
                class="reply-btn"
                title="Reply"
                tabIndex={0}
                onClick={(e) => {
                  e.stopPropagation();
                  if (props.onReply) props.onReply(props);
                }}
                onTouchStart={(e) => {
                  e.stopPropagation();
                  if (props.onReply) props.onReply(props);
                }}
                style={{
                  marginLeft: 'auto',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: '#aaa',
                  touchAction: 'manipulation',
                  pointerEvents: 'auto',
                }}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="16"
                  height="16"
                  fill="currentColor"
                  viewBox="0 0 16 16"
                  style={{
                    display: 'inline',
                    verticalAlign: 'middle',
                    color: 'inherit',
                  }}
                >
                  <path d="M5.921 11.9 1.353 8.62a.72.72 0 0 1 0-1.238L5.921 4.1A.716.716 0 0 1 7 4.719V6c1.5 0 6 0 7 8-2.5-4.5-7-4-7-4v1.281c0 .56-.606.898-1.079.62z" />
                </svg>
              </button>
            </div>
            {/* Reply preview bubble below username/header if replying */}
            {props.replyTo && (
              <div class="reply-preview-bubble">
                <span class="reply-preview-label">Reply to </span>
                <span class="reply-preview-username">
                  {props.replyTo?.user?.username || 'Unknown'}
                </span>
                <div class="reply-preview-message">
                  {props.replyTo?.content || ''}
                </div>
              </div>
            )}
            {/* Message text always below reply bubble */}
            <div class="message-text">
              <For each={props?.content?.split(' ')}>
                {(word) => tryToParseWord(word)}
              </For>
            </div>
          </div>
        </div>

        <span class="floaters">
          {STAFF_ROLES?.includes(props?.actualUser?.role) && (
            <img
              class="trash"
              src="/assets/icons/trash.svg"
              height="16"
              width="16"
              onClick={() => {
                if (!props?.ws?.connected) return;
                props?.ws?.emit('chat:sendMessage', `/delete ${props?.id}`);
              }}
            />
          )}
        </span>
      </div>

      <style jsx>{`
        .reply-preview-bubble {
          background: #191c25;
          border-radius: 8px;
          padding: 6px 14px 6px 14px;
          margin-top: 6px;
          margin-bottom: 10px;
          margin-left: -8px;
          font-size: 13px;
          color: #999ca1;
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          box-shadow: 0 1px 4px 0 #0000000a;
          max-width: 100%;
        }
        /* When replying, force left alignment for username and message text */
        .message-content.replying .message-header,
        .message-content.replying .username-display {
          margin-left: -2px !important;
          text-align: left !important;
        }
        .message-content.replying .message-text {
          margin-left: -8px !important;
          text-align: left !important;
        }
        .reply-preview-label {
          color: #999ca1;
          font-size: 12px;
          margin-right: 2px;
        }
        .reply-preview-username {
          color: #fff;
          font-weight: 600;
          font-size: 13px;
          margin-bottom: 2px;
        }
        .reply-preview-message {
          color: #999ca1;
          font-size: 13px;
          font-weight: 400;
          margin-top: 0px;
          word-break: break-word;
        }
        .reply-btn {
          margin-left: 8px;
          opacity: 0.7;
          transition:
            opacity 0.2s,
            color 0.2s;
          color: #aaa;
          touch-action: manipulation;
          pointer-events: auto;
        }
        .reply-btn:active {
          opacity: 1;
          color: #faa61a;
        }
        .message-container {
          width: 100%;
          padding: 2px 16px;
          margin-bottom: 0px;
          position: relative;
          transition: background-color 0.1s ease;
        }

        .message-container.mentioned {
          color: #faa61a;
          padding-left: 13px;
        }

        .message-container.replying-to {
          border-left: 3px solid rgb(255, 133, 52);
          background: none;
          box-shadow: none;
          border-radius: 0;
        }

        .message-layout {
          display: flex;
          gap: 16px;
          align-items: flex-start;
        }

        .avatar-container {
          flex-shrink: 0;
          cursor: pointer;
        }

        .staff-avatar {
          width: 32px;
          height: 32px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 600;
          color: white;
          font-size: 14px;
        }

        .message-content {
          flex: 1;
          min-width: 0;
          padding-left: 0 !important;
          margin-left: 0 !important;
        }

        .message-header {
          display: flex;
          align-items: baseline;
          gap: 8px;
          margin-bottom: 0px;
        }

        .username-display {
          font-size: 15px;
          color: #ffffff;
          cursor: pointer;
          position: relative;
          z-index: 1000;
        }

        .username-display.champion-shimmer {
          background: linear-gradient(
            90deg,
            #ffd700,
            #fff4a3,
            #ffd700,
            #fff4a3,
            #ffd700,
            #fff4a3,
            #fff4a3,
            #fff4a3,
            #fff4a3,
            #ffd700
          );
          background-size: 200% 100%;
          -webkit-background-clip: text;
          background-clip: text;
          -webkit-text-fill-color: transparent;
          animation: champion-shimmer 2.5s linear infinite;
          font-weight: 600;
        }

        @keyframes champion-shimmer {
          0% {
            background-position: 0% 50%;
          }
          100% {
            background-position: 200% 50%;
          }
        }

        .username-display.diamond-whale {
          background: linear-gradient(
            90deg,
            #a0d8ff,
            #ffffff,
            #a0d8ff,
            #ffffff,
            #a0d8ff,
            #ffffff,
            #ffffff,
            #ffffff,
            #ffffff,
            #ffffff
          );
          background-size: 200% 100%;
          -webkit-background-clip: text;
          background-clip: text;
          -webkit-text-fill-color: transparent;
          animation: diamond-shimmer 2.5s linear infinite;
          font-weight: 600;
        }

        @keyframes diamond-shimmer {
          0% {
            background-position: 0% 50%;
          }
          100% {
            background-position: 200% 50%;
          }
        }

        .role-icon {
          display: flex;
          align-items: center;
          justify-content: center;
          margin-left: -3px;
        }

        .role-icon.champion-icon {
          animation: champion-icon-shimmer 2.5s linear infinite;
        }

        @keyframes champion-icon-shimmer {
          0%,
          100% {
            color: #ffd700;
          }
          50% {
            color: #fff4a3;
          }
        }

        .timestamp {
          font-size: 12px;
          color: hsla(0, 0%, 100%, 0.5);
          font-weight: 400;
        }

        .message-text {
          font-size: 15px;
          line-height: 1.375;
          color: #dcddde;
          word-wrap: break-word;
          text-align: left;
          justify-content: flex-start;
        }

        .mention {
          color: #999ca1;
          font-weight: 500;
        }

        .mention-current {
          color: rgb(255, 209, 60);
        }

        .floaters {
          position: absolute;
          top: 2px;
          right: 16px;
          opacity: 0;
          transition: opacity 0.2s ease;
        }

        .message-container:hover .floaters {
          opacity: 1;
        }

        .trash {
          cursor: pointer;
          opacity: 0.6;
          transition: opacity 0.2s ease;
        }

        .trash:hover {
          opacity: 1;
        }
      `}</style>
    </>
  );
}

export default Message;
