import { createSignal, createMemo } from 'solid-js';
import { useItemGiveaway } from '../../contexts/itemgiveawaycontext';
import { useUser } from '../../contexts/usercontextprovider';
import { authedAPI, createNotification } from '../../util/api';
import Captcha from '../Captcha/captcha';
import { useSearchParams } from '@solidjs/router';

function SidebarItemGiveaway() {
  const [giveaways, timeLeft, markJoined, currentIndex, setCurrentIndex] =
    useItemGiveaway();
  const [user] = useUser();
  const [params, setParams] = useSearchParams();

  const [token, setToken] = createSignal(null);
  const [showCaptcha, setShowCaptcha] = createSignal(false);
  const [winnerAvatarLoaded, setWinnerAvatarLoaded] = createSignal(false);

  const giveaway = () => giveaways()[currentIndex()];
  const joined = createMemo(() => {
    const g = giveaway();
    if (!g || !user()) return false;
    return g.joined || g.userIds?.includes?.(user().id);
  });

  async function joinGiveaway() {
    let res = await authedAPI(
      `/giveaway/items/${giveaway().id}/join`,
      'POST',
      JSON.stringify({ captchaResponse: token() }),
      true
    );

    if (res.success) {
      setToken(null);
      markJoined(giveaway().id);
      setShowCaptcha(false);
      createNotification('success', `Successfully joined the giveaway.`);
    }
  }

  function handleClick() {
    if (!giveaway() || giveaway().joined)
      return createNotification('error', 'Already joined or unavailable.');

    setShowCaptcha(true);

    // Wait for DOM to render captcha-div
    setTimeout(() => {
      const captchaDiv = document.getElementById('captcha-div');
      if (captchaDiv && window.hcaptcha) {
        // Clear any existing captcha
        captchaDiv.innerHTML = '';

        window.hcaptcha.render('captcha-div', {
          sitekey:
            import.meta.env.VITE_HCAPTCHA_SITE_KEY ||
            '10000000-ffff-ffff-ffff-000000000001',
          theme: 'dark',
          callback: (token) => {
            setToken(token);
            joinGiveaway();
          },
        });
      } else {
        console.error('hCaptcha not loaded or captcha-div not found');
        createNotification('error', 'Failed to load captcha');
      }
    }, 100);
  }

  function formatTime(ms) {
    const total = Math.floor(ms / 1000);
    const m = Math.floor(total / 60)
      .toString()
      .padStart(2, '0');
    const s = (total % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  }

  return (
    <>
      <Captcha active={showCaptcha()} close={() => setShowCaptcha(false)} />

      {giveaway() && (
        <div className="giveaway-container fadein">
          <div className="giveaway-container-view">
            <p className="giveaway-entries">
              {giveaways().length} giveaway{giveaways().length !== 1 ? 's' : ''}
            </p>
            <p className="giveaway-host">
              {giveaway().entries ?? 0}{' '}
              {giveaway().entries === 1 ? 'entry' : 'entries'}
            </p>
          </div>
          <div className="giveaway-count">
            Hosted By {giveaway().hostUsername || 'Unknown'}
          </div>

          <div className="pagination-wrapper">
            <button
              class="arrow-btn"
              disabled={currentIndex() === 0}
              onClick={() => setCurrentIndex(currentIndex() - 1)}
              style={{ color: '#999' }}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 448 512"
                width="20"
                height="20"
                fill="currentColor"
              >
                <path d="M9.4 233.4c-12.5 12.5-12.5 32.8 0 45.3l160 160c12.5 12.5 32.8 12.5 45.3 0s12.5-32.8 0-45.3L109.2 288H416c17.7 0 32-14.3 32-32s-14.3-32-32-32H109.2l105.5-105.4c12.5-12.5 12.5-32.8 0-45.3s-32.8-12.5-45.3 0l-160 160z" />
              </svg>
            </button>

            <div className="giveaway-content">
              <div className="item-wrapper">
                {giveaway().items.length === 1 ? (
                  <>
                    <img src={giveaway().items[0].image_url} height="50" />
                    <div className="item-details">
                      <p>{giveaway().items[0].name}</p>
                      {giveaway().items[0].value !== undefined && (
                        <p
                          style={{
                            fontSize: '12px',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                          }}
                        >
                          <img
                            src="/assets/icons/coin.svg"
                            height="16"
                            width="16"
                            alt=""
                            style={{ display: 'inline-block' }}
                          />
                          {giveaway().items[0].value.toLocaleString()}
                        </p>
                      )}
                    </div>
                  </>
                ) : (
                  <>
                    <div
                      style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}
                    >
                      {giveaway().items.map((item) => (
                        <img
                          src={item.image_url}
                          height="40"
                          style={{ borderRadius: '4px' }}
                        />
                      ))}
                    </div>
                    <div
                      className="item-details item-details-column"
                      style={{
                        marginLeft: 0,
                        textAlign: 'center',
                        width: '100%',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        minWidth: 0,
                      }}
                    >
                      <span className="item-text-centered">
                        {giveaway().items.length} items
                      </span>
                      <span className="item-value-flex">
                        <img
                          src="/assets/icons/coin.svg"
                          height="16"
                          width="16"
                          alt=""
                          style={{ display: 'inline-block' }}
                        />
                        {giveaway()
                          .items.reduce(
                            (total, item) => total + (item.value || 0),
                            0
                          )
                          .toLocaleString()}
                      </span>
                    </div>
                  </>
                )}
              </div>

              {giveaway().endedAt ? (
                <div
                  class="winner-banner winner-display"
                  classList={{ 'winner-loaded': winnerAvatarLoaded() }}
                  onClick={() => {
                    if (giveaway().winnerId) {
                      setParams({ user: giveaway().winnerId });
                    }
                  }}
                  style={{
                    cursor: giveaway().winnerId ? 'pointer' : 'default',
                  }}
                >
                  <img
                    src={giveaway().winnerAvatar}
                    alt="Winner Avatar"
                    onLoad={() => setWinnerAvatarLoaded(true)}
                  />
                  <span>
                    {giveaway().winnerUsername || 'Unknown'} won the giveaway!
                  </span>
                </div>
              ) : (
                <>
                  <div class="timer">
                    <img src="/assets/icons/timer.svg" height="20" />
                    <p>{formatTime(timeLeft())}</p>
                  </div>

                  <button
                    className="button-green claim"
                    onClick={handleClick}
                    disabled={joined() || !user()}
                  >
                    {joined() ? 'ALREADY JOINED' : 'JOIN GIVEAWAY'}
                  </button>
                </>
              )}
            </div>

            <button
              class="arrow-btn"
              disabled={currentIndex() >= giveaways().length - 1}
              onClick={() => setCurrentIndex(currentIndex() + 1)}
              style={{ color: '#999' }}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 448 512"
                width="20"
                height="20"
                fill="currentColor"
              >
                <path d="M438.6 278.6c12.5-12.5 12.5-32.8 0-45.3l-160-160c-12.5-12.5-32.8-12.5-45.3 0s-12.5 32.8 0 45.3L338.8 224H32c-17.7 0-32 14.3-32 32s14.3 32 32 32h306.7l-115.3 115.4c-12.5 12.5-12.5 32.8 0 45.3s32.8 12.5 45.3 0l160-160z" />
              </svg>
            </button>
          </div>
        </div>
      )}

      <style jsx>{`
        .giveaway-container {
          width: 100%;
          top: 0;
          left: 0;
          display: flex;
          flex-direction: column;
          z-index: 1;
          align-items: center;
          justify-content: center;
          gap: 8px;
          padding: 10px;
          background: #191c25;
          border-bottom: 1px solid #2a2d38;
          border-right: 1px solid #2a2d38;
          color: #fff;
          font-family: 'Montserrat', sans-serif;
          font-size: 12px;
          font-weight: 600;
        }

        .giveaway-container-view {
          display: flex;
          justify-content: space-between;
          width: 100%;
          padding: 6px 10px;
          background: #23252f;
          border-radius: 6px;
          border: 1px solid #2a2d38;
        }

        .giveaway-entries {
          text-align: left;
          width: 50%;
          color: #b8bcc8;
          font-size: 11px;
          font-weight: 600;
          text-transform: uppercase;
        }

        .giveaway-host {
          text-align: right;
          width: 50%;
          color: #b8bcc8;
          font-size: 11px;
          font-weight: 600;
          text-transform: uppercase;
        }

        .giveaway-count {
          text-align: center;
          width: 100%;
          color: #b8bcc8;
          font-size: 11px;
          font-weight: 600;
          text-transform: uppercase;
        }

        .pagination-wrapper {
          display: flex;
          align-items: center;
          justify-content: space-between;
          width: 100%;
          gap: 8px;
        }

        .giveaway-content {
          flex: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 8px;
          padding: 8px;
          background: #23252f;
          border-radius: 6px;
          border: 1px solid #2a2d38;
        }

        .arrow-btn {
          font-size: 20px;
          background: #23252f;
          border: 1px solid #2a2d38;
          border-radius: 6px;
          color: #737985;
          cursor: pointer;
          padding: 6px;
          transition: all 0.2s ease;
          display: flex;
          align-items: center;
          justify-content: center;
          min-width: 32px;
          min-height: 32px;
        }

        .arrow-btn:hover:not(:disabled) {
          background: #2a2d38;
          color: #b8bcc8;
        }

        .arrow-btn:disabled {
          opacity: 0.3;
          cursor: not-allowed;
        }

        .item-wrapper {
          display: flex;
          align-items: center;
          justify-content: center;
          flex-wrap: wrap;
          gap: 6px;
          padding: 8px;
          background: #191c25;
          border-radius: 6px;
          width: 100%;
          max-width: 220px;
          min-height: 50px;
          box-sizing: border-box;
        }

        .item-wrapper img {
          max-width: 35px;
          max-height: 35px;
          width: 35px;
          height: 35px;
          object-fit: cover;
        }

        .item-details {
          font-size: 13px;
          margin-left: 0;
          width: 100%;
          max-width: 100%;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 2px;
          text-align: center;
        }

        .item-details-column {
          flex-direction: column;
          align-items: center;
          justify-content: center;
          width: 100%;
        }

        .item-text-centered {
          display: block;
          width: 100%;
          text-align: center;
          font-size: 12px;
          font-weight: 600;
          color: #e5e7eb;
          margin-bottom: 2px;
        }

        .item-value-flex {
          display: flex;
          align-items: center;
          gap: 4px;
        }

        .item-details p {
          margin: 2px 0;
          font-size: 12px;
          font-weight: 600;
          color: #e5e7eb;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          display: flex;
          align-items: center;
          gap: 4px;
        }

        .item-details img {
          height: 13px !important;
          width: 13px !important;
          min-width: 13px;
          min-height: 13px;
          margin-right: 2px;
        }

        .timer {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 6px 12px;
          background: #191c25;
          border-radius: 6px;
          font-variant-numeric: tabular-nums;
          font-size: 13px;
          font-weight: 600;
          color: #e5e7eb;
        }

        .claim {
          width: 100%;
          height: 34px;
          font-family: 'Montserrat', sans-serif;
          font-size: 11px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }

        .button-green {
          outline: unset;
          border: none;
          font-family: 'Montserrat', sans-serif;
          color: white;
          font-weight: 700;
          font-size: 12px;
          cursor: pointer;
          background: #05b427;
          border-radius: 6px;
          transition: all 0.2s ease;
        }

        .button-green:hover:not(:disabled) {
          transform: translateY(-1px);
        }

        .button-green:disabled {
          opacity: 0.5;
          cursor: not-allowed;
          background: #2a2d38;
          color: #737985;
        }

        .winner-banner {
          background: linear-gradient(
            90deg,
            rgba(34, 197, 94, 0.15) 0%,
            rgba(34, 197, 94, 0.05) 100%
          );
          border: 1px solid #22c55e;
          border-left: 3px solid #22c55e;
          padding: 8px 12px;
          border-radius: 6px;
          font-size: 12px;
          font-weight: 600;
          color: #22c55e;
          text-align: center;
          width: 100%;
        }

        .winner-display {
          display: flex;
          align-items: center;
          gap: 8px;
          justify-content: center;
          opacity: 0;
          transform: translateY(10px);
          transition:
            opacity 0.5s ease,
            transform 0.5s ease;
        }

        .winner-display.winner-loaded {
          opacity: 1;
          transform: translateY(0);
        }

        .winner-display img {
          width: 28px;
          height: 28px;
          border-radius: 50%;
          border: 2px solid #22c55e;
        }

        .fadein {
          animation: fadein 1s forwards ease;
        }

        @keyframes fadein {
          from {
            opacity: 0%;
          }
          to {
            opacity: 100%;
          }
        }
      `}</style>
    </>
  );
}

export default SidebarItemGiveaway;
