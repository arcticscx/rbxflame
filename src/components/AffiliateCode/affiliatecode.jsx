import { useSearchParams } from '@solidjs/router';
import { createResource, createSignal, Show } from 'solid-js';
import { authedAPI, createNotification } from '../../util/api';

function AffiliateCode() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [affCode, setAffCode] = createSignal('');
  const [affRes, { mutate: setAffRes }] = createResource(fetchCode);

  async function fetchCode() {
    try {
      const res = await authedAPI('/user/affiliate/usedCode', 'GET');
      if (res.code) {
        setAffRes(true);
        return res.code;
      }
      setAffRes(false);
      return '';
    } catch (e) {
      setAffRes(false);
      console.error(e);
      return '';
    }
  }

  function close() {
    setSearchParams({ modal: null });
  }

  return (
    <>
      <div class="modal" onClick={close}>
        <div class="modal-box" onClick={(e) => e.stopPropagation()}>
          <div class="header">
            <p class="title">Affiliate Code</p>
            <button class="close" onClick={close}>
              ✕
            </button>
          </div>

          <div class="modal-body">
            <Show when={!affRes.loading}>
              {affRes() ? (
                <div class="redeemed-info">
                  <p class="info-text">You have already redeemed a code:</p>
                  <input class="code-input" value={affRes()} disabled />
                </div>
              ) : (
                <>
                  <div class="input-group">
                    <input
                      type="text"
                      placeholder="Enter affiliate code..."
                      value={affCode()}
                      onInput={(e) => setAffCode(e.target.value)}
                    />
                    <button
                      class="button-green"
                      onClick={async () => {
                        if (affCode().length < 1) return;
                        const res = await authedAPI(
                          '/user/affiliate',
                          'POST',
                          JSON.stringify({ code: affCode() }),
                          true
                        );
                        if (res.success) {
                          createNotification(
                            'success',
                            `Successfully redeemed code ${affCode()}.`
                          );
                          setAffRes(affCode());
                        }
                      }}
                    >
                      REDEEM
                    </button>
                  </div>
                </>
              )}
            </Show>

            <p class="footer-text">
              You can find affiliate codes by getting referred by other users.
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
          background: rgba(0, 0, 0, 0.4);
          backdrop-filter: blur(5px);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1000;
        }

        .modal-box {
          width: 100%;
          max-width: 500px;
          background: #191c25;
          border: 1px solid #34373e;
          border-radius: 12px;
          color: #fff;
          display: flex;
          flex-direction: column;
          overflow: hidden;
          animation: bounceIn 0.4s cubic-bezier(0.25, 0.46, 0.45, 0.94);
          box-shadow: 0 20px 40px rgba(0, 0, 0, 0.5);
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

        .header {
          width: 100%;
          min-height: 70px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0 24px;
          background: #191c25;
          border-bottom: 1px solid #2a2d38;
        }

        .title {
          margin: 0;
          color: #fff;
          font-size: 16px;
          font-weight: 600;
          font-family: 'Montserrat', sans-serif;
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .close {
          background: none;
          border: none;
          color: #b8bcc8;
          cursor: pointer;
          font-size: 18px;
          width: 28px;
          height: 28px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 6px;
          transition: all 0.2s;
          font-weight: 300;
        }

        .close:hover {
          background-color: rgba(154, 160, 193, 0.1);
          color: #ffffff;
        }

        .modal-body {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 20px;
          padding: 32px 24px;
        }

        .input-group {
          width: 100%;
          display: flex;
          gap: 10px;
        }

        input {
          flex: 1;
          height: 45px;
          padding: 0 14px;
          background: #1f2229;
          border: 1px solid #2a2d38;
          border-radius: 8px;
          color: #fff;
          font-size: 14px;
          font-family: 'Montserrat', sans-serif;
          outline: none;
        }

        input::placeholder {
          color: #6b7280;
        }

        input:focus {
          border-color: #05b427;
        }

        .code-input {
          background: #1f2229;
          border: 1px solid #2a2d38;
          color: #05b427;
          font-weight: 600;
          text-align: center;
          width: 100%;
          border-radius: 8px;
          padding: 12px 14px;
          font-size: 15px;
          pointer-events: none;
          height: 45px;
        }

        .button-green {
          background: linear-gradient(180deg, #05b427 0%, #059621 100%);
          border: unset;
          border-radius: 8px;
          font-family: 'Montserrat', sans-serif;
          font-weight: 600;
          font-size: 13px;
          color: white;
          padding: 0 20px;
          cursor: pointer;
          height: 45px;
          transition: all 0.2s ease;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }

        .button-green:hover {
          background: linear-gradient(180deg, #06c72b 0%, #05a723 100%);
          transform: translateY(-1px);
        }

        .button-green:active {
          transform: translateY(0);
        }

        .redeemed-info {
          width: 100%;
          display: flex;
          flex-direction: column;
          gap: 12px;
          align-items: center;
        }

        @media (max-width: 480px) {
          .modal-box {
            width: 95%;
          }

          .header {
            padding: 0 16px;
            min-height: 60px;
          }

          .modal-body {
            padding: 24px 16px;
          }

          .input-group {
            flex-direction: column;
          }
        }
      `}</style>
    </>
  );
}

export default AffiliateCode;
