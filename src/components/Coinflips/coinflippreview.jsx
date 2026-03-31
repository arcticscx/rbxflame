import { createEffect, createSignal, For, onCleanup, Show } from 'solid-js';
import { useSearchParams } from '@solidjs/router';
import Avatar from '../Level/avatar';
import { authedAPI, createNotification } from '../../util/api';
import JoinCoinflip from './coinflipjoin';
import StyledTooltip from '../Tooltip/tooltip';
import Loader from '../Loader/loader';
import { getRarity } from '../../util/rarity.jsx';

function CoinflipPreview(props) {
  const [join, setJoin] = createSignal(false);
  const [viewing, setViewing] = createSignal(null);
  const flip = props?.flip;
  const creator = flip[flip.ownerSide];
  const [opponent, setOpponent] = createSignal(null);
  const [showWinner, setShowWinner] = createSignal(false);
  const [showWinnerEffect, setShowWinnerEffect] = createSignal(false);
  const [countdown, setCountdown] = createSignal(null);
  const [showFlipAnim, setShowFlipAnim] = createSignal(false);
  const [params, setParams] = useSearchParams();
  const [open, setOpen] = createSignal(false);

  function handleItemClick(itemId) {
    setParams({ itemModal: itemId });
  }

  createEffect(() => {
    if (props?.flip?.startedAt && props?.time < props?.flip?.endsAt) {
      const timer = setTimeout(() => setShowWinner(true), 0);
      onCleanup(() => clearTimeout(timer));
    }
  }, [flip.winnerSide]);

  // Track if countdown has started to prevent duplicate intervals
  const [countdownStarted, setCountdownStarted] = createSignal(false);
  const [winnerEffectStarted, setWinnerEffectStarted] = createSignal(false);

  createEffect(() => {
    // Start countdown when winner is determined and we haven't started yet
    // Only start if game hasn't ended yet
    if (
      props.flip?.winnerSide &&
      !countdownStarted() &&
      props?.time < props?.flip?.endsAt
    ) {
      setCountdownStarted(true);
      setCountdown(3);
      setShowFlipAnim(false);

      // Simple sequential timeouts
      setTimeout(() => setCountdown(2), 1000);
      setTimeout(() => setCountdown(1), 2000);
      setTimeout(() => {
        setCountdown(null);
        setShowFlipAnim(true);
      }, 3000);
    }
  });

  createEffect(() => {
    const isGameEnded = props?.time >= props?.flip?.endsAt;

    if (isGameEnded && props.flip?.winnerSide && !winnerEffectStarted()) {
      setWinnerEffectStarted(true);
      setShowFlipAnim(false); // Stop flip animation

      // Calculate how long ago the game ended (in milliseconds)
      const timeSinceEndMs = props?.time - props?.flip?.endsAt;
      const timeSinceEndSeconds = timeSinceEndMs / 1000;

      if (timeSinceEndSeconds >= 10) {
        // Game ended more than 10 seconds ago, don't show effect
        setShowWinnerEffect(false);
      } else {
        // Show effect for remaining time
        setShowWinnerEffect(true);
        const remainingTime = Math.max(0, (10 - timeSinceEndSeconds) * 1000);
        setTimeout(() => {
          setShowWinnerEffect(false);
        }, remainingTime);
      }
    }
  });

  function formatNumber(number, isUsd) {
    if (typeof number !== 'number' || isNaN(Number(number))) {
      return '';
    }

    if (isUsd) {
      return number.toFixed(2);
    } else {
      if (Math.abs(number) < 1000) {
        return number.toLocaleString();
      } else if (Math.abs(number) < 1000000) {
        return (number / 1000).toFixed(1).toLocaleString() + 'k';
      } else if (Math.abs(number) < 1000000000) {
        return (number / 1000000).toFixed(1).toLocaleString() + 'm';
      } else {
        return (number / 1000000000).toFixed(1).toLocaleString() + 'b';
      }
    }
  }

  function calculateRange(amount, isUsd) {
    if (amount === undefined || amount === null || isNaN(amount)) {
      return '0 - 0';
    }

    const totalAmount = Math.floor(amount);
    const lowerBound = Math.floor(totalAmount * 0.9);
    const upperBound = Math.floor(totalAmount * 1.1);

    const formattedLowerBound = formatNumber(lowerBound, isUsd);
    const formattedUpperBound = formatNumber(upperBound, isUsd);

    if (isUsd) {
      return `${totalAmount.toFixed(2).toLocaleString()}`;
    } else {
      return `${formattedLowerBound} - ${formattedUpperBound}`;
    }
  }

  const convertValueToDollars = (amount, unitPerDollar = 1) => {
    return amount * unitPerDollar;
  };

  async function deleteCoinfip(id) {
    try {
      const response = await authedAPI(`/coinflip/${id}`, 'DELETE', null, true);
      if (response.success) {
        createNotification('success', 'Successfully cancelled the coinflip.');
      }
    } catch (e) {
      console.error(e);
    }
  }

  if (!props?.flip) {
    return null;
  }

  function getOppSide() {
    if (props?.flip?.ownerSide == 'blue') {
      return 'orange';
    } else {
      return 'blue';
    }
  }

  createEffect(() => {
    if (!opponent()) {
      setOpponent(props?.flip[getOppSide()]);
    } else {
      //
    }
  });

  return (
    <>
      {join() && (
        <JoinCoinflip
          close={() => setJoin(false)}
          setViewing={setViewing}
          side={props?.flip?.id}
          allowedTypes={props?.flip?.allowedTypes}
          usd={props?.flip?.usd}
          amount={props?.flip?.amount}
          currencyType={props?.flip?.currencyType}
        />
      )}

      <div
        class={`coinflip-preview-container ${
          props?.isRemoving ? 'slide-out' : ''
        }`}
      >
        {/* Players Row at Top */}
        <div className="players-row">
          <div
            onClick={() => setParams({ user: creator?.id })}
            className="player-avatar"
          >
            <Avatar
              id={creator?.id}
              xp={creator?.xp}
              isWinner={
                flip.ownerSide == flip.winnerSide &&
                props?.time >= props?.flip?.endsAt
              }
              winnerColor={flip.winnerSide}
              height="56"
            />
            <img
              className="coin-badge"
              src={`/assets/icons/${props?.flip?.ownerSide}coin.png`}
              height="24"
              width="24"
              alt={props?.flip?.ownerSide}
            />
          </div>

          <div className="vs-divider">
            {countdown() !== null && props?.time < props?.flip?.endsAt ? (
              <div className="countdown-circle">
                <div className="countdown-number-small">{countdown()}</div>
              </div>
            ) : props?.time >= props?.flip?.endsAt &&
              props.flip?.winnerSide &&
              !showWinnerEffect() ? (
              <div className="winner-coin-badge">
                <img
                  src={`/assets/icons/${flip.winnerSide}coin.png`}
                  height="40"
                  width="40"
                />
              </div>
            ) : (
              'VS'
            )}
          </div>

          {opponent() ? (
            <div
              onClick={() => setParams({ user: opponent().id })}
              className="player-avatar"
            >
              <Avatar
                id={opponent().id}
                xp={opponent().xp}
                isWinner={
                  flip.winnerSide != null &&
                  flip.winnerSide != flip.ownerSide &&
                  props?.time >= props?.flip?.endsAt
                }
                winnerColor={flip.winnerSide}
                height="56"
              />
              <img
                className="coin-badge"
                src={`/assets/icons/${getOppSide()}coin.png`}
                height="24"
                width="24"
                alt={getOppSide()}
              />
            </div>
          ) : (
            <div className="player-avatar empty">
              <div className="empty-avatar">?</div>
              <img
                className="coin-badge"
                src={`/assets/icons/${getOppSide()}coin.png`}
                height="24"
                width="24"
                alt={getOppSide()}
              />
            </div>
          )}
        </div>

        {/* Items Section */}
        <div className="items-section">
          <Show when={!props.usd}>
            <Show when={creator.items} fallback={<Loader />}>
              {creator.items
                .concat(opponent() ? opponent().items : [])
                .sort((a, b) => b.value - a.value)
                .slice(0, 4)
                .map((item, index) => (
                  <div
                    key={index}
                    className={'item-card ' + getRarity(item.value, item.game)}
                    onClick={() => handleItemClick(item.game_name)}
                    style={{ cursor: 'pointer' }}
                  >
                    <StyledTooltip content={item.name} class="tooltip-button">
                      <img
                        src={item.image_url}
                        height={item.game.toLowerCase() === 'dahood' ? 28 : 38}
                        alt={item.name}
                      />
                    </StyledTooltip>
                  </div>
                ))}
              <Show
                when={
                  creator.items.concat(opponent() ? opponent().items : [])
                    .length > 4
                }
              >
                <div className="item-card extra">
                  +
                  {creator.items.concat(opponent() ? opponent().items : [])
                    .length - 4}
                </div>
              </Show>
            </Show>
          </Show>
        </div>

        {/* Value Display */}
        <div className="game-value">
          {props.flip.usd ? (
            props.flip.currencyType === 'gems' ? (
              <div className="gem-icon">
                <img src="/assets/icons/gem.svg" height="18" />
              </div>
            ) : (
              <div className="dollar-icon">
                <img src="/assets/icons/balance-coin.svg" height="20" />
              </div>
            )
          ) : (
            <img src="/assets/icons/coin.svg" height="14" />
          )}
          <span
            className={props.flip.currencyType === 'gems' ? 'gems-text' : ''}
          >
            {props.flip.usd
              ? props.flip.currencyType === 'gems'
                ? (props?.flip?.amount * (opponent() ? 2 : 1)).toLocaleString()
                : convertValueToDollars(
                    props?.flip?.amount * (opponent() ? 2 : 1)
                  ).toFixed(2)
              : formatNumber(props?.flip?.amount * (opponent() ? 2 : 1), false)}
          </span>
        </div>

        {/* Action Buttons */}
        <Show when={!opponent() && !props?.flip?.startedAt}>
          <Show when={props?.user?.id === creator?.id}>
            <button
              className="cancel-btn"
              onClick={() => deleteCoinfip(props?.flip?.id)}
            >
              Cancel
            </button>
          </Show>
          <Show when={props?.user?.id !== creator?.id && props?.user}>
            <button
              className="join-btn"
              onClick={async () => {
                if (props?.flip?.usd) {
                  // For USD flips, join directly without opening modal
                  try {
                    const res = await authedAPI(
                      `/coinflip/${props?.flip?.id}/join`,
                      'POST',
                      JSON.stringify({ balance: true }),
                      true
                    );

                    if (res.success) {
                      createNotification(
                        'success',
                        'Successfully joined the coinflip game.'
                      );
                    }
                  } catch (e) {
                    console.error('Failed to join coinflip:', e);
                  }
                } else {
                  // For item flips, open the modal
                  setJoin(true);
                }
              }}
            >
              Join
            </button>
          </Show>
        </Show>

        <button className="view-btn" onClick={props.click}>
          <svg width="16" height="12" viewBox="0 0 14 10" fill="none">
            <path
              d="M7 0.701965C4.32515 0.701965 1.89946 2.1654 0.109543 4.54241C-0.0365143 4.73715 -0.0365143 5.00922 0.109543 5.20396C1.89946 7.58383 4.32515 9.04726 7 9.04726C9.67485 9.04726 12.1005 7.58383 13.8905 5.20682C14.0365 5.01208 14.0365 4.74001 13.8905 4.54527C12.1005 2.1654 9.67485 0.701965 7 0.701965ZM7.19188 7.81294C5.41628 7.92463 3.94998 6.4612 4.06168 4.68274C4.15332 3.21644 5.34182 2.02793 6.80812 1.93629C8.58372 1.8246 10.05 3.28803 9.93832 5.06649C9.84382 6.52993 8.65531 7.71843 7.19188 7.81294ZM7.1031 6.45547C6.14657 6.51561 5.35614 5.72805 5.41915 4.77152C5.46783 3.98109 6.10934 3.34245 6.89976 3.2909C7.8563 3.23076 8.64672 4.01832 8.58372 4.97485C8.53217 5.76814 7.89066 6.40678 7.1031 6.45547Z"
              fill="currentColor"
            />
          </svg>
        </button>

        {/* Flipping Overlay */}
        {props?.flip?.startedAt &&
          props?.time < props?.flip?.endsAt &&
          props.flip?.winnerSide &&
          showFlipAnim() && (
            <div className="flip-overlay">
              <div className="flip-blur-bg"></div>
              <div className="flip-animation-container">
                <video autoplay muted playsinline className="flip-video">
                  <source
                    src={`/assets/animations/${flip.winnerSide}anim${Math.random() < 0.5 ? '1' : '2'}.webm`}
                    type="video/webm"
                  />
                </video>
              </div>
            </div>
          )}

        {/* Winner Display */}
        {props?.time >= props?.flip?.endsAt &&
          props.flip?.winnerSide &&
          showWinnerEffect() && (
            <div className="winner-overlay">
              <div className="winner-blur-bg"></div>
              <div className="winner-content">
                <div className="winner-coin">
                  <img
                    src={`/assets/icons/${flip.winnerSide}coin.png`}
                    height="80"
                    width="80"
                  />
                </div>
                <div className={`winner-text ${flip.winnerSide}`}>
                  {flip.winnerSide === 'blue' ? 'ICE' : 'FIRE'} WINS!
                </div>
              </div>
            </div>
          )}
      </div>

      <style jsx>{`
        .coinflip-preview-container {
          position: relative;
          display: flex;
          flex-direction: column;
          gap: 12px;
          padding: 20px 16px 60px 16px;
          background: #1f2229;
          border: 1px solid #2a2d38;
          border-radius: 10px;
          transition: all 0.3s ease;
          width: 100%;
          box-sizing: border-box;
        }

        .coinflip-preview-container:hover {
          border-color: #34373e;
          box-shadow: 0 4px 16px rgba(0, 0, 0, 0.2);
        }

        .coinflip-preview-container.slide-out {
          transform: translateX(100%);
          opacity: 0;
        }

        .players-row {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 20px;
        }

        .player-avatar {
          position: relative;
          cursor: pointer;
          transition: transform 0.2s ease;
        }

        .player-avatar:hover {
          transform: scale(1.05);
        }

        .player-avatar.empty {
          cursor: default;
        }

        .player-avatar.empty:hover {
          transform: none;
        }

        .empty-avatar {
          width: 56px;
          height: 56px;
          border-radius: 50%;
          background: #191c25;
          border: 2px solid #2a2d38;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #737985;
          font-size: 24px;
          font-weight: 700;
          font-family: 'Montserrat', sans-serif;
        }

        .coin-badge {
          position: absolute;
          bottom: -4px;
          right: -4px;
          border: 2px solid #1f2229;
          border-radius: 50%;
          background: #1f2229;
          z-index: 1;
        }

        .vs-divider {
          color: #737985;
          font-size: 12px;
          font-weight: 700;
          font-family: 'Montserrat', sans-serif;
          letter-spacing: 0.5px;
        }

        .items-section {
          display: flex;
          align-items: center;
          gap: 6px;
          justify-content: center;
          min-height: 65px;
          flex-wrap: wrap;
          padding: 8px 0;
          margin-bottom: 8px;
        }

        .item-card {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 52px;
          height: 52px;
          background: #191c25;
          border: 1.5px solid #2a2d38;
          border-radius: 8px;
          transition: all 0.2s ease;
          position: relative;
          overflow: hidden;
          flex-shrink: 0;
        }

        .item-card:hover {
          transform: translateY(-2px);
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
          border-color: #4a4d58;
        }

        .item-card.extra {
          background: #191c25;
          color: #737985;
          font-size: 13px;
          font-weight: 700;
          font-family: 'Montserrat', sans-serif;
        }

        .item-card.gray {
          border-color: rgba(169, 181, 210, 0.4);
          box-shadow: inset 0 0 20px rgba(169, 181, 210, 0.05);
        }

        .item-card.bluey {
          border-color: rgba(0, 119, 219, 0.5);
          box-shadow: inset 0 0 20px rgba(0, 119, 219, 0.08);
        }

        .item-card.blue {
          border-color: rgba(0, 119, 219, 0.5);
          box-shadow: inset 0 0 20px rgba(0, 119, 219, 0.08);
        }

        .item-card.pink {
          border-color: rgba(220, 95, 222, 0.5);
          box-shadow: inset 0 0 20px rgba(220, 95, 222, 0.08);
        }

        .item-card.orange {
          border-color: rgba(255, 81, 65, 0.5);
          box-shadow: inset 0 0 20px rgba(255, 81, 65, 0.08);
        }

        .item-card.gold {
          border-color: rgba(255, 153, 1, 0.6);
          box-shadow: inset 0 0 20px rgba(255, 153, 1, 0.1);
        }

        .item-card.red {
          border-color: rgba(248, 35, 35, 0.5);
          box-shadow: inset 0 0 20px rgba(248, 35, 35, 0.08);
        }

        .item-card.mythic {
          border-color: rgba(138, 43, 226, 0.6);
          box-shadow: inset 0 0 20px rgba(138, 43, 226, 0.1);
          background: linear-gradient(135deg, rgba(138, 43, 226, 0.1) 0%, rgba(75, 0, 130, 0.05) 100%);
        }

        .bottom-section {
          display: flex;
          flex-direction: column;
          gap: 12px;
          margin-top: auto;
          width: 100%;
        }

        .game-value {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          width: 100%;
        }

        .game-value span {
          color: #05b427;
          font-size: 14px;
          font-weight: 700;
          font-family: 'Montserrat', sans-serif;
          white-space: nowrap;
        }

        .view-btn {
          position: absolute;
          bottom: 8px;
          left: 8px;
          width: 28px;
          height: 28px;
          padding: 0;
          background: transparent !important;
          border: none;
          border-radius: 4px;
          color: #737985;
          cursor: pointer;
          transition: all 0.2s ease;
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1;
        }

        .view-btn svg {
          width: 20px;
          height: 20px;
        }

        .view-btn:hover {
          color: #e4e6eb;
          background: rgba(255, 255, 255, 0.05) !important;
        }

        .view-btn:active {
          transform: translateY(1px);
        }

        .join-btn, .cancel-btn {
          position: absolute;
          bottom: 12px;
          right: 12px;
          padding: 8px 16px;
          border: none;
          border-radius: 6px;
          font-size: 13px;
          font-weight: 600;
          font-family: 'Montserrat', sans-serif;
          cursor: pointer;
          transition: all 0.2s ease;
          min-width: 80px;
          text-align: center;
        }

        .join-btn {
          background: #05b427;
          color: white;
        }

        .join-btn:hover {
          transform: translateY(-1px);
        }

        .cancel-btn {
          background: rgba(248, 35, 35, 0.15);
          color: #ff4343;
          border: 1px solid rgba(248, 35, 35, 0.4);
        }

        .cancel-btn:hover {
          background: rgba(248, 35, 35, 0.25);
          transform: translateY(-1px);
        }

        .status-badge {
          position: absolute;
          top: 12px;
          left: 12px;
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 6px 14px;
          border-radius: 6px;
          font-size: 11px;
          font-weight: 700;
          font-family: 'Montserrat', sans-serif;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }

        .status-badge.rolling {
          background: rgba(255, 193, 7, 0.15);
          color: #ffc107;
          border: 1px solid rgba(255, 193, 7, 0.4);
        }

        .status-badge.winner-orange {
          background: rgba(240, 91, 26, 0.15);
          color: #f05b1a;
          border: 1px solid rgba(240, 91, 26, 0.4);
        }

        .status-badge.winner-blue {
          background: rgba(26, 96, 231, 0.15);
          color: #1a60e7;
          border: 1px solid rgba(26, 96, 231, 0.4);
        }

        .flip-overlay {
          position: absolute;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 10px;
          overflow: hidden;
          z-index: 10;
        }

        .flip-blur-bg {
          position: absolute;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          backdrop-filter: blur(8px);
          background: rgba(31, 34, 41, 0.85);
        }

        .flip-animation-container {
          position: relative;
          z-index: 11;
          display: flex;
          align-items: center;
          justify-content: center;
          animation: fadeIn 0.3s ease-in;
        }

        .countdown-circle {
          display: flex;
          align-items: center;
          justify-content: center;
          background: #2a2d38;
          border-radius: 50%;
          width: 40px;
          height: 40px;
        }

        .winner-coin-badge {
          display: flex;
          align-items: center;
          justify-content: center;
          animation: fadeIn 0.3s ease-in;
        }

        .winner-coin-badge img {
          filter: drop-shadow(0 4px 8px rgba(0, 0, 0, 0.4));
        }

        .countdown-number-small {
          font-size: 20px;
          font-weight: 700;
          font-family: 'Montserrat', sans-serif;
          color: #ffffff;
          line-height: 1;
          animation: countdownPulse 1s ease-out;
        }

        @keyframes countdownPulse {
          0% {
            transform: scale(0.5);
            opacity: 0;
          }
          50% {
            transform: scale(1.15);
            opacity: 1;
          }
          100% {
            transform: scale(1);
            opacity: 1;
          }
        }

        .flip-video {
          width: 250px;
          height: 250px;
          object-fit: contain;
          filter: drop-shadow(0 12px 32px rgba(0, 0, 0, 0.8));
        }

        .winner-overlay {
          position: absolute;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 10px;
          overflow: hidden;
          z-index: 20;
        }

        .winner-blur-bg {
          position: absolute;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          backdrop-filter: blur(8px);
          background: rgba(31, 34, 41, 0.9);
        }

        .winner-content {
          position: relative;
          z-index: 5;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 20px;
          animation: bounceIn 0.6s cubic-bezier(0.68, -0.55, 0.265, 1.55);
        }

        .winner-coin {
          animation: spin-in 0.8s ease-out;
        }

        .winner-coin img {
          filter: drop-shadow(0 8px 32px rgba(0, 0, 0, 0.6));
        }

        .winner-text {
          font-size: 24px;
          font-weight: 800;
          font-family: 'Montserrat', sans-serif;
          letter-spacing: 2px;
          text-transform: uppercase;
          text-shadow: 0 4px 12px rgba(0, 0, 0, 0.8);
          animation: glow-pulse 2s ease-in-out infinite;
        }

        .winner-text.orange {
          color: #f05b1a !important;
          text-shadow: 0 0 20px rgba(240, 91, 26, 0.6), 0 4px 12px rgba(0, 0, 0, 0.8);
        }

        .winner-text.blue {
          color: #1a60e7 !important;
          text-shadow: 0 0 20px rgba(26, 96, 231, 0.6), 0 4px 12px rgba(0, 0, 0, 0.8);
        }

        @keyframes fadeIn {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }

        @keyframes fadeOut {
          from {
            opacity: 1;
          }
          to {
            opacity: 0;
          }
        }

        @keyframes pulse-scale {
          0%, 100% {
            transform: scale(1);
          }
          50% {
            transform: scale(1.05);
          }
        }

        @keyframes bounceIn {
          0% {
            transform: scale(0.3);
            opacity: 0;
          }
          50% {
            transform: scale(1.05);
          }
          70% {
            transform: scale(0.9);
          }
          100% {
            transform: scale(1);
            opacity: 1;
          }
        }

        @keyframes spin-in {
          0% {
            transform: rotate(0deg) scale(0.3);
            opacity: 0;
          }
          60% {
            transform: rotate(360deg) scale(1.1);
          }
          100% {
            transform: rotate(360deg) scale(1);
            opacity: 1;
          }
        }

        @keyframes glow-pulse {
          0%, 100% {
            opacity: 1;
          }
          50% {
            opacity: 0.8;
          }
        }

        .view-btn {
          position: absolute;
          bottom: 12px;
          right: 12px;
          background: transparent;
          border: none;
          padding: 6px;
          cursor: pointer;
          color: #737985;
          transition: all 0.2s ease;
          border-radius: 6px;
        }

        .tooltip-button {
          background: none;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        @media (max-width: 900px) {
          .coinflip-preview-container {
            padding: 16px;
            gap: 12px;
          }

          .players-row {
            gap: 16px;
          }

          .items-section {
            gap: 6px;
          }

          .view-btn {
            width: 32px;
            height: 32px;
            bottom: 12px;
            left: 12px;
            background: rgba(26, 29, 36, 0.9) !important;
            border: 1px solid #2a2d38;
          }

          .view-btn svg {
            width: 18px;
            height: 18px;
          }
        }

        .button-blue {
          outline: unset;
          border: unset;

          font-family: 'Montserrat', sans-serif;
          color: white;
          font-weight: 500;
          font-size: 13px;
          cursor: pointer;

          background: linear-gradient(#1a60e7, #1a60e7) padding-box,
            linear-gradient(to bottom, #4098ff, #2c79ee) border-box;
          background-blend-mode: overlay, normal;
          box-shadow: 0 0 31px #8b75ff2e;
          border: 1px solid transparent;
          border-radius: 5px;
          transition: background-color 0.3s;
        }

        .button-orange.winner {
          outline: unset;
          border: unset;

          font-family: 'Montserrat', sans-serif;
          color: white;
          font-weight: 500;
          font-size: 13px;
          cursor: pointer;

          background: rgba(248, 35, 35, 0.35);
          background-blend-mode: overlay, normal;
          box-shadow: 0 0 31px #8b75ff2e;
          border: 1px solid #9a3859;
          border-radius: 5px;
          transition: background-color 0.3s;
          box-shadow: 0 0 25px rgba(248, 35, 35, 0.25);
          span {
            color: #ff4343;
          }
        }

        .button-blue.winner {
          background: rgba(0, 119, 219, 0.35);
          border: 1px solid #2f85ce;
          box-shadow: 0 0 25px rgba(0, 119, 219, 0.25);
          span {
            color: #2496fe;
          }
        }

        .winner {
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: default;
          height: 40px;
        }

        .join {
          width: 150px;
          height: 40px;

          position: relative;

          font-size: 14px;
        }

        .item-content {
          display: flex;
          align-items: center;
          justify-content: center;
          position: relative;
          min-width: 45px;
          min-height: 45px;
          padding: 8px;
          border-radius: 6px;
          background: #1f2229;
          border: 1px solid #2a2d38;
          transition: transform 0.2s ease, border-color 0.2s ease;
        }

        .item-content:hover {
          transform: translateY(-2px);
          border-color: #34373e;
        }

        .item-content.bluey {
          border-color: rgba(0, 119, 219, 0.5);
          background: rgba(0, 119, 219, 0.1);
        }

        .item-content.blue {
          border-color: rgba(0, 119, 219, 0.5);
          background: rgba(0, 119, 219, 0.1);
        }

        .item-content.gray {
          border-color: rgba(169, 181, 210, 0.5);
          background: rgba(169, 181, 210, 0.1);
        }

        .item-content.pink {
          border-color: rgba(220, 95, 222, 0.5);
          background: rgba(220, 95, 222, 0.1);
        }

        .item-content.orange {
          border-color: rgba(255, 81, 65, 0.5);
          background: rgba(255, 81, 65, 0.1);
        }

        .item-content.gold {
          border-color: rgba(255, 153, 1, 0.5);
          background: rgba(255, 153, 1, 0.1);
        }

        .item-content.red {
          border-color: rgba(248, 35, 35, 0.5);
          background: rgba(248, 35, 35, 0.1);
        }

        .item-content.mythic {
          border-color: rgba(138, 43, 226, 0.6);
          background: linear-gradient(135deg, rgba(138, 43, 226, 0.15) 0%, rgba(75, 0, 130, 0.08) 100%);
        }

        .image-main {
          position: relative;
          z-index: 1;
        }
          }
        }

        .username {
          color: #fff;
          font-weight: 600;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .value {
          height: 30px;
          padding: 0 10px;
        }

        .controls {
          display: flex;
          width: 100%;
          gap: 8px;
          justify-content: flex-end;
          align-items: center;
        }

        .winner {
          display: flex;
          align-items: center;
          gap: 6px;

          padding: 0 6px;
          border-radius: 3px;
          height: 40px;

          font-size: 13px;
          font-weight: 600;
        }

        .winner p {
          margin-top: -2px;
        }

        .winner.blue {
          color: #4171ec;
          border: transparent;
          background: transparent;
        }

        .winner.orange {
          color: #ec4b45;
          border: transparent;
          background: transparent;
        }

        .view {
          display: flex;
          align-items: center;
          justify-content: center;
          height: 30px;
          width: 30px;
          position: relative;
          border-radius: 500px;
        }

        .otherPlayer {
          display: flex;
          align-items: center;
          justify-content: center;
          min-width: 60px;
          height: 60px;
          background: radial-gradient(
              144.25% 102.12% at 53.73% -2.06%,
              rgba(169, 188, 210, 0.2) 0%,
              rgba(0, 0, 0, 0) 100%
            ),
            #2c2d5a;
          border-radius: 1000px;
          position: relative;
          padding: 0px 0px 0px 0px;
        }

        .unknown {
          text-align: center;
          font-weight: 500;
          font-size: 16px;
          color: #fff;
        }

        .image-main {
          position: relative;
          z-index: 1;
        }

        .image-blur {
          position: absolute;
          left: 50%;
          top: 50%;
          transform: translate(-50%, -50%);
          width: 100%;
          height: 100%;
          display: flex;
          justify-content: center;
          align-items: center;
          img {
            position: absolute;
            filter: blur(10px);
          }
        }

        .dollar {
          display: flex;
          align: center;
          margin-right: -5px;
        }

        .dollar-icon {
          position: relative;
          top: 4px;
          margin-right: -3px;
        }

        .gem-icon {
          position: relative;
          top: 3px;
          margin-right: -2px;
        }

        .gems-text {
          color: #FFF !important;
        }

        @media only screen and (max-width: 700px) {
          //.user {
          //  flex-direction: column;
          //}
          .coinflip-preview-container {
            gap: 10px;
            padding: 7px;
          }

          .controls {
            max-width: unset;
            width: fit-content;
          }

          .join {
            max-width: 100px;
            height: 22px;
            font-size: 10px;
          }

          .view {
            width: 22px;
            height: 22px;
          }

          .value {
            font-size: 10px;
            height: 22px;
            padding: 0 6px;
          }

          .coin {
            height: 11px;
            width: 11px;
          }

        .dollar-icon {
          margin-right: -6px;
        }

          .small img {
            height: 28px;
          }

          .name {
            color: #ada3ef;
            text-align: center;
            font-size: 12px;
            font-weight: 700;
          }

          .horz {
            display: flex;
            align-items: center;
            gap: 8px;

            color: #fff;
            font-size: 13px;
            font-weight: 700;
          }
        }
      `}</style>
    </>
  );
}

export default CoinflipPreview;
