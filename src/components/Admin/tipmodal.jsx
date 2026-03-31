import { createSignal, createEffect, Show, For } from 'solid-js';
import { authedAPI } from '../../util/api';
import Loader from '../Loader/loader';

function TipHistoryModal(props) {
  const [tips, setTips] = createSignal([]);
  const [loading, setLoading] = createSignal(true);
  const [error, setError] = createSignal(null);

  createEffect(async () => {
    setLoading(true);
    setError(null);
    try {
      const tipsResponse = await authedAPI(
        `/admin/users/${props.userId}/tips`,
        'GET'
      );
      setTips(tipsResponse);
    } catch (e) {
      setError('Failed to load tip history');
      console.error(e);
    } finally {
      setLoading(false);
    }
  });

  return (
    <div class="tip-history-modal" onClick={() => props.close()}>
      <div class="modal-content" onClick={(e) => e.stopPropagation()}>
        <div class="header">
          <h2>{props.username}'s Tip History</h2>
          <button class="close-button" onClick={() => props.close()}>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="12"
              height="12"
              viewBox="0 0 12 12"
              fill="none"
            >
              <path
                d="M6 5.293l4.707-4.707a1 1 0 0 1 1.414 1.414L7.414 6 12.121 10.707a1 1 0 0 1-1.414 1.414L6 7.414 1.293 12.121a1 1 0 0 1-1.414-1.414L4.586 6 .879 1.293A1 1 0 0 1 2.293-.121L6 4.293 6 5.293z"
                fill="#a5a5a5"
              />
            </svg>
          </button>
        </div>
        <div class="content">
          <Show
            when={loading()}
            fallback={
              <Show
                when={error()}
                fallback={
                  <Show
                    when={tips().length > 0}
                    fallback={<p class="no-tips">No tips found.</p>}
                  >
                    <For each={tips()}>
                      {(tip) => (
                        <div class="tip-item">
                          <p>
                            <strong>Item ID:</strong> {tip.itemId}
                          </p>
                          <p>
                            <strong>From:</strong> {tip.fromUserName} (ID:{' '}
                            {tip.fromUserId})
                          </p>
                          <p>
                            <strong>To:</strong> {tip.toUserName} (ID:{' '}
                            {tip.toUserId})
                          </p>
                          <p>
                            <strong>Amount:</strong> ${tip.amount.toFixed(2)}
                          </p>
                          <p>
                            <strong>Date:</strong>{' '}
                            {new Date(tip.createdAt).toLocaleString()}
                          </p>
                        </div>
                      )}
                    </For>
                  </Show>
                }
              >
                <p>{error()}</p>
              </Show>
            }
          >
            <Loader />
          </Show>
        </div>
      </div>
      <style jsx>{`
        .tip-history-modal {
          position: fixed;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          background: rgba(0, 0, 0, 0.75);
          backdrop-filter: blur(10px);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1000;
          font-family: 'Montserrat', sans-serif;
          animation: fadeIn 0.2s ease;
        }
        @keyframes fadeIn {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }
        .modal-content {
          background: #191c25;
          border: 1px solid #2a2d38;
          color: #fff;
          padding: 32px;
          border-radius: 12px;
          width: 90%;
          max-width: 800px;
          box-shadow: 0px 8px 32px rgba(0, 0, 0, 0.5);
          overflow: hidden;
          position: relative;
          max-height: 85vh;
          animation: bounceIn 0.3s ease;
        }
        @keyframes bounceIn {
          0% {
            transform: scale(0.9);
            opacity: 0;
          }
          50% {
            transform: scale(1.02);
          }
          100% {
            transform: scale(1);
            opacity: 1;
          }
        }
        .header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 20px;
          border-bottom: 1px solid #333a67;
          padding-bottom: 10px;
        }
        .header h2 {
          margin: 0;
          font-size: 1.5rem;
          color: #fff;
        }
        .close-button {
          background: transparent;
          border: none;
          cursor: pointer;
          padding: 0;
        }
        .close-button svg {
          fill: #a5a5a5;
          transition: fill 0.3s ease;
        }
        .close-button:hover svg {
          fill: #ffffff;
        }
        .content {
          max-height: 70vh;
          overflow-y: auto;
        }
        .no-tips {
          color: #b0b0b0;
        }
        .tip-item {
          background: #1f2229;
          border: 1px solid #2a2d38;
          border-radius: 8px;
          padding: 20px;
          margin-bottom: 16px;
          color: #ffffff;
          transition: all 0.2s ease;
        }
        .tip-item:hover {
          border-color: #34373e;
          background: #23262e;
        }
        .tip-item p {
          margin: 5px 0;
        }
        .tip-item strong {
          color: #ffffff;
        }
      `}</style>
    </div>
  );
}

export default TipHistoryModal;
