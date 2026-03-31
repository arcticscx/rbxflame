import { useSearchParams } from '@solidjs/router';

function RulesModal() {
  const [searchParams, setSearchParams] = useSearchParams();

  function close() {
    setSearchParams({ modal: null });
  }

  return (
    <>
      <div class="modal" onClick={close}>
        <div class="modal-box" onClick={(e) => e.stopPropagation()}>
          <div class="modal-header">
            <h3>Chat Rules</h3>
            <button class="close-button" onClick={close}>
              ×
            </button>
          </div>
          <div class="modal-body">
            <p class="description">
              Please read the following rules carefully before using our chat.
            </p>
            <ul class="rules-list">
              <li>• Be respectful to all users</li>
              <li>• No spam or excessive caps</li>
              <li>• No begging for items</li>
              <li>• No advertising or links</li>
              <li>• No inappropriate content</li>
              <li>• English only in main chat</li>
            </ul>
            <button class="button-green" onClick={close}>
              I understand
            </button>
            <p class="footer-text">
              Failure to follow these guidelines may result in a permanent mute
              or ban.
            </p>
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
          backdrop-filter: blur(5px);
          background: rgba(0, 0, 0, 0.4);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 999;
        }

        .modal-box {
          width: 100%;
          max-width: 480px;
          background: #191c25;
          border: 1px solid #34373e;
          border-radius: 12px;
          color: #fff;
          display: flex;
          flex-direction: column;
          box-shadow: 0 20px 40px rgba(0, 0, 0, 0.5);
          position: relative;
          animation: bounceIn 0.4s cubic-bezier(0.25, 0.46, 0.45, 0.94);
        }

        .modal-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 20px 24px;
          border-bottom: 1px solid #404559;
        }

        .modal-header h3 {
          margin: 0;
          color: #ffffff;
          font-size: 18px;
          font-weight: 600;
          font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
        }

        .close-button {
          background: none;
          border: none;
          color: #b8bcc8;
          cursor: pointer;
          font-size: 20px;
          width: 24px;
          height: 24px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 4px;
          transition: background-color 0.2s;
        }

        .close-button:hover {
          background-color: rgba(154, 160, 193, 0.1);
        }

        .modal-body {
          padding: 20px 24px;
          display: flex;
          flex-direction: column;
          gap: 20px;
        }

        .description {
          color: #b8bcc8;
          margin: 0;
          font-size: 14px;
          line-height: 1.5;
          text-align: center;
        }

        .rules-list {
          color: hsla(0, 0%, 100%, 0.5);
          list-style: none;
          padding: 0;
          margin: 0 0 0 20px;
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .rules-list li {
          font-size: 14px;
          line-height: 1.4;
          color: hsla(0, 0%, 100%, 0.5);
        }

        .button-green {
          width: 100%;
          background: #05b428;
          border: none;
          border-radius: 8px;
          color: white;
          font-size: 14px;
          font-weight: 600;
          padding: 12px;
          cursor: pointer;
          transition: background-color 0.2s;
        }

        .footer-text {
          color: #b8bcc8;
          font-size: 12px;
          text-align: center;
          margin: 0;
          line-height: 1.4;
        }

        @keyframes bounceIn {
          0% {
            transform: scale(0.5);
            opacity: 0;
          }
          60% {
            transform: scale(1.02);
            opacity: 1;
          }
          80% {
            transform: scale(0.98);
          }
          100% {
            transform: scale(1);
            opacity: 1;
          }
        }
      `}</style>
    </>
  );
}

export default RulesModal;
