import { createNotification } from '../../util/api';

function ProvablyFairModal({ close, cf }) {
  const [serverSeed, clientSeed, gameId] = [
    cf?.serverSeed || 'Unavailable',
    cf?.clientSeed || 'Unavailable',
    cf?.id || 'Unavailable',
  ];

  const copyToClipboard = (text) => {
    navigator.clipboard
      .writeText(text)
      .then(() => {
        createNotification('success', 'Copied to clipboard!');
      })
      .catch((err) => {
        console.error('Failed to copy: ', err);
      });
  };

  return (
    <>
      <div class="modal-overlay" onClick={close}>
        <div class="modal-content" onClick={(e) => e.stopPropagation()}>
          <div class="modal-header">
            <span class="modal-title">Provably Fair</span>
            <button className="close-button" onClick={() => close()}>×</button>
          </div>

          <div class="modal-body">
            <div class="seed-section">
              <span class="label">Server Seed</span>
              <div class="seed-display" onClick={() => copyToClipboard(serverSeed)}>
                <span class="seed-text">{serverSeed}</span>
                <img
                  src="/assets/icons/copy.svg"
                  alt="Copy"
                  width="18"
                  height="18"
                />
              </div>
            </div>

            <div class="seed-section">
              <span class="label">Client Seed</span>
              <div class="seed-display" onClick={() => copyToClipboard(clientSeed)}>
                <span class="seed-text">{clientSeed}</span>
                <img
                  src="/assets/icons/copy.svg"
                  alt="Copy"
                  width="18"
                  height="18"
                />
              </div>
            </div>

            <div class="seed-section">
              <span class="label">Game ID</span>
              <div class="seed-display" onClick={() => copyToClipboard(gameId)}>
                <span class="seed-text">#{gameId}</span>
                <img
                  src="/assets/icons/copy.svg"
                  alt="Copy"
                  width="18"
                  height="18"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      <style jsx>{`
          .modal-overlay {
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            display: flex;
            align-items: center;
            justify-content: center;
            background-color: rgba(0, 0, 0, 0.6);
            backdrop-filter: blur(8px);
            z-index: 1500;
          }

          @keyframes modalSlideIn {
            0% {
              transform: scale(0.94) translateY(10px);
              opacity: 0;
            }
            100% {
              transform: scale(1) translateY(0);
              opacity: 1;
            }
          }

          .modal-content {
            position: relative;
            display: flex;
            flex-direction: column;
            width: 90%;
            max-width: 520px;
            background: linear-gradient(135deg, #1a1d28 0%, #151820 100%);
            border: 1px solid rgba(255, 255, 255, 0.08);
            border-radius: 16px;
            color: white;
            animation: modalSlideIn 0.3s cubic-bezier(0.16, 1, 0.3, 1);
            box-shadow: 0 24px 48px rgba(0, 0, 0, 0.6), 0 0 0 1px rgba(255, 255, 255, 0.04) inset;
            overflow: hidden;
          }

          .modal-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 18px 24px;
            border-bottom: 1px solid rgba(255, 255, 255, 0.06);
            background: rgba(0, 0, 0, 0.2);
          }

          .modal-title {
            font-size: 16px;
            font-weight: 700;
            font-family: 'Montserrat', sans-serif;
            letter-spacing: 0.3px;
            color: #ffffff;
          }

          .close-button {
            background: rgba(255, 255, 255, 0.04);
            border: 1px solid rgba(255, 255, 255, 0.06);
            color: rgba(255, 255, 255, 0.5);
            cursor: pointer;
            font-size: 20px;
            width: 32px;
            height: 32px;
            display: flex;
            align-items: center;
            justify-content: center;
            border-radius: 6px;
            transition: all 0.2s;
            line-height: 1;
            font-weight: 400;
          }

          .close-button:hover {
            background: rgba(255, 255, 255, 0.08);
            border-color: rgba(255, 255, 255, 0.12);
            color: #ffffff;
          }

          .modal-body {
            padding: 24px;
          }

          .seed-section {
            margin-bottom: 20px;
          }

          .seed-section:last-child {
            margin-bottom: 0;
          }

          .label {
            font-size: 13px;
            font-weight: 600;
            color: rgba(255, 255, 255, 0.7);
            margin-bottom: 8px;
            display: block;
            font-family: 'Montserrat', sans-serif;
          }

          .seed-display {
            font-family: 'Courier New', monospace;
            position: relative;
            display: flex;
            align-items: center;
            justify-content: space-between;
            background: rgba(255, 255, 255, 0.03);
            border: 1px solid rgba(255, 255, 255, 0.08);
            border-radius: 8px;
            min-height: 48px;
            padding: 12px 16px;
            color: rgba(255, 255, 255, 0.9);
            cursor: pointer;
            transition: all 0.2s;
          }

          .seed-display:hover {
            background: rgba(255, 255, 255, 0.05);
            border-color: rgba(255, 255, 255, 0.12);
          }

          .seed-text {
            font-size: 13px;
            font-weight: 500;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            flex: 1;
            margin-right: 12px;
          }

          .seed-display img {
            cursor: pointer;
            opacity: 0.5;
            transition: opacity 0.2s;
            flex-shrink: 0;
          }

          .seed-display:hover img {
            opacity: 1;
          }
        `}</style>
    </>
  );
}

export default ProvablyFairModal;
