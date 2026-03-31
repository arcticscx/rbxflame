import { createSignal, createEffect, onCleanup } from 'solid-js';
import { useWebsocket } from '../contexts/socketprovider';
import { useUser } from '../contexts/usercontextprovider';
import { useGame } from '../contexts/gamecontext';
import { subscribeToGame, unsubscribeFromGames } from '../util/socket';
import Loader from '../components/Loader/loader';
import Toggle from '../components/Toggle/toggle';
import Switch from '../components/Toggle/switch';
import CoinflipPreview from '../components/Coinflips/coinflippreview';
import CreateCoinflip from '../components/Coinflips/coinflipcreate';
import CoinflipModal from '../components/Coinflips/coinflipmodal';
import { Meta, Title } from '@solidjs/meta';
import { useSearchParams } from '@solidjs/router';
import { authedAPI, createNotification } from '../util/api';
import GameSelector from '../components/GameSelector/GameSelector';

const END_DELAY = 11000;
function Coinflips(props) {
  const [ws] = useWebsocket();
  const [game] = useGame();
  const [user] = useUser();
  const [searchParams, setSearchParams] = useSearchParams();
  const [flips, setFlips] = createSignal([]);
  const [sortByPrice, setSortByPrice] = createSignal(true);
  const [create, setCreate] = createSignal(false);
  const [viewing, setViewing] = createSignal(null);
  const [time, setTime] = createSignal(Date.now());
  const [removingFlips, setRemovingFlips] = createSignal(new Set());
  const [coin, setCoin] = createSignal('orange');
  const [betAmount, setBetAmount] = createSignal(0);
  const [_currencyType, _setCurrencyType] = createSignal('balance'); // 'balance' or 'gems'
  const setCurrencyType = (value) => {
    localStorage.setItem('selectedCurrencyType', value);
    _setCurrencyType(value);
  };
  const currencyType = _currencyType;
  const [isLoadingReplay, setIsLoadingReplay] = createSignal(false);
  const [dismissedReplayId, setDismissedReplayId] = createSignal(null);
  let replayRequestToken = 0;
  const [recentResults, setRecentResults] = createSignal({
    orange: 0,
    blue: 0,
  });
  const [_toggle, _setToggle] = createSignal('ALL');
  const setToggle = (value) => {
    localStorage.setItem('selectedFilter', value);
    _setToggle(value);
  };
  const toggle = _toggle;

  const updateToggleFromSessionStorage = () => {
    const storedGame = localStorage.getItem('selectedFilter');
    const valid = ['ALL', 'JOINABLE', 'ENDED', 'USER', 'SAB', 'COINS'];
    const game = storedGame?.toUpperCase();
    if (valid.includes(game)) {
      setToggle(game);
    } else {
      setToggle('ALL');
      localStorage.setItem('selectedFilter', 'ALL');
    }
  };

  const updateCurrencyTypeFromLocalStorage = () => {
    const storedType = localStorage.getItem('selectedCurrencyType');
    const valid = ['balance', 'gems'];
    if (valid.includes(storedType)) {
      _setCurrencyType(storedType);
    } else {
      setCurrencyType('balance');
    }
  };

  const handleGameChange = () => {
    updateToggleFromSessionStorage();
  };

  createEffect(() => {
    updateToggleFromSessionStorage();
  });

  // Handle replay parameter to load and view a specific coinflip
  createEffect(() => {
    const replayId = searchParams.replay;
    // If user just closed a replay, don't auto-open it again
    if (
      replayId &&
      dismissedReplayId() &&
      String(replayId) === String(dismissedReplayId())
    ) {
      return;
    }

    if (replayId && !viewing() && !isLoadingReplay()) {
      const token = ++replayRequestToken;
      setIsLoadingReplay(true);
      // Fetch the coinflip by ID
      authedAPI(`/coinflip/${replayId}`, 'GET', null)
        .then((data) => {
          // If user dismissed/changed replay while this request was in-flight, ignore it
          if (token !== replayRequestToken) return;
          if (data.error) {
            createNotification('error', 'Failed to load coinflip');
            setSearchParams({ replay: undefined });
            setIsLoadingReplay(false);
            return;
          }
          setViewing(data);
          setIsLoadingReplay(false);
        })
        .catch((error) => {
          if (token !== replayRequestToken) return;
          console.error('Error loading coinflip:', error);
          createNotification('error', 'Failed to load coinflip');
          setSearchParams({ replay: undefined });
          setIsLoadingReplay(false);
        });
    }
  });

  // Clear dismissed replay marker once replay param is gone (enables future replays)
  createEffect(() => {
    if (!searchParams.replay) {
      if (dismissedReplayId()) setDismissedReplayId(null);
      if (isLoadingReplay()) setIsLoadingReplay(false);
    }
  });

  createEffect(() => {
    const socket = ws();
    const currentGame = game();

    if (!socket || !socket.connected) return;

    unsubscribeFromGames(socket);
    subscribeToGame(socket, 'coinflip', currentGame);

    // Only process flips for the selected game
    const handlePushFlips = (newFlips) => {
      // Merge newFlips into the current flips list, updating or adding as needed
      setFlips((prevFlips) => {
        const flipMap = new Map();
        // Add existing flips
        prevFlips.forEach((flip) => {
          if ((flip.game || 'sab').toLowerCase() === game().toLowerCase()) {
            flipMap.set(flip.id, flip);
          }
        });
        // Add or update with new flips
        newFlips.forEach((flip) => {
          if ((flip.game || 'sab').toLowerCase() === game().toLowerCase()) {
            flipMap.set(flip.id, {
              ...flip,
              endsAt: flip.startedAt
                ? new Date(flip.startedAt).getTime() + END_DELAY
                : undefined,
            });
          }
        });
        // Return as array, sorted by createdAt desc
        return Array.from(flipMap.values()).sort(
          (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
        );
      });
    };

    const handleRemoveFlip = (expiredFlipIds) => {
      if (Array.isArray(expiredFlipIds) && expiredFlipIds.length > 0) {
        expiredFlipIds.forEach((id) => {
          setRemovingFlips((prev) => new Set(prev.add(id)));
          setTimeout(() => {
            setFlips((prevFlips) => prevFlips.filter((flip) => flip.id !== id));
            setRemovingFlips((prev) => {
              const newSet = new Set(prev);
              newSet.delete(id);
              return newSet;
            });
          }, 500);
        });
      }
    };

    const handleJoinFlip = (cfId, side, userData) => {
      setFlips((prevFlips) => {
        const index = prevFlips.findIndex((flip) => flip.id === cfId);
        if (index === -1) return prevFlips;
        const updatedFlips = [...prevFlips];
        const updatedFlip = { ...updatedFlips[index] };
        updatedFlip[side] = userData;
        updatedFlips[index] = updatedFlip;
        return updatedFlips;
      });
    };

    const handleCommitFlip = (cfId, block) => {
      setFlips((prevFlips) => {
        const index = prevFlips.findIndex((flip) => flip.id === cfId);
        if (index === -1) return prevFlips;
        const newFlip = { ...prevFlips[index] };
        newFlip.EOSBlock = block;
        const updatedFlips = [...prevFlips];
        updatedFlips[index] = newFlip;
        return updatedFlips;
      });
    };

    const handleStartedFlip = (cfId, client, server, side, flipStartTime) => {
      let updatedFlipObj = null;
      setFlips((prevFlips) => {
        const index = prevFlips.findIndex((flip) => flip.id === cfId);
        if (index === -1) return prevFlips;
        const newFlip = { ...prevFlips[index] };
        newFlip.winnerSide = side;
        newFlip.serverSeed = server;
        newFlip.clientSeed = client;
        // Use synchronized start time from server, or fallback to current time
        const syncedStartTime = flipStartTime || Date.now();
        newFlip.startedAt = syncedStartTime;
        newFlip.endsAt = syncedStartTime + END_DELAY;
        const updatedFlips = [...prevFlips];
        updatedFlips[index] = newFlip;
        updatedFlipObj = newFlip;
        return updatedFlips;
      });
      if (updatedFlipObj && viewing()?.id === cfId) {
        setViewing(updatedFlipObj);
      }

      // Update recent results
      setRecentResults((prev) => ({
        ...prev,
        [side]: prev[side] + 1,
      }));
    };

    socket.on('coinflips:push', handlePushFlips);
    socket.on('coinflip:recentResults', (counts) => {
      setRecentResults(counts || { orange: 0, blue: 0 });
    });
    socket.on('coinflip:remove', handleRemoveFlip);
    socket.on('coinflip:join', (...args) => {
      // Only update if the flip is for the selected game
      const cfId = args[0];
      const flip = flips().find((f) => f.id === cfId);
      if (!flip || (flip.game || 'sab') !== currentGame) return;
      handleJoinFlip(...args);
    });
    socket.on('coinflip:commit', (...args) => {
      const cfId = args[0];
      const flip = flips().find((f) => f.id === cfId);
      if (!flip || (flip.game || 'sab') !== currentGame) return;
      handleCommitFlip(...args);
    });
    socket.on('coinflip:started', (...args) => {
      const cfId = args[0];
      const flip = flips().find((f) => f.id === cfId);
      if (!flip || (flip.game || 'sab') !== currentGame) return;
      handleStartedFlip(...args);
    });

    return () => {
      socket.off('coinflips:push', handlePushFlips);
      socket.off('coinflip:recentResults');
      socket.off('coinflip:remove', handleRemoveFlip);
      socket.off('coinflip:join', handleJoinFlip);
      socket.off('coinflip:commit', handleCommitFlip);
      socket.off('coinflip:started', handleStartedFlip);
    };
  });

  let timer = setInterval(() => setTime(Date.now()), 1000);
  onCleanup(() => clearInterval(timer));

  function getSortedFlips(flips, toggle, sortByPrice, gameFilter) {
    if (!Array.isArray(flips) || flips.length < 2) return flips;

    const validToggles = ['ALL', 'JOINABLE', 'ENDED', 'USER', 'SAB', 'COINS'];
    toggle = validToggles.includes(toggle) ? toggle : 'ALL';

    let flipsSort = flips;

    if (toggle === 'COINS') {
      flipsSort = flipsSort.filter((flip) => flip.usd);
    } else if (toggle === 'JOINABLE') {
      flipsSort = flipsSort.filter((flip) => !flip.startedAt);
    } else if (toggle === 'ENDED') {
      flipsSort = flipsSort.filter((flip) => flip.winnerSide !== null);
    } else if (toggle === 'USER') {
      const currentUser = user().username;
      flipsSort = flipsSort.filter(
        (flip) =>
          flip.blue?.username === currentUser ||
          flip.orange?.username === currentUser
      );
    } else if (gameFilter && gameFilter !== 'ALL') {
      flipsSort = flipsSort.filter(
        (flip) => (flip.game || '').toLowerCase() === gameFilter.toLowerCase()
      );
    } else if (toggle === 'ALL') {
      flipsSort = flipsSort.filter(
        (flip) =>
          flip.usd ||
          (Array.isArray(flip.blue?.items) && flip.blue.items.length > 0) ||
          (Array.isArray(flip.orange?.items) && flip.orange.items.length > 0)
      );
    }

    if (sortByPrice) {
      flipsSort = flipsSort.slice().sort((a, b) => b.amount - a.amount);
    } else {
      flipsSort = flipsSort
        .slice()
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }

    return flipsSort;
  }

  return (
    <>
      <Meta name="title" content="Coinflip"></Meta>
      {create() && (
        <CreateCoinflip
          close={() => setCreate(false)}
          setViewing={setViewing}
          total={flips()?.reduce((val, flip) => val + flip?.amount, 0)}
        />
      )}

      {viewing() && (
        <CoinflipModal
          time={time()}
          cf={viewing()}
          close={() => {
            // Clear replay param first to prevent re-opening
            if (searchParams.replay) {
              setDismissedReplayId(String(searchParams.replay));
              // Invalidate any in-flight replay request so it can't re-open the modal
              replayRequestToken++;
              setSearchParams({ replay: undefined });
            }
            setViewing(null);
          }}
          user={user()}
        />
      )}

      <div class="coinflips-container fadein">
        <div className={'stats'}>
          <div className={'coinflip-stats-area'}>
            <span>Total Bets</span>
            <strong>
              {getSortedFlips(flips(), toggle(), sortByPrice()).reduce(
                (acc, i) => {
                  let sum = 0;
                  if (i.orange) {
                    sum = sum + i.orange.items.length;
                  }
                  if (i.blue) {
                    sum = sum + i.blue.items.length;
                  }
                  return acc + sum;
                },
                0
              )}
            </strong>
          </div>
          <div className={'coinflip-stats-area'}>
            <span>Total Value</span>
            <strong>
              <img
                class="coin"
                src="/assets/icons/coin.svg"
                width="21"
                height="21"
              />
              {new Intl.NumberFormat('en-EN').format(
                getSortedFlips(flips(), toggle(), sortByPrice()).reduce(
                  (acc, flip) => acc + (flip.usd ? 0 : flip.amount),
                  0
                )
              )}
            </strong>
          </div>
          <div className={'coinflip-stats-area'}>
            <span>Active Games</span>
            <strong>
              {getSortedFlips(flips(), toggle(), sortByPrice()).length}
            </strong>
          </div>
        </div>
        <div class="bet-row">
          <button
            class="button-green bet-items-main"
            onClick={() => {
              if (user()) {
                setCreate(true);
              } else {
                setSearchParams({ modal: 'login' });
              }
            }}
          >
            Create
          </button>

          <div class="bet-controls-inline">
            <Show when={game()?.toLowerCase() === 'sd'}>
              <div class="currency-selector">
                <button
                  class={`currency-btn ${currencyType() === 'balance' ? 'active' : ''}`}
                  onClick={() => setCurrencyType('balance')}
                >
                  Coins
                </button>
                <button
                  class={`currency-btn ${currencyType() === 'gems' ? 'active' : ''}`}
                  onClick={() => setCurrencyType('gems')}
                >
                  Gems
                </button>
              </div>
            </Show>
            <div class="input-container">
              <input
                type="number"
                class="bet-amount-input"
                placeholder="Enter amount..."
                min="0.01"
                step="0.01"
                onInput={(e) => setBetAmount(e.target.value)}
              />
            </div>

            <button
              className={`color orange ${coin() === 'orange' ? 'active' : ''}`}
              onClick={() => setCoin('orange')}
            >
              <img
                className="coin"
                src="/assets/icons/orangecoin.png"
                height="44"
                width="44"
              />
            </button>

            <button
              className={`color blue ${coin() === 'blue' ? 'active' : ''}`}
              onClick={() => setCoin('blue')}
            >
              <img
                className="coin"
                src="/assets/icons/bluecoin.png"
                height="44"
                width="44"
              />
            </button>

            <button
              class="button-green create"
              onClick={async () => {
                if (user()) {
                  console.log(
                    '[COINFLIP CREATE] Current currencyType:',
                    currencyType()
                  );

                  let res = await authedAPI(
                    '/coinflip/create',
                    'POST',
                    JSON.stringify({
                      side: coin(),
                      balance: true,
                      balanceAmount: betAmount(),
                      currencyType: currencyType(),
                    }),
                    true
                  );

                  console.log('[COINFLIP CREATE] Response:', res);

                  if (res.success) {
                    createNotification(
                      'success',
                      'Successfully created the coinflip game.'
                    );
                  } else if (res.error === 'INSUFFICIENT_GEMS') {
                    createNotification(
                      'error',
                      "You don't have enough gems for this coinflip"
                    );
                  } else if (res.error === 'INSUFFICIENT_BALANCE') {
                    createNotification(
                      'error',
                      "You don't have enough balance for this coinflip"
                    );
                  }
                } else {
                  setSearchParams({ modal: 'login' });
                }
              }}
            >
              Place Bet
            </button>
          </div>

          <div class="game-selector-container">
            <GameSelector />
          </div>

          <Show when={recentResults().orange > 0 || recentResults().blue > 0}>
            <div class="recent-results-bar">
              <div class="results-content">
                <div class="result-item">
                  <img
                    src="/assets/icons/orangecoin.png"
                    alt="orange"
                    class="result-coin"
                  />
                  <span class="result-count">{recentResults().orange}</span>
                </div>
                <div class="result-item">
                  <img
                    src="/assets/icons/bluecoin.png"
                    alt="blue"
                    class="result-coin"
                  />
                  <span class="result-count">{recentResults().blue}</span>
                </div>
              </div>
            </div>
          </Show>

          <div class="filters-container">
            <div class="dropdown-wrapper">
              <select
                class="filter-dropdown"
                value={toggle()}
                onChange={(e) => setToggle(e.target.value)}
              >
                <option value="ALL">All Games</option>
                <option value="USER">My Games</option>
                <option value="COINS">Coins Only</option>
              </select>
              <svg
                class="dropdown-arrow"
                width="10"
                height="6"
                viewBox="0 0 10 6"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M1 1L5 5L9 1"
                  stroke="#737985"
                  stroke-width="1.5"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              </svg>
            </div>

            <div class="dropdown-wrapper">
              <select
                class="filter-dropdown sort-dropdown"
                value={sortByPrice() ? 'highest' : 'recent'}
                onChange={(e) => setSortByPrice(e.target.value === 'highest')}
              >
                <option value="recent">Most Recent</option>
                <option value="highest">Highest Value</option>
              </select>
              <svg
                class="dropdown-arrow"
                width="10"
                height="6"
                viewBox="0 0 10 6"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M1 1L5 5L9 1"
                  stroke="#737985"
                  stroke-width="1.5"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              </svg>
            </div>
          </div>
        </div>
        {flips() ? (
          <div class="coinflips scrollable">
            <For each={getSortedFlips(flips(), toggle(), sortByPrice())}>
              {(cf, index) => (
                <CoinflipPreview
                  time={time()}
                  user={user()}
                  click={() => setViewing(cf)}
                  flip={cf}
                  isRemoving={removingFlips().has(cf.id)}
                  usd={cf.usd}
                />
              )}
            </For>
          </div>
        ) : (
          <Loader />
        )}
      </div>

      <style jsx>{`
                .coinflips-container {
                    width: 100%;
                    max-width: 95%;
                    height: fit-content;

                    box-sizing: border-box;
                    padding: 30px 0;
                    margin: 0 auto;
                }

                .recent-results-bar {
                    display: flex;
                    align-items: center;
                    justify-content: flex-start;
                    gap: 12px;
                    flex-shrink: 0;
                    padding: 0 16px;
                    height: 38px;
                    box-sizing: border-box;
                }

                .results-label {
                    font-size: 14px;
                    font-weight: 700;
                    color: #737985;
                    letter-spacing: 0.5px;
                }

                .results-content {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                }

                .result-item {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                }

                .result-coin {
                    width: 28px;
                    height: 28px;
                    opacity: 1;
                }

                .result-count {
                    font-size: 16px;
                    font-weight: 700;
                    color: #ffffff;
                }

                @media (max-width: 768px) {
                    .recent-results-bar {
                        justify-content: center;
                        margin-bottom: 12px;
                        margin-left: 0;
                        width: 100%;
                        padding: 10px 14px;
                    }

                    .results-label {
                        font-size: 12px;
                    }

                    .results-content {
                        gap: 16px;
                    }

                    .result-item {
                        gap: 6px;
                    }

                    .result-coin {
                        width: 24px;
                        height: 24px;
                    }

                    .result-count {
                        font-size: 14px;
                    }
                }

                .coinflips-header {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 20px;
                    flex-wrap: wrap;
                    margin-bottom: 24px;
                }
				
				.stats {
					display: flex;
					width: 100%;
					background: #1f2229;
					border-radius: 8px;
					overflow: hidden;
					color: #ffffff;
                    margin-bottom: 24px;
                    @media (max-width: 768px) {
						flex-direction: column;
                    }
				}
				
				.coinflip-stats-area {
                    flex: 1;
                    display: flex;
					flex-direction: column;
					align-items: center;
					justify-content: center;
					gap: 4px;
                    padding: 16px 20px;
                    position: relative;
                    background: transparent;
                    border-right: 1px solid #404654;
					strong {
						display: flex;
						align-items: center;
						justify-content: center;
                        font-size: 18px;
						font-weight: 600;
						color: #ffffff;
						img {
                            margin-right: 6px;
						}
					}
					span {
						font-size: 13px;
						font-weight: 500;
						color: #a5a7aa;
						text-align: center;
					}
				}
				
				.coinflip-stats-area:last-child {
					border-right: none;
				}

                @media (max-width: 768px) {
                    .coinflip-stats-area {
                        border-right: none;
                    }
                }

                .bet-row {
                    display: flex;
                    align-items: center;
                    gap: 16px;
                    margin-bottom: 24px;
                    flex-wrap: wrap;
                }

                .bet-items-main {
                    padding: 14px 24px;
                    font-size: 16px;
                    font-weight: 600;
                    flex-shrink: 0;
                }

                .bet-controls-inline {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    flex: 1;
                    flex-wrap: wrap;
                }

                .currency-selector {
                    display: flex;
                    gap: 6px;
                    background: #1f2229;
                    border: 1px solid #2a2d38;
                    border-radius: 8px;
                    padding: 4px;
                }

                .currency-btn {
                    padding: 8px 16px;
                    border: none;
                    border-radius: 6px;
                    background: transparent;
                    color: #737985;
                    font-family: 'Montserrat', sans-serif;
                    font-size: 13px;
                    font-weight: 600;
                    cursor: pointer;
                    transition: all 0.2s;
                }

                .currency-btn:hover {
                    color: #ffffff;
                }

                .currency-btn.active {
                    background: rgba(var(--primary-color-rgb), 0.15);
                    color: var(--primary-color);
                }

                .header-section {
                    display: flex;
                    align-items: center;
                    flex-grow: 1;
                    gap: 15px;
                }

                @media (max-width: 768px) {
                    .bet-row {
                        flex-direction: column;
                        align-items: stretch;
                    }

                    .game-selector-container {
                        order: 1;
                        margin-bottom: 12px;
                    }

                    .recent-results-bar {
                        order: 1.5;
                    }

                    .bet-items-main {
                        width: 100%;
                        text-align: center;
                        order: 2;
                    }

                    .bet-controls-inline {
                        width: 100%;
                        justify-content: center;
                        order: 3;
                    }

                    .filters-container {
                        order: 4;
                        margin-top: 12px;
                    }

                    .toggles {
                        width: 100%;
                        margin-left: 0;
                        justify-content: center;
                        flex-wrap: wrap;
                    }

                    .sort {
                        width: 100%;
                        justify-content: center;
                    }
                }

                @media (max-width: 540px) {
                    .header-section {
                        display: block;
                    }
                }

                .right {
                    justify-content: flex-end;
                }

                .title {
                    color: #FFF;
                    font-size: 18px;
                    font-weight: 700;

                    display: flex;
                    align-items: center;
                    gap: 8px;
                    margin-top: 10px;
                }



                .cost {
                    height: 30px;
                    padding: 0 10px;
                    min-width: 100px;
                    gap: 6px;
                }

                .cost p {
                    margin-top: -2px;
                }

                .toggles {
                    display: flex;
                    align-items: center;
                    gap: 16px;
                    margin-left: auto;
                    background: #1f2229;
                    border: 1px solid #34373e;
                    border-radius: 8px;
                    padding: 8px 16px;
                }

                .game-selector-container {
                    display: flex;
                    align-items: center;
                }

                .filters-container {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    margin-left: auto;
                }

                @media (max-width: 768px) {
                    .filters-container {
                        width: 100%;
                        justify-content: space-between;
                        gap: 8px;
                        margin-left: 0;
                    }
                }

                .dropdown-wrapper {
                    position: relative;
                    display: inline-block;
                    flex-shrink: 0;
                    isolation: isolate;
                }

                @media (max-width: 768px) {
                    .dropdown-wrapper {
                        flex: 1 1 0%;
                        min-width: 0;
                        max-width: 100%;
                        position: relative;
                        display: inline-block;
                        isolation: isolate;
                        vertical-align: top;
                        height: 43px;
                        overflow: visible;
                    }
                }

                .filter-dropdown {
                    padding: 10px 36px 10px 18px;
                    background: #191c25;
                    border: 1px solid #2a2d38;
                    border-radius: 8px;
                    color: #e4e6eb;
                    font-size: 13px;
                    font-weight: 500;
                    font-family: "Montserrat", sans-serif;
                    cursor: pointer;
                    outline: none;
                    min-width: 155px;
                    width: 100%;
                    appearance: none;
                    -webkit-appearance: none;
                    -moz-appearance: none;
                    box-sizing: border-box;
                    position: relative;
                    z-index: 1;
                    display: block;
                }

                @media (max-width: 768px) {
                    .filter-dropdown {
                        padding: 12px 34px 12px 14px;
                        font-size: 13px;
                        min-width: 0;
                        width: 100%;
                        height: 43px;
                        line-height: 19px;
                    }
                }

                .dropdown-arrow {
                    position: absolute;
                    right: 14px;
                    top: 50%;
                    -webkit-transform: translateY(-50%);
                    transform: translateY(-50%);
                    pointer-events: none;
                    transition: transform 0.25s ease;
                    z-index: 10;
                }

                @media (max-width: 768px) {
                    .dropdown-arrow {
                        right: 10px;
                        top: 50%;
                        -webkit-transform: translateY(-50%);
                        transform: translateY(-50%);
                        margin-top: 0;
                    }
                }

                .filter-dropdown:focus ~ .dropdown-arrow,
                .filter-dropdown:active ~ .dropdown-arrow {
                    transform: translateY(-50%) rotate(180deg);
                }

                .filter-dropdown option {
                    background: #191c25;
                    color: #e4e6eb;
                    padding: 10px;
                    font-weight: 500;
                }

                .stat {
                    height: 31px;
                    line-height: 31px;

                    color: #FFF;
                    font-size: 13px;
                    font-weight: 700;

                    padding: 0 15px;
                    border-radius: 3px;
                    background: rgba(0, 119, 219, 0.15);
                }

                .button-green {
                    outline: unset;
                    border: unset;
                    color: white;
                    font-family: "Montserrat", sans-serif;
                    font-weight: 600;
                    font-size: 15px
                    cursor: pointer;

                    background: #05b427;
                    border: 1px solid transparent;
                    border-radius: 10px;
                    transition: background-color .3s;
                }

                .create {
                    width: 120px;
                    height: 45px;
                    position: relative;
                    font-size: 14px;
                }

 
.input-container {
  position: relative;
  width: 180px; 
  display: inline-block;
  margin-top: 10px;
}

@media (max-width: 768px) {
  .input-container {
    width: 150px;
  }
}

.bet-amount-input {
  padding: 12px 12px 12px 12px;
  margin-right: 10px;
  margin-top: -10px;
  border: 1px solid #34373e;
  border-radius: 8px;
  font-size: 13px;
  width: 100%;
  background: #1f2229;
  color: #b8bcc8;
  box-sizing: border-box;
  transition: background-color 0.3s, border-color 0.3s;
  font-weight: 600;
}


.bet-amount-input::placeholder {
  color: #737985;
  font-weight: 600;
}

.bet-amount-input:focus {
  background-color: #1f2229;
  outline: none;
}

.divider {
  display: inline-block;
  width: 2px;
  height: 44px;
  background-color: #212938;
  margin: 0 15px;
  vertical-align: middle;
}

.color {
                    display: flex;
                    background: unset;
                    outline: unset;
                    border: unset;
                    align-items: center;
                    cursor: pointer;
                    padding: unset;
                }

                .coin {
                    z-index: 1;
                }
           
                .coinname {
                    padding: 0 0 0 25px;
                    line-height: 30px;

                    font-size: 14px;
                    font-weight: 600;
                    font-family: "Montserrat";

                    color: rgba(255, 255, 255, 0.35);
                    position: relative;
                    z-index: 0;

                    width: 85px;
                    height: 30px;
                    margin-left: -35px;

                    transition: all .3s;
                }

                .coinname:before {
                    position: absolute;
                    top: 1px;
                    left: 1px;
                    content: '';
                    height: calc(100% - 2px);
                    width: calc(100% - 2px);
                    z-index: -1;
                }

                .blue.active .coinname {
                    color: #0077DB;
                }

                .blue img {
                    opacity: 0.25;
                }

                .blue.active img {
                    opacity: 1;
                }

                .orange.active .coinname {
                    color: #F97421;
                }

                .orange img {
                    opacity: 0.25;
                }

                .orange.active img {
                    opacity: 1;
                }

                .coin {
                    background: unset;
                }

                .sort {
                    display: flex;
                    align-items: center;
                    gap: 8px;

                    color: #737985;
                    font-size: 12px;
                    font-weight: 600;
                }

                .sort p {
                    transition: color .3s;
                    cursor: pointer;
                }

                .sort p.active {
                    color: #b8bcc8;
                }

                .coinflips {
                    display: grid;
                    grid-template-columns: repeat(3, 1fr);
                    gap: 16px;
                    width: 100%;
                    margin: 25px 0;
                }

                @media (max-width: 1400px) {
                    .coinflips {
                        grid-template-columns: repeat(2, 1fr);
                    }
                }

                @media (max-width: 900px) {
                    .coinflips {
                        grid-template-columns: 1fr;
                    }
                }


                @media only screen and (max-width: 1420px) {
                    #normal-toggle {
                        display: none;
                    }

					#game-toggle {
                        display: none;
                    }

					.toggles {
						margin-left: 10px;
					}
                }

                @media only screen and (max-width: 1180px) {
                    .stat {
                        display: none;
                    }
                }

                @media only screen and (max-width: 700px) {
                    .trim {
                        display: none;
                    }
                }

                @media only screen and (max-width: 540px) {
                    .coinflips-header {
                        justify-content: center;
                        flex-direction: column;
                        align-items: center;
                        gap: 25px;
                    }

                    .right {
                        justify-content: center;
                    }

                    .create {
                      width: 100px !important;
                    }
                }

                @media only screen and (max-width: 1000px) {
                    .coinflips-container {
                        padding-bottom: 90px;
                    }
                }
			`}</style>
    </>
  );
}

export default Coinflips;
