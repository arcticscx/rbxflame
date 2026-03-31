import Level from '../Level/level';
import { createEffect, createSignal, onCleanup } from 'solid-js';
import LimitedItem from '../Items/limiteditem';
import JoinCoinflip from './coinflipjoin';
import { useWebsocket } from '../../contexts/socketprovider';
import ProvablyFairModal from '../ProvablyFair/provablymodal';
import ItemModal from './itemmodal';
import { useSearchParams } from '@solidjs/router';
import { createNotification } from '../../util/api';

function CoinflipModal(props) {
  const [ws] = useWebsocket();
  const [searchParams, setSearchParams] = useSearchParams();
  const opponentCoin = props?.cf?.ownerSide === 'orange' ? 'blue' : 'orange';
  const creator = props?.cf[props?.cf?.ownerSide];
  const [opponent, setOpponent] = createSignal(props?.cf[opponentCoin]);
  const [opponentItems, setOpponentItems] = createSignal(null);
  const [animation, setAnimation] = createSignal(null);
  const [isSpinning, setIsSpinning] = createSignal(false);
  const [showWinner, setShowWinner] = createSignal(false);
  const [winnerSide, setWinnerSide] = createSignal(props?.cf?.winnerSide);
  const [timer, setTimer] = createSignal(0);
  const [join, setJoin] = createSignal(false);
  const [viewing, setViewing] = createSignal(null);
  const [showProvablyFairModal, setShowProvablyFairModal] = createSignal(false);
  const [timeText, setTimeText] = createSignal('');

  console.log(props?.cf);

  const openProvablyFairModal = () => {
    setShowProvablyFairModal(true);
  };

  const closeProvablyFairModal = () => {
    setShowProvablyFairModal(false);
  };

  const handleItemClick = (item) => {
    setSearchParams({ itemModal: item.name });
  };

  const handleUserClick = (userId) => {
    setSearchParams({ user: userId });
  };

  const playCoinTossSound = () => {
    const coinTossAudio = document.getElementById('coinTossSound');
    if (coinTossAudio) {
      coinTossAudio.currentTime = 0;
      coinTossAudio.play().catch((error) => {
        console.log('Audio play failed:', error);
      });
    }
  };

  let duration = 20;
  // let end = Date.now() + duration;
  createEffect(() => {
    if (!ws() || !ws().connected) return;

    setOpponent(props?.cf[opponentCoin]);

    const items = props?.cf?.[opponentCoin]?.items;

    if (items !== undefined) {
      setOpponentItems(items);
    }

    if (props?.cf?.winnerSide && !animation()) {
      setWinnerSide(props?.cf?.winnerSide);

      // Check if flip ended more than 8 seconds ago
      const timeSinceEnd = Date.now() - new Date(props?.cf?.endsAt).getTime();
      const shouldSkipAnimation = timeSinceEnd > 8000;

      if (shouldSkipAnimation) {
        // Skip countdown and animation, show winner immediately
        setShowWinner(true);
      } else {
        // Show countdown and animation for recent flips
        setIsSpinning(true);
        setTimer(3);

        let countdown = setInterval(() => {
          setTimer((t) => {
            if (t <= 1) {
              clearInterval(countdown);
              const animVariant = Math.random() < 0.5 ? 'anim1' : 'anim2';
              setAnimation(props?.cf?.winnerSide + animVariant);
              playCoinTossSound();
              return 0;
            }
            return t - 1;
          });
        }, 1000);
      }
    }

    const handleJoinUpdate = (newFlips) => {
      const updatedFlip = newFlips.find((flip) => flip.id === props.cf?.id);

      if (updatedFlip) {
        const updatedOpponentCoin =
          updatedFlip.ownerSide === 'orange' ? 'blue' : 'orange';
        setOpponent(updatedFlip[updatedOpponentCoin]);
        setOpponentItems(updatedFlip[updatedOpponentCoin]?.items);
        if (updatedFlip.winnerSide && !animation()) {
          setWinnerSide(updatedFlip.winnerSide);

          // Check if flip ended more than 8 seconds ago
          const timeSinceEnd =
            Date.now() - new Date(updatedFlip.endsAt).getTime();
          const shouldSkipAnimation = timeSinceEnd > 8000;

          if (shouldSkipAnimation) {
            // Skip countdown and animation, show winner immediately
            setShowWinner(true);
          } else {
            // Show countdown and animation for recent flips
            setIsSpinning(true);
            setTimer(3);

            let countdown = setInterval(() => {
              setTimer((t) => {
                if (t <= 1) {
                  clearInterval(countdown);
                  const animVariant = Math.random() < 0.5 ? 'anim1' : 'anim2';
                  setAnimation(updatedFlip.winnerSide + animVariant);
                  playCoinTossSound();
                  return 0;
                }
                return t - 1;
              });
            }, 1000);

            onCleanup(() => clearInterval(countdown));
          }
        }
      }
    };

    ws().on('coinflip:updatejoin', handleJoinUpdate);

    return () => {
      ws().off('coinflip:updatejoin', handleJoinUpdate);
    };
  });

  // timer()
  function isLoser(side) {
    if (!showWinner() || !winnerSide()) return false;
    return side !== winnerSide();
  }

  function isWinner(side) {
    if (!showWinner() || !winnerSide()) return false;
    return side === winnerSide();
  }

  const ownerItems = creator.items;

  const handleJoin = () => {
    setJoin(true);
  };

  function getCoinRarity(amount) {
    if (amount < 7) {
      return 'gray';
    } else if (amount < 30) {
      return 'blue-coin';
    } else if (amount < 50) {
      return 'pink';
    } else if (amount < 150) {
      return 'red';
    } else if (amount < 10000) {
      return 'gold';
    }
    return 'gold';
  }

  function getGemRarity(amount) {
    // 1000 gems = $3, min bet is 500 gems
    if (amount < 2000) {
      return 'gray';
    } else if (amount < 5000) {
      return 'blue-coin';
    } else if (amount < 17000) {
      return 'pink';
    } else if (amount < 50000) {
      return 'red';
    } else {
      return 'gold';
    }
  }

  function timeAgo(date) {
    const now = new Date();
    const seconds = Math.floor((now - new Date(date)) / 1000);

    let interval = Math.floor(seconds / 31536000);
    if (interval >= 1)
      return `${interval} year${interval === 1 ? '' : 's'} ago`;

    interval = Math.floor(seconds / 2592000);
    if (interval >= 1)
      return `${interval} month${interval === 1 ? '' : 's'} ago`;

    interval = Math.floor(seconds / 86400);
    if (interval >= 1) return `${interval} day${interval === 1 ? '' : 's'} ago`;

    interval = Math.floor(seconds / 3600);
    if (interval >= 1)
      return `${interval} hour${interval === 1 ? '' : 's'} ago`;

    interval = Math.floor(seconds / 60);
    if (interval >= 1)
      return `${interval} minute${interval === 1 ? '' : 's'} ago`;

    return 'less than a minute ago';
  }

  const formatDate = (date) => {
    return new Date(date).toLocaleString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  };

  const updateTimeText = () => {
    if (props.cf?.startedAt) {
      setTimeText(`Ended ${timeAgo(props.cf.startedAt)}`);
    } else if (props.cf?.createdAt) {
      setTimeText(`Created on ${formatDate(props.cf.createdAt)}`);
    } else {
      setTimeText('Date not available');
    }
  };

  const intervalId = setInterval(updateTimeText, 60000);
  onCleanup(() => clearInterval(intervalId));

  updateTimeText();

  const handleShare = () => {
    const coinflipId = props.cf?.id;
    if (!coinflipId) {
      createNotification('error', 'Unable to share this coinflip');
      return;
    }

    const shareUrl = `${window.location.origin}/coinflip?replay=${coinflipId}`;

    navigator.clipboard
      .writeText(shareUrl)
      .then(() => {
        createNotification('success', 'Coinflip link copied to clipboard!');
      })
      .catch(() => {
        createNotification('error', 'Failed to copy link');
      });
  };

  return (
    <>
      {join() && (
        <JoinCoinflip
          close={() => setJoin(false)}
          setViewing={setViewing}
          side={props?.flip?.id}
          usd={props?.flip?.usd}
          amount={props?.flip?.amount}
          currencyType={props?.flip?.currencyType}
        />
      )}

      {showProvablyFairModal() && (
        <ProvablyFairModal close={closeProvablyFairModal} cf={props.cf} />
      )}

      {searchParams.itemModal && <ItemModal />}

      <div class="modal fadein" onClick={() => props.close()}>
        <div class="coinflip-container" onClick={(e) => e.stopPropagation()}>
          <div class="modal-header">
            <img
              src="/assets/logo/nav-logo.png"
              alt="Logo"
              class="header-logo"
            />
            <button class="close-button" onClick={() => props.close()}>
              ×
            </button>
          </div>
          <div class="header">
            {' '}
            <div class="user">
              <div
                class="avatar-container"
                onClick={() => handleUserClick(creator?.id)}
                style="cursor: pointer;"
              >
                <img
                  class={
                    'avatar ' +
                    (isLoser(props?.cf?.ownerSide) ? 'gray' : '') +
                    (isWinner(props?.cf?.ownerSide) ? props?.cf?.ownerSide : '')
                  }
                  src={`${import.meta.env.VITE_SERVER_URL}/user/${
                    creator?.id
                  }/img`}
                  height="65"
                  width="65"
                  alt=""
                />
                <img
                  class={
                    'coin ' + (isLoser(props?.cf?.ownerSide) ? 'gray' : '')
                  }
                  src={`/assets/icons/${props?.cf?.ownerSide}coin.png`}
                  height="24"
                  width="24"
                  alt={props?.cf?.ownerSide}
                />
              </div>

              <div
                class={'name ' + (isLoser(props?.cf?.ownerSide) ? 'loser' : '')}
              >
                <p>{creator?.username}</p>
                <Level xp={creator?.xp} />
              </div>

              {/*<p
                class={
                  'percent ' + (isLoser(props?.cf?.ownerSide) ? 'loser' : '')
                }
              >
                {opponent() ? '50%' : '100%'}
              </p>*/}
            </div>
            <div className="center">
              {timer() > 0 && !animation() ? (
                <p class="countdown">{timer()}</p>
              ) : !animation() ? (
                <img
                  src="/assets/icons/versus.svg"
                  alt="VS"
                  class="versus-icon"
                />
              ) : (
                <></>
              )}
              <div className="video-container">
                <video
                  src={`/assets/animations/${animation()}.webm`}
                  autoPlay={true}
                  className="anim"
                  onEnded={() => {
                    setIsSpinning(false);
                    setShowWinner(true);
                  }}
                  style={{
                    height: '200px',
                  }}
                  playsInline
                  muted
                ></video>
              </div>
            </div>
            <div class="user">
              <div
                class="avatar-container"
                onClick={() => opponent() && handleUserClick(opponent().id)}
                style={opponent() ? 'cursor: pointer;' : ''}
              >
                {opponent() ? (
                  <img
                    class={
                      'avatar ' +
                      (isLoser(opponentCoin) ? 'gray' : '') +
                      (isWinner(opponentCoin) ? opponentCoin : '')
                    }
                    src={`${import.meta.env.VITE_SERVER_URL}/user/${
                      opponent().id
                    }/img`}
                    height="65"
                    width="65"
                    alt=""
                  />
                ) : (
                  <p class="nouser">?</p>
                )}

                <img
                  class={'coin left ' + (isLoser(opponentCoin) ? 'gray' : '')}
                  src={`/assets/icons/${opponentCoin}coin.png`}
                  height="24"
                  width="24"
                  alt={opponentCoin}
                />
              </div>

              <div class={'name ' + (isLoser(opponentCoin) ? 'loser' : '')}>
                {opponent() ? (
                  <>
                    <p>{opponent()?.username}</p>
                    <Level xp={opponent()?.xp || 0} />
                  </>
                ) : (
                  <p>Waiting...</p>
                )}
              </div>

              {/* <p class={'percent ' + +(isLoser(opponentCoin) ? 'loser' : '')}>
                {opponent() ? '50%' : '...'}
              </p> */}
            </div>
          </div>

          <div class="user-items">
            <div className="items">
              <div
                className={`robux-container ${
                  isLoser(props?.cf?.ownerSide) &&
                  props?.cf?.currencyType !== 'gems'
                    ? 'loser'
                    : ''
                }`}
              >
                <div className="items-row">
                  <div className="item-box">
                    <Show when={props.cf.usd}>
                      <div class="usd-div">
                        <div
                          className={
                            'item-content ' +
                            (props.cf.currencyType === 'gems'
                              ? getGemRarity(props.cf.amount)
                              : getCoinRarity(props.cf.amount))
                          }
                        >
                          {props.cf.currencyType === 'gems' ? (
                            <img
                              src="/assets/icons/gem.svg"
                              height="28"
                              class="gem-icon"
                            />
                          ) : (
                            <img
                              src="/assets/icons/balance-coin.svg"
                              height="28"
                              class="dollar-icon"
                            />
                          )}
                          <p>{props.cf.amount}</p>
                        </div>
                      </div>
                    </Show>
                    <Show when={!props.cf.usd}>
                      {ownerItems
                        ?.sort((a, b) => b.value - a.value)
                        .map((item, index) => (
                          <LimitedItem
                            key={index}
                            value={item?.value}
                            isOnHold={item?.isOnHold}
                            img={item?.image_url}
                            name={item?.name}
                            game={item?.game}
                            class="limited-item"
                            click={() => handleItemClick(item)}
                          />
                        ))}
                    </Show>
                  </div>
                </div>
              </div>
            </div>

            {opponent() ? (
              <div class="items">
                <div
                  class={
                    'robux-container ' +
                    (isLoser(opponentCoin) && props?.cf?.currencyType !== 'gems'
                      ? 'loser'
                      : '')
                  }
                >
                  <div className="items-row">
                    <div className="item-box">
                      <Show when={props.cf.usd && opponentItems()}>
                        <div class="usd-div">
                          <div
                            className={
                              'item-content ' +
                              (props.cf.currencyType === 'gems'
                                ? getGemRarity(props.cf.amount)
                                : getCoinRarity(props.cf.amount))
                            }
                          >
                            {props.cf.currencyType === 'gems' ? (
                              <img
                                src="/assets/icons/gem.svg"
                                height="28"
                                class="gem-icon"
                              />
                            ) : (
                              <img
                                src="/assets/icons/balance-coin.svg"
                                height="28"
                                class="dollar-icon"
                              />
                            )}
                            <p>{props.cf.amount}</p>
                          </div>
                        </div>
                      </Show>
                      <Show when={!props.cf.usd}>
                        {opponentItems()
                          ?.sort((a, b) => b.value - a.value)
                          .map((item, index) => (
                            <LimitedItem
                              key={index}
                              value={item?.value}
                              isOnHold={item?.isOnHold}
                              img={item?.image_url}
                              name={item?.name}
                              game={item?.game}
                              class="limited-item"
                              click={() => handleItemClick(item)}
                            />
                          ))}
                      </Show>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div class="items waiting">
                <div class="join-container">
                  Waiting...
                  {creator.id === props?.user?.id ? (
                    <></>
                  ) : (
                    <button
                      class="button-green join"
                      onClick={() => handleJoin()}
                    >
                      Join
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          <div class="footer">
            <p class="time-text">{timeText()}</p>
            <div class="footer-buttons">
              <button onClick={handleShare} class="share-button">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M18 8C19.6569 8 21 6.65685 21 5C21 3.34315 19.6569 2 18 2C16.3431 2 15 3.34315 15 5C15 5.12548 15.0077 5.24917 15.023 5.37061L8.08 9.17C7.43524 8.45354 6.49835 8 5.5 8C3.567 8 2 9.567 2 11.5C2 13.433 3.567 15 5.5 15C6.49835 15 7.43524 14.5465 8.08 13.83L15.023 17.6294C15.0077 17.7508 15 17.8745 15 18C15 19.6569 16.3431 21 18 21C19.6569 21 21 19.6569 21 18C21 16.3431 19.6569 15 18 15C17.0016 15 16.0648 15.4535 15.42 16.17L8.477 12.3706C8.4923 12.2492 8.5 12.1255 8.5 12C8.5 11.8745 8.4923 11.7508 8.477 11.6294L15.42 7.83C16.0648 8.54646 17.0016 9 18 9V8Z"
                    fill="currentColor"
                  />
                </svg>
                SHARE
              </button>
              <button onClick={openProvablyFairModal} class="fairness-button">
                PROVABLY FAIR
              </button>
            </div>
          </div>
        </div>
      </div>

      <audio id="coinTossSound" preload="auto">
        <source src="/assets/sounds/coin-toss.mp3" type="audio/mpeg" />
      </audio>

      <style jsx>{`
        .modal {
          position: fixed;
          top: 0;
          left: 0;
          width: 100vw;
          height: 100vh;
          backdrop-filter: blur(10px);
          background: rgba(0, 0, 0, 0.75);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 999;
        }

        .coinflip-container {
          max-width: 850px;
          width: 90%;
          max-height: 80vh;
          background: #1a1d24;
          border: 1px solid #2d3139;
          border-radius: 16px;
          color: #fff;
          display: flex;
          flex-direction: column;
          position: relative;
          animation: bounceIn 0.4s cubic-bezier(0.25, 0.46, 0.45, 0.94);
          overflow: hidden;
        }

        .modal-header {
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 18px 24px;
          border-bottom: 1px solid #2d3139;
          background: #1a1d24;
          position: relative;
        }

        .header-logo {
          height: 60px;
          width: auto;
        }

        .close-button {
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
          line-height: 1;
          position: absolute;
          right: 20px;
          top: 50%;
          transform: translateY(-50%);
        }

        .close-button:hover {
          background-color: rgba(154, 160, 193, 0.1);
          color: #ffffff;
        }

        @keyframes bounceIn {
          0% {
            transform: scale(0.95);
            opacity: 0;
          }
          100% {
            transform: scale(1);
            opacity: 1;
          }
        }

        .header {
          background: #1e2128;
          width: 100%;
          min-height: 160px;
          overflow: hidden;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 25px;
          position: relative;
          padding: 25px 35px;
        }

        .user {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 12px;
          flex: 1;
          overflow: hidden;
        }

        @media (max-width: 1024px) {
          .user {
            flex-direction: column;
          }
          .user:last-child {
            flex-direction: column-reverse;
          }
          .name {
            margin: 0 !important;
          }
        }

        .center {
          min-width: 120px;
          max-width: 120px;
          height: 120px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          background: #1a1d24;
          border: 2px solid #2d3139;
          color: #6b7280;
          font-family: 'Montserrat', sans-serif;
          font-size: 22px;
          font-weight: 700;
          position: relative;
          flex-shrink: 0;
        }

        .versus-icon {
          width: 40px;
          height: 40px;
          opacity: 0.8;
          position: absolute;
          z-index: 10;
        }

        .countdown {
          font-size: 48px;
          font-weight: 700;
          color: #e5e7eb;
          margin: 0;
          position: absolute;
          z-index: 10;
        }

        .video-container {
          min-width: 150px;
          height: 150px;
        }

        video {
          mix-blend-mode: screen;
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
        }

        .avatar-container {
          min-width: 85px;
          height: 90px;
          border-radius: 100%;
          display: flex;
          align-items: flex-end;
          justify-content: center;
          position: relative;
        }

        .confetti {
          z-index: 20;
        }

        @media (max-width: 768px) {
          .coinflip-container {
            width: 95%;
            max-height: 90vh;
          }

          .modal-header {
            padding: 12px 16px;
          }

          .header-logo {
            height: 40px;
          }

          .close-button {
            font-size: 24px;
            width: 28px;
            height: 28px;
            right: 12px;
          }

          .video-container {
            min-width: 80px;
            height: 80px;
          }

          video {
            height: 120px !important;
          }

          .center {
            min-width: 80px;
            max-width: 80px;
            height: 80px;
          }

          .avatar-container {
            min-width: 60px;
            height: 70px;
          }

          .avatar {
            width: 50px !important;
            height: 50px !important;
          }

          .coin {
            width: 18px !important;
            height: 18px !important;
            top: 15px;
          }

          .header {
            padding: 15px 12px;
            gap: 15px;
            min-height: 120px;
          }

          .percent {
            min-width: 50px;
            height: 28px;
            font-size: 12px;
            line-height: 28px;
          }

          .name {
            font-size: 12px;
          }

          .name p {
            max-width: 100px;
          }

          .user-items {
            max-height: 300px;
          }

          .items {
            padding: 12px;
            gap: 8px;
          }

          .items-row {
            gap: 8px;
            margin-top: 10px;
          }

          .item-box {
            gap: 8px;
          }

          .item-box .limited-item {
            width: 100%;
            margin-bottom: 0;
          }

          .limited-item-container {
            height: 50px !important;
            padding: 6px 8px !important;
            gap: 8px !important;
          }

          .limited-item-container .item-content {
            width: 38px !important;
            height: 38px !important;
            min-width: 38px !important;
            min-height: 38px !important;
            padding: 4px !important;
          }

          .limited-item-container .item-content img {
            max-height: 28px !important;
            max-width: 28px !important;
          }

          .limited-item-container .name {
            font-size: 11px !important;
            display: block !important;
          }

          .limited-item-container .horz {
            font-size: 10px !important;
            gap: 3px !important;
            flex-shrink: 0 !important;
            min-width: fit-content !important;
            max-width: 80px !important;
          }

          .limited-item-container .horz img {
            height: 11px !important;
            width: 11px !important;
            flex-shrink: 0 !important;
          }

          .limited-item-container .horz p {
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            margin: 0;
          }

          .robux-container {
            padding: 0 8px;
          }

          .join-container {
            height: 100px;
            font-size: 14px;
            gap: 12px;
          }

          .button-green.join {
            width: 100px;
            height: 40px;
            font-size: 13px;
          }

          .footer {
            padding: 10px 16px;
            flex-direction: column;
            gap: 8px;
            align-items: flex-start;
          }

          .footer-buttons {
            width: 100%;
            flex-direction: column;
            gap: 8px;
          }

          .share-button,
          .fairness-button {
            padding: 8px 12px;
            font-size: 10px;
            width: 100%;
            justify-content: center;
          }

          .countdown {
            font-size: 36px;
          }

          .nouser {
            line-height: 70px;
            font-size: 24px;
          }
        }

        .dollar-icon {
          margin-right: 5px;
        }

        .gem-icon {
          margin-right: 5px;
        }

        .coin {
          position: absolute;
          top: 20px;
          right: 0;
          border-radius: 50%;
        }

        .coin.left {
          left: 0;
          right: unset;
        }

        .avatar {
          border-radius: 50%;
          border: 2px solid rgba(255, 255, 255, 0.1);
          transition: border-color 0.2s;
        }

        .avatar.blue {
          border: 2px solid #2496fe;
        }

        .avatar.orange {
          border: 2px solid #ff7f50;
        }

        .nouser {
          line-height: 100px;
          color: #fff;
          font-size: 28px;
          font-weight: 700;
          user-select: none;
        }

        .percent {
          min-width: 65px;
          height: 32px;
          border-radius: 6px;
          background: #1a1d24;
          border: 1px solid #2d3139;
          color: #9ca3af;
          font-family: 'Montserrat', sans-serif;
          font-size: 14px;
          font-weight: 600;
          text-align: center;
          line-height: 32px;
          font-variant-numeric: tabular-nums;
        }

        .name {
          display: flex;
          gap: 6px;
          color: #e5e7eb;
          font-family: 'Montserrat', sans-serif;
          font-size: 14px;
          font-weight: 600;
          align-items: center;
          min-height: 28px;
        }

        .name p {
          max-width: 150px;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          margin: 0;
        }

        .user-items {
          width: 100%;
          height: 100%;
          max-height: 400px;
          display: flex;
        }

        .items {
          display: flex;
          flex-direction: column;
          width: 100%;
          gap: 10px;
          overflow-y: auto;
          max-height: 80vh;
          padding: 20px;
          background: #1e2128;
        }

        .items-first {
          display: grid;
          grid-template-columns: 140px;
          grid-gap: 15px;
          flex: 1;
          overflow-y: scroll;
          padding: 20px;
          height: 100%;

          scrollbar-color: transparent transparent;
        }

        .items.waiting {
          display: flex;
          justify-content: center;
          align-items: center;
        }

        .join-container {
          width: 100%;
          height: 140px;
          border-radius: 10px;
          border: 2px dashed #2d3139;
          background: #1a1d24;
          color: #6b7280;
          font-family: 'Montserrat', sans-serif;
          font-size: 16px;
          font-weight: 600;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-direction: column;
          gap: 20px;
        }

        .button-green.join {
          width: 115px;
          height: 40px;
        }

        .footer {
          width: 100%;
          padding: 16px 24px;
          background: #1a1d24;
          border-top: 1px solid #2d3139;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
        }

        .time-text {
          color: #737985;
          font-size: 13px;
          font-family: 'Montserrat', sans-serif;
          font-weight: 500;
          margin: 0;
        }

        .footer-buttons {
          display: flex;
          gap: 12px;
          align-items: center;
        }

        .share-button,
        .fairness-button {
          padding: 8px 16px;
          border-radius: 6px;
          border: 1px solid #2d3139;
          background: #1e2128;
          color: #b8bcc8;
          font-family: 'Montserrat', sans-serif;
          font-size: 11px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s;
          display: flex;
          align-items: center;
          gap: 6px;
          white-space: nowrap;
          height: 32px;
        }

        .share-button:hover,
        .fairness-button:hover {
          background: #23262d;
          border-color: #34373e;
          color: #ffffff;
        }

        .share-button svg,
        .fairness-button svg {
          flex-shrink: 0;
        }

        .robux-container {
          width: 100%;
          border-radius: 7px;
          background: transparent;
          color: #fca31e;
          font-family: 'Montserrat', sans-serif;
          font-size: 12px;
          font-weight: 700;
          padding: 0 15px;
        }

        .items-row {
          display: flex;
          flex-wrap: wrap;
          grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
          grid-gap: 25px;
          flex: 1;
          overflow-y: scroll;
          overflow-x: auto;
          padding: 5px;
          scrollbar-color: transparent transparent;
          margin-top: 25px;
        }

        .item-box {
          width: 100%;
          display: flex;
          flex-direction: column;
          gap: 12px;
          margin: 0;
        }

        .item-box .limited-item {
          width: 100%;
        }

        .limited-item-container {
          height: 60px;
          width: 100%;
          position: relative;
          display: flex;
          flex-direction: row;
          align-items: center;
          gap: 12px;
          border-radius: 6px;
          padding: 8px 12px;
          border: 1px solid #3a3f4f;
          background: #1a1d24;
          cursor: pointer;
          transition: all 0.2s;
          user-select: none;
        }

        .limited-item-container .item-content {
          display: flex;
          align-items: center;
          justify-content: center;
          position: relative;
          width: 44px;
          height: 44px;
          min-width: 44px;
          min-height: 44px;
          border-radius: 6px;
          padding: 6px;
          border: 1px solid #3a3f4f;
          background: #2a2e3a;
          flex-shrink: 0;
        }

        .limited-item-container .name {
          color: #e5e7eb;
          font-size: 14px;
          font-weight: 600;
          font-family: 'Montserrat', sans-serif;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          flex: 1;
          min-width: 0;
        }

        .limited-item-container .horz {
          display: flex;
          align-items: center;
          gap: 6px;
          color: #e5e7eb;
          font-size: 13px;
          font-weight: 700;
          font-family: 'Montserrat', sans-serif;
          margin-left: auto;
          flex-shrink: 0;
        }

        .coin-container {
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .limiteds-deposit-container {
          width: 100%;
          height: fit-content;

          display: flex;
          flex-direction: column;
          align-items: center;

          padding: 25px 50px;
        }

        .spiral {
          position: absolute;
        }

        .cost {
          min-height: 30px;
          padding: 0 10px;
        }

        .footer {
          display: flex;
          flex-direction: row;
          align-items: center;
          justify-content: space-between;
          padding: 14px 24px;
          color: #6b7280;
          background: #1a1d24;
          border-top: 1px solid #2d3139;
          font-family: 'Montserrat', sans-serif;
          font-size: 12px;
          font-weight: 500;
        }

        .time-text {
          margin: 0;
          font-size: 12px;
          color: #6b7280;
        }

        .fairness-button {
          background: #2d3139;
          border: 1px solid #3a3f4f;
          border-radius: 6px;
          color: #9ca3af;
          padding: 8px 18px;
          cursor: pointer;
          font-size: 11px;
          font-weight: 600;
          font-family: 'Montserrat', sans-serif;
          transition: all 0.2s;
          letter-spacing: 0.5px;
          text-transform: uppercase;
        }

        .seed {
          display: flex;
          align-items: center;
          justify-content: center;
          white-space: nowrap;
        }

        .seed-content {
          display: flex;
          align-items: center;
          gap: 8px;
          width: 100%;
        }

        .seed-content span {
          word-break: break-all;
          white-space: normal;
          overflow-wrap: break-word;
        }

        .close {
          font-weight: 700;
          width: 90px;
          height: 30px;

          margin-left: auto;
        }

        .loser {
          mix-blend-mode: luminosity;
          opacity: 0.5;
        }

        .gray {
          filter: grayscale(1);
        }

        .items::-webkit-scrollbar {
          display: none;
        }

        .button-green {
          outline: none;
          border: none;
          font-family: 'Montserrat', sans-serif;
          color: white;
          font-weight: 700;
          font-size: 14px;
          cursor: pointer;
          background: #05b429;
          border-radius: 8px;
          transition: all 0.2s;
        }

        .button-green:hover {
          transform: translateY(-2px);
        }

        .button-green:active {
          transform: translateY(0);
        }

        .join {
          width: 160px;
          height: 44px;
          position: relative;
          font-size: 14px;
        }

        .usd-div {
          width: 80%;
          padding: 20px;
          background: transparent;
          border-radius: 8px;
          color: #ecf0f1;
          text-align: center;
        }

        .usd-div p {
          font-size: 24px;
          font-weight: bold;
        }

        .blue-coin {
          background: linear-gradient(
            45deg,
            rgba(0, 119, 219),
            rgba(0, 119, 219, 0) 70%
          );
        }

        .pink {
          background: linear-gradient(
            45deg,
            rgba(220, 95, 222, 1),
            rgba(220, 95, 222, 0) 70%
          );
        }

        .gold {
          background: linear-gradient(
            45deg,
            rgba(255, 153, 1, 1),
            rgba(255, 153, 1, 0) 70%
          );
        }

        .item-content:before {
          position: absolute;
          content: '';
          border-radius: 8px;
          z-index: -1;
          background:
            radial-gradient(
              144.25% 102.12% at 53.73% -2.06%,
              rgba(169, 181, 210, 0.2) 0%,
              rgba(0, 0, 0, 0) 100%
            ),
            #312c5a;
          top: 4px;
          left: 1px;
          width: calc(100% - 2px);
          height: calc(100% - 5px);
        }

        .blue-coin:before {
          background:
            radial-gradient(
              144.25% 102.12% at 53.73% -2.06%,
              rgba(169, 200, 210, 0.2) 0%,
              rgba(0, 0, 0, 0) 100%
            ),
            #2c375a;
        }

        .pink:before {
          background:
            radial-gradient(
              144.25% 102.12% at 53.73% -2.06%,
              rgba(220, 95, 222, 0.2) 0%,
              rgba(0, 0, 0, 0) 100%
            ),
            #312c5a;
        }

        .orange:before {
          background:
            radial-gradient(
              144.25% 102.12% at 53.73% -2.06%,
              rgba(255, 127, 80, 0.2) 0%,
              rgba(0, 0, 0, 0) 100%
            ),
            #493534;
        }

        .gold:before {
          background:
            radial-gradient(
              144.25% 102.12% at 53.73% -2.06%,
              rgba(252, 164, 33, 0.2) 0%,
              rgba(0, 0, 0, 0) 100%
            ),
            #312c5a;
        }

        .item-content {
          display: flex;
          align-items: center;
          justify-content: center;

          position: relative;
          z-index: 0;

          min-width: 60px;
          min-height: 85px;

          padding: 10px;
          border-radius: 8px;
          margin-top: -30px;
          color: #fff;
        }

        .item-content.small {
          width: unset;
          height: 37px;
        }

        @media (max-width: 768px) {
          .item-content:not(:first-child) {
            margin-left: -12px;
          }
        }
      `}</style>
    </>
  );
}

export default CoinflipModal;
