import { createSignal, createEffect } from 'solid-js';
import { useWebsocket } from '../../contexts/socketprovider';

function Announcement(props) {
  const [announcement, setAnnouncement] = createSignal(
    props.announcement || {}
  );
  const [closeAnnouncement, setCloseAnnouncement] = createSignal(false);
  const [ws] = useWebsocket();

  createEffect(() => {
    if (ws() && ws().connected) {
      ws().on('announcement:update', (annc) => {
        localStorage.setItem('announcement', 'true');
        setAnnouncement(annc);
      });
    }
  });

  const closeBanner = () => {
    localStorage.setItem('announcement', false);
    setAnnouncement((prev) => ({ ...prev, enabled: 0 }));
  };

  createEffect(() => {
    setCloseAnnouncement(localStorage.getItem(announcement));
  });

  return (
    <>
      <div
        className={`announcement-banner ${
          announcement().enabled ? 'show' : 'hide'
        }`}
      >
        <div className="announcement-content">
          <div
            className="announcement-message"
            innerHTML={announcement().message}
          ></div>
          <button className="close-button" onClick={closeBanner}>
            <svg
              width="14"
              height="14"
              viewBox="0 0 14 14"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M13 1L1 13M1 1L13 13"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          </button>
        </div>
      </div>

      <style jsx>{`
        .announcement-banner {
          position: relative;
          width: calc(100% - 32px);
          background: linear-gradient(
            90deg,
            rgba(239, 68, 68, 0.15) 0%,
            rgba(239, 68, 68, 0.05) 100%
          );
          border: 1px solid #ef4444;
          border-left: 4px solid #ef4444;
          border-right: 1px solid #ef4444;
          border-radius: 6px;
          margin: 16px;
          z-index: 1;
          transition: all 0.3s ease;
        }

        .announcement-banner.hide {
          display: none;
        }

        .announcement-banner.show {
          display: block;
        }

        .announcement-content {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 16px 20px;
          gap: 16px;
        }

        .announcement-message {
          flex: 1;
          font-size: 15px;
          font-weight: 400;
          color: #fff;
          line-height: 1.5;
          text-align: left;
        }

        .close-button {
          background: transparent;
          border: none;
          color: #ef4444;
          cursor: pointer;
          padding: 4px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 4px;
          transition: all 0.2s ease;
          flex-shrink: 0;
        }

        .close-button:hover {
          color: #fff;
        }

        @media (max-width: 768px) {
          .announcement-banner {
            width: calc(100% - 24px);
            margin: 12px;
          }

          .announcement-content {
            padding: 12px 16px;
          }

          .announcement-message {
            font-size: 13px;
          }
        }
      `}</style>
    </>
  );
}

export default Announcement;
