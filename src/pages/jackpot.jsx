import { createEffect, createSignal, onMount, For } from 'solid-js';
import { useWebsocket } from '../contexts/socketprovider';
import { useUser } from '../contexts/usercontextprovider';
import Countup from '../components/Countup/countup';
import JackpotUser from '../components/Jackpot/jackpotuser';
import JackpotBet from '../components/Jackpot/jackpotbet';
import JackpotBox from '../components/Jackpot/jackpotbox';
import JackpotJoin from '../components/Jackpot/jackpotjoin';
import { getCents } from '../util/balance';
import { subscribeToGame, unsubscribeFromGames } from '../util/socket';
import { Doughnut } from 'solid-chartjs';
import { useSearchParams } from '@solidjs/router';
import GameSelector from '../components/GameSelector/GameSelector';

function Jackpot(props) {
  // --- Logging helpers ---
  function logStage(stage, extra = {}) {
    const now = new Date();
    const ts = now.toISOString();
    const since = window.__jackpotLastStageTime
      ? (now - window.__jackpotLastStageTime) / 1000
      : 0;
    window.__jackpotLastStageTime = now;
  }
  // Reset stage timer on mount
  onMount(() => {
    window.__jackpotLastStageTime = new Date();
    logStage('MOUNT');
  });
  let spinnerRef;

  const [ws] = useWebsocket();
  const [user] = useUser();

  const [jackpot, setJackpot] = createSignal(null);
  const [bets, setBets] = createSignal([]);
  const [rawBets, setRawBets] = createSignal([]);
  const [total, setTotal] = createSignal(0);
  const [join, setJoin] = createSignal(false);
  const [timer, setTimer] = createSignal(-1);
  const [state, setState] = createSignal('waiting');
  const [config, setConfig] = createSignal({});
  const [users, setUsers] = createSignal([]);
  const [winner, setWinner] = createSignal(null);
  const [angle, setAngle] = createSignal(null);
  const [serverSeed, setServerSeed] = createSignal(null);
  const [clientSeed, setClientSeed] = createSignal(null);
  const [ticket, setTicket] = createSignal(0);
  const [isPlaying, setIsPlaying] = createSignal(false);
  // --- Timer interval logic ---
  let countdownInterval = null;
  let countdownEndTime = null;

  function clearCountdown() {
    if (countdownInterval) {
      clearInterval(countdownInterval);
      countdownInterval = null;
    }
    setTimer(-1);
    countdownEndTime = null;
  }

  function startCountdown(timeLeft) {
    clearCountdown();
    if (!timeLeft || timeLeft <= 0) {
      setTimer(-1); // Hide timer if expired
      return;
    }
    const end = Date.now() + timeLeft;
    countdownEndTime = end;
    setTimer(timeLeft);
    countdownInterval = setInterval(() => {
      const remaining = countdownEndTime - Date.now();
      if (remaining <= 0) {
        setTimer(-1); // Hide timer when expired
        clearCountdown();
      } else {
        setTimer(remaining);
      }
    }, 100);
  }

  // Spinner content logic from old page
  // Improved spinner content logic
  const spinnerContent = {
    winners: () => (
      <>
        <div className="winner fadein">
          <p className="details">
            <span className="white bold winner-username">
              {winner()?.user?.username || winner()?.username || winner()?.name}
            </span>
            <span className="wonText">won the jackpot</span>
          </p>
        </div>
      </>
    ),
    rolling: () => <></>,
    counting: () =>
      state() === 'counting' && timer() > 0 ? (
        <div class="timer">
          <span>Starts in {Math.max(0, Math.floor(timer() / 1000))}s</span>
        </div>
      ) : null,
    waiting: () => <></>,
  };
  const [searchParams, setSearchParams] = useSearchParams();
  const [chartData, setChartData] = createSignal({
    labels: [],
    datasets: [
      {
        data: [],
        borderWidth: 10,
        rotation: 0,
      },
    ],
  });

  const [chartOptions, setChartOptions] = createSignal({
    legend: {
      display: false,
    },
    title: {
      display: false,
    },
    tooltips: { enabled: false },
    hover: { mode: null },
    responsive: true,
    maintainAspectRatio: true,
    aspectRatio: 1,
    cutout: '60%',
    circumference: 360,
    borderRadius: 10,
    spacing: 15,
    elements: {
      arc: {
        borderColor: 'transparent',
      },
    },
    animation: {
      duration: 1500,
    },
  });

  // Track the selected game from the cookie
  const getSelectedGame = () => {
    const match = document.cookie.match(new RegExp('(^| )game=([^;]+)'));
    return match ? decodeURIComponent(match[2]) : 'sab';
  };
  const [selectedGame, setSelectedGame] = createSignal(getSelectedGame());

  // Listen for game changes (from GameSelector)
  onMount(() => {
    const handler = () => setSelectedGame(getSelectedGame());
    window.addEventListener('gameChanged', handler);
    return () => window.removeEventListener('gameChanged', handler);
  });

  // Subscribe/unsubscribe and clear state when the selected game changes
  createEffect(() => {
    if (!ws() || !ws().connected) return;

    // Unsubscribe from all previous game rooms
    ws().emit('jackpot:unsubscribe', { game: null });
    // Subscribe to the selected game's jackpot room
    ws().emit('jackpot:subscribe', { game: selectedGame() });

    // Clear all jackpot state
    setJackpot(null);
    setBets([]);
    setRawBets([]);
    setTotal(0);
    setTimer(-1);
    setState('waiting');
    setConfig({});
    setUsers([]);
    setWinner(null);
    setAngle(null);
    setServerSeed(null);
    setClientSeed(null);
    setTicket(0);
    setIsPlaying(false);
    clearCountdown();

    // Named handlers so ws().off() only removes our listeners, not the navbar's
    const onJackpotSet = (jp) => {
      logStage('jackpot:set', { jp });
      congregateBets(jp?.bets);
      setJackpot(jp);
      setConfig(jp?.config);
      setRawBets(jp.bets);
      setServerSeed(jp.round.serverSeed);
      setClientSeed(jp.round.clientSeed);
      clearCountdown();

      // Determine state based on round data
      // If round is rolled and has a winner, show winner state
      if (jp.round.rolledAt && !jp.round.endedAt && jp.round.winnerBet) {
        setState('winners');
        const winnerBet = jp.bets.find((b) => b.id === jp.round.winnerBet);
        if (winnerBet) {
          setWinner(winnerBet);
          setTicket(jp.round.ticket || jp.round.winnerTicket || 0);
        }
      }
      // If round is counting down
      else if (jp.round.countStartedAt && !jp.round.rolledAt) {
        let countStart = new Date(jp.round.countStartedAt).getTime();
        let serverTime = jp.serverTime
          ? new Date(jp.serverTime).getTime()
          : Date.now();
        let timeSince = serverTime - countStart;
        let timeLeft = 30000 - timeSince; // Match backend BET_TIME_MS
        if (timeLeft > 0) {
          setState('counting');
          startCountdown(timeLeft);
        } else {
          setState('rolling');
        }
      }
      // Otherwise waiting for players
      else {
        setState('waiting');
        setTimer(-1);
      }
    };

    const onJackpotNew = (jp) => {
      logStage('jackpot:new', { jp });
      localStorage.setItem('jackpotValue', '0');
      let delay = 0;
      if (state() === 'rolling') delay = 6000;
      else if (state() === 'winners') delay = 2000;
      setTimeout(() => {
        clearCountdown();
        setTotal(0);
        setBets([]);
        setRawBets([]);
        setUsers([]);
        setJackpot(jp);
        setState('waiting');
        setWinner(null);
        setAngle(null);
        setTicket(0);
        setServerSeed(null);
        setClientSeed(null);
        setIsPlaying(false);
        setChartData({
          labels: ['No bets'],
          datasets: [
            {
              data: [1],
              backgroundColor: ['#191c25'],
              borderWidth: 10,
              rotation: 0,
            },
          ],
        });
        setChartOptions((options) => ({
          ...options,
          borderRadius: 0,
          spacing: 0,
        }));
      }, delay);
    };

    const onJackpotBets = (bets) => {
      logStage('jackpot:bets', { bets });
      setRawBets(bets);
      congregateBets(bets);
      // Only force state to 'waiting' if not already counting or rolling
      if (usersBet() && !['counting', 'rolling'].includes(state())) {
        setState('waiting');
      }
    };

    const onJackpotCountStart = (countStartedAt, serverTime) => {
      logStage('jackpot:countStart', { countStartedAt, serverTime });
      setState('counting');
      let countStart = new Date(countStartedAt).getTime();
      let serverNow = serverTime ? new Date(serverTime).getTime() : Date.now();
      let timeSince = serverNow - countStart;
      let timeLeft = 30000 - timeSince; // Match backend BET_TIME_MS
      startCountdown(timeLeft);
    };

    const onJackpotRoll = (
      roundId,
      unhashedServerSeed,
      clientSeed,
      winnerBetId,
      ticket,
      serverTime
    ) => {
      logStage('jackpot:roll', {
        roundId,
        unhashedServerSeed,
        clientSeed,
        winnerBetId,
        ticket,
        serverTime,
      });
      clearCountdown();
      setTicket(ticket);
      let rotationAngle;
      let congregatedBet = bets().find((bet) => bet.user.id === winnerBetId);
      if (congregatedBet && chartData().datasets[0].backgroundColor) {
        const rAngle = calculateAngle(chartData(), congregatedBet.color);
        rotationAngle = 360 * 5 - (rAngle || 0);
      } else {
        rotationAngle = 360 * 5 - Math.floor(Math.random() * 360);
      }
      setAngle(parseInt(rotationAngle));
      setJackpot({ ...jackpot(), serverSeed: unhashedServerSeed });
      setClientSeed(clientSeed);
      setIsPlaying(true);
      // Disable chart animation for smooth spin
      setChartOptions((options) => ({
        ...options,
        animation: {
          duration: 0,
        },
      }));
      setState('rolling');
      setTimeout(() => {
        setIsPlaying(false);
        setState('winners');
        // Re-enable animation after spin
        setChartOptions((options) => ({
          ...options,
          animation: {
            duration: 1500,
          },
        }));
      }, 8000);
    };

    const onJackpotWinner = (winnerData) => {
      logStage('jackpot:winner', { winnerData });
      setIsPlaying(false);
      setWinner(winnerData);
      setState('winners');
      // Keep the colored chart visible while showing winner
    };

    // Remove only our specific handlers (preserves other components' listeners e.g. navbar)
    ws().off('jackpot:set', onJackpotSet);
    ws().off('jackpot:bets', onJackpotBets);
    ws().off('jackpot:on');
    ws().off('jackpot:new', onJackpotNew);
    ws().off('jackpot:countStart', onJackpotCountStart);
    ws().off('jackpot:roll', onJackpotRoll);
    ws().off('jackpot:winner', onJackpotWinner);

    ws().on('jackpot:set', onJackpotSet);
    ws().on('jackpot:new', onJackpotNew);
    ws().on('jackpot:bets', onJackpotBets);
    ws().on('jackpot:countStart', onJackpotCountStart);
    ws().on('jackpot:roll', onJackpotRoll);
    ws().on('jackpot:winner', onJackpotWinner);
  });

  function usersBet() {
    if (!user()) return;
    return bets()?.find((bet) => bet.user.id === user().id);
  }

  const defaultColor = '#262c52';
  const colors = [
    '#FF3838',
    '#38FF4C',
    '#FFAF38',
    '#3858FF',
    '#A738FF',
    '#42DAF5',
    '#FF6EE7',
    '#FF8629',
  ];

  const calculateAngle = (data, targetColor) => {
    const dataset = data.datasets[0];
    const total = dataset.data.reduce((acc, value) => acc + value, 0);
    const backgroundColors = dataset.backgroundColor;

    const targetIndex = backgroundColors.indexOf(targetColor);

    if (targetIndex === -1) {
      return null;
    }

    let startAngle = 0;
    for (let i = 0; i < targetIndex; i++) {
      startAngle += (dataset.data[i] / total) * 360;
    }

    const targetValue = dataset.data[targetIndex];
    const angle = startAngle + (targetValue / total) * 180;

    return angle;
  };

  function congregateBets(bets) {
    let total = 0;
    let combinedUserBets = [];
    let color = 0;

    bets.forEach((bet) => {
      const userId = bet.user.id;
      const existingUserBetIndex = combinedUserBets.findIndex(
        (userBet) => userBet.user.id === userId
      );

      let totalValue = bet.items.reduce((acc, item) => acc + item.value, 0);

      if (existingUserBetIndex !== -1) {
        combinedUserBets[existingUserBetIndex].amount += totalValue;
      } else {
        combinedUserBets.push({
          user: bet.user,
          amount: totalValue,
          color: colors[combinedUserBets.length % colors.length],
          items: bet.items,
        });

        color++;

        const newData = combinedUserBets.map((userBet) => userBet.amount);
        const newLabels = combinedUserBets.map((userBet) => userBet.user.name);

        setChartData({
          labels: newLabels,
          datasets: [
            {
              data: newData,
              backgroundColor: combinedUserBets.map(
                (userBet) => userBet.color || defaultColor
              ),
              borderWidth: 10,
              rotation: 0,
            },
          ],
        });

        setChartOptions((options) => ({
          ...options,
          borderRadius: 0,
          spacing: 0,
        }));
      }

      total += totalValue;
    });

    // Do not sort combinedUserBets; keep original order for color/avatar alignment

    if (state() === 'waiting' && bets.length === 0) {
      setChartData({
        labels: ['No bets'],
        datasets: [
          {
            data: [1],
            backgroundColor: ['#191c25'],
            borderWidth: 10,
            rotation: 0,
          },
        ],
      });

      setChartOptions((options) => ({
        ...options,
        borderRadius: 0,
        spacing: 0,
      }));
      // reset chart data
    }

    setTotal(total);
    setBets(combinedUserBets);
  }

  if (state() == 'waiting' && bets().length === 0) {
    setChartData({
      labels: ['No bets'],
      datasets: [
        {
          data: [1],
          backgroundColor: ['#191c25'],
          borderWidth: 10,
          rotation: 0,
        },
      ],
    });

    setChartOptions((options) => ({
      ...options,
      borderRadius: 0,
      spacing: 0,
    }));
  }
  return (
    <>
      {/* Game Selector at the top of the page */}
      <div class="jackpot-gameselector-row">
        <GameSelector />
      </div>

      {join() && <JackpotJoin close={() => setJoin(false)} />}

      <div className="jackpot-container fadein">
        <div className="jackpot-main-layout">
          <div className="jackpot-left">
            <div className="jackpot">
              <div className="jackpotWheel">
                <div
                  className={`chart-container${state() === 'rolling' || state() === 'winners' ? ' spin-wheel' : ''}`}
                  style={{
                    animation:
                      state() === 'rolling' || state() === 'winners'
                        ? undefined // animation handled by class
                        : 'none',
                    '--rotation-angle': `${angle()}deg`,
                  }}
                >
                  <div className="wheel">
                    <Doughnut
                      cx="50%"
                      cy="50%"
                      data={chartData()}
                      options={chartOptions()}
                    />
                  </div>

                  {/* Render avatars on pie chart sections */}
                  {bets().length > 0 && (
                    <For each={bets()}>
                      {(bet, index) => {
                        const totalValue = total();
                        let startAngle = 0;

                        // Calculate start angle by summing up previous bets
                        for (let i = 0; i < index(); i++) {
                          startAngle += (bets()[i].amount / totalValue) * 360;
                        }

                        // Calculate middle angle of this user's section
                        const sectionAngle = (bet.amount / totalValue) * 360;
                        const middleAngle = startAngle + sectionAngle / 2;

                        // For 2 users, increase radius and use no angle offset for better centering
                        let avatarAngleOffset = 0;
                        let avatarRadius = 35;
                        if (bets().length === 2) {
                          avatarRadius = 38; // push avatars further out for 2 users
                          avatarAngleOffset = 0; // no angle offset
                        }
                        const angleInRadians =
                          ((middleAngle - 90 + avatarAngleOffset) * Math.PI) /
                          180;

                        let x = 50 + avatarRadius * Math.cos(angleInRadians);
                        const y = 50 + avatarRadius * Math.sin(angleInRadians);

                        // Adjust avatar vertical offset if only one user, responsive for mobile
                        let singleAvatarOffset = 15;
                        if (bets().length === 1 && window.innerWidth <= 480) {
                          singleAvatarOffset = -20;
                        }
                        const avatarStyle = {
                          left: `${x}%`,
                          top: `${y}%`,
                          transform:
                            bets().length === 1
                              ? `translate(-50%, -50%) translateY(${singleAvatarOffset}px)`
                              : undefined,
                        };
                        return (
                          <div
                            className="chart-avatar"
                            style={avatarStyle}
                            onClick={() =>
                              setSearchParams({ user: bet.user.id })
                            }
                          >
                            <img
                              src={`${import.meta.env.VITE_SERVER_URL}/user/${bet.user.id}/img`}
                              alt={bet.user.username}
                            />
                          </div>
                        );
                      }}
                    </For>
                  )}
                </div>
                <div className="jackpotInfo">
                  {/* Winner/spinner/timer content restored from old logic */}
                  {(state() == 'waiting' ||
                    state() == 'counting' ||
                    state() == 'rolling' ||
                    state() == 'spinning' ||
                    state() == 'winners') && (
                    <>
                      <div className="totalAmount">
                        <img
                          src="/assets/icons/coin.svg"
                          height="45"
                          width="45"
                          alt=""
                        />
                        <Countup end={total()} gray={true} />
                      </div>
                    </>
                  )}
                  {state() === 'rolling' && (
                    <div>{spinnerContent['rolling']()}</div>
                  )}
                  {state() === 'spinning' && (
                    <div>{spinnerContent['rolling']()}</div>
                  )}
                  {state() === 'counting' && (
                    <div>{spinnerContent['counting']()}</div>
                  )}
                  {state() === 'winners' && (
                    <div>{spinnerContent['winners']()}</div>
                  )}
                </div>
                {(state() === 'waiting' || state() === 'counting') && (
                  <button
                    className="join"
                    onClick={() => {
                      if (user()) {
                        setJoin(true);
                      } else {
                        setSearchParams({ modal: 'login' });
                      }
                    }}
                    disabled={usersBet()?.amount ? true : false}
                  >
                    {usersBet()?.amount ? (
                      <span>JOINED</span>
                    ) : (
                      <span>JOIN</span>
                    )}
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="jackpot-right">
            <div className="stats">
              <div className="stat">
                <p>
                  {(((usersBet()?.amount || 0) / (total() || 1)) * 100).toFixed(
                    2
                  )}
                  %
                </p>
                <p>YOUR CHANCE</p>
              </div>

              <div className="stat">
                <p>{bets()?.length}</p>
                <p>TOTAL PLAYERS</p>
              </div>

              <div className="stat">
                <p className="white align">
                  <img
                    className="stat-coin"
                    src="/assets/icons/coin.svg"
                    height="21"
                    width="21"
                    alt=""
                  />
                  <Countup end={total()} gray={true} />
                </p>

                <p className="gold">TOTAL ITEMS</p>
              </div>
            </div>

            <div className="infoBoxes">
              {bets()
                .sort((a, b) => b.items.length - a.items.length)
                .map((bet, index) => (
                  <JackpotBox
                    key={index}
                    bet={bet}
                    color={bet.color}
                    total={total()}
                  />
                ))}

              {serverSeed() && (
                <>
                  <span className="seed">Server Seed: {serverSeed()}</span>
                  <span className="seed">
                    Client Seed: {clientSeed() ? clientSeed() : 'Not Set'}
                  </span>

                  {bets().length !== 0 && (
                    <div className="betDisplay scrollable">
                      {bets().map((bet, index) =>
                        bet.items.map((item, itemIndex) => (
                          <div className="betRow" key={`${index}-${itemIndex}`}>
                            <JackpotBet
                              item={item}
                              user={bet.user.id}
                              color={bet.color}
                            />
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      <style jsx>
        {`
          .winner-username {
            max-width: 220px;
            min-width: 0;
            flex-shrink: 1;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
            vertical-align: bottom;
          }
          .details {
            display: flex;
            align-items: center;
            gap: 6px;
            max-width: 180px;
            min-width: 0;
          }
          .jackpot-container {
            width: 100%;
            max-width: 1600px;
            height: fit-content;
            box-sizing: border-box;
            padding: 30px 20px;
            margin: 0 auto;
          }

          .jackpot-main-layout {
            display: flex;
            gap: 40px;
            align-items: flex-start;
            justify-content: center;
          }

          .jackpot-left {
            flex: 0 0 auto;
            display: flex;
            flex-direction: column;
            align-items: center;
            margin-top: 40px;
          }

          .jackpot-right {
            flex: 1;
            display: flex;
            flex-direction: column;
            gap: 20px;
            max-width: 800px;
          }

          .jackpot {
            position: relative;
            width: 500px;
            height: 500px;
            max-width: 100%;
            margin: 0 auto;
            aspect-ratio: 1;
          }

          .jackpotWheel {
            position: relative;
            width: 100%;
            height: 100%;
            border-radius: 50%;
            aspect-ratio: 1;
          }

          .chart-container {
            position: relative;
            width: 100%;
            height: 100%;
          }

          .wheel {
            width: 100%;
            height: 100%;
            position: relative;
          }

          .chart-avatar {
            position: absolute;
            width: 55px;
            height: 55px;
            transform: translate(-50%, -50%) translateY(12px);
            cursor: pointer;
            z-index: 15;
            transition: transform 0.2s ease;
            pointer-events: auto;
          }

          .chart-avatar:hover {
            transform: translate(-50%, -50%) translateY(12px) scale(1.15);
          }

          .chart-avatar img {
            width: 100%;
            height: 100%;
            border-radius: 50%;
            border: none;
            background: none;
            display: block;
            object-fit: cover;
          }

          .jackpotWheel::after {
            content: '';
            position: absolute;
            top: 75px;
            left: 50%;
            width: 0;
            height: 0;
            border-left: 32px solid transparent;
            border-right: 32px solid transparent;
            border-bottom: 52px solid #15161b;
            transform: translateX(-50%);
            z-index: 20;
          }

          .jackpotInfo {
            position: absolute;
            top: 45%;
            left: 50%;
            transform: translate(-50%, -50%);
            text-align: center;
            z-index: 10;
            pointer-events: none;
            width: 100%;
            padding: 0 20px;
            box-sizing: border-box;
          }

          .totalPot {
            color: #fff;
            font-size: 18px;
            margin: 0 0 10px 0;
            font-weight: 600;
          }

          .totalAmount {
            display: flex;
            align-items: center;
            justify-content: center;
            color: #fff;
            font-size: 32px;
            gap: 0;
          }

          .totalAmount .gray {
            margin-left: 0;
          }

          .totalAmount img {
            margin-right: 6px;
          }

          .spin-wheel {
            animation: spin 6s cubic-bezier(0.68, -0.55, 0.27, 1.55) forwards !important;
          }

          @keyframes spin {
            from {
              transform: rotate(0deg);
            }
            to {
              transform: rotate(var(--rotation-angle));
            }
          }

          @keyframes spin-base {
            from {
              transform: rotate(0deg);
            }
            to {
              transform: rotate(var(--rotation-angle));
            }
          }

          .spin-wheel {
            animation: spin-base 6s cubic-bezier(0.68, -0.55, 0.27, 1.55)
              forwards !important;
          }

          .infoBoxes {
            display: flex;
            flex-direction: column;
            width: 100%;
            align-items: center;
          }

          .jackpot-header {
            display: flex;
            justify-content: space-between;
          }

          .header-section {
            display: flex;
            align-items: center;
            flex-grow: 1;
            gap: 15px;
          }

          .right {
            justify-content: flex-end;
          }

          .title {
            color: #fff;
            font-size: 18px;
            font-weight: 700;

            display: flex;
            align-items: center;
            gap: 8px;
          }

          .join {
            position: absolute;
            top: 53%;
            left: 50%;
            transform: translate(-50%, 10px);
            height: 42px;
            min-width: 150px;
            padding: 0 20px;
            background: #05b429;
            border: none;
            border-radius: 8px;
            color: #ffffff;
            font-family: 'Montserrat', sans-serif;
            font-weight: 600;
            font-size: 14px;
            cursor: pointer;
            transition: all 0.2s;
            pointer-events: auto;
            z-index: 15;
            white-space: nowrap;
          }

          .join:hover:not(:disabled) {
            background: #04a023;
            transform: translate(-50%, 8px);
          }

          .join:disabled {
            background: #034d12;
            cursor: not-allowed;
            opacity: 0.6;
          }

          .bar {
            margin: 25px 0;
            border-radius: 555px;
            background: #5a5499;
            height: 1px;
            flex: 1;
          }

          .stats {
            display: flex;
            align-items: center;
            justify-content: flex-start;
            gap: 20px;
            margin-bottom: 20px;
            flex-wrap: nowrap;
          }

          .stat {
            display: flex;
            align-items: center;
            justify-content: center;
            flex-direction: column;

            flex: 1 1 auto;
            min-width: 0;
            height: 90px;
            background: #191c25;
            border: 1px solid #2a2d38;

            border-radius: 10px;
            gap: 10px;

            color: #fff;
            font-family: 'Montserrat', sans-serif;
            font-size: 20px;
            font-weight: 600;

            padding: 10px;
            white-space: nowrap;
            position: relative;
          }

          .stat p:last-child {
            color: #8a8c99;
            font-size: 13px;
            font-weight: 600;
          }

          .align {
            display: flex;
            align-items: center;
          }

          .jackpot-gameselector-row {
            display: flex;
            justify-content: center;
            margin: 24px 0;
            width: 100%;
          }
          @media screen and (max-width: 768px) {
            .jackpot-gameselector-row {
              align-items: center;
            }
          }

          .stat-coin {
            margin-right: 4px;
          }

          @media screen and (max-width: 768px) {
            .chart-avatar {
              width: 45px;
              height: 45px;
              transform: translate(-50%, -50%) translateY(-14px);
            }

            .chart-avatar:hover {
              transform: translate(-50%, -50%) translateY(-14px) scale(1.15);
            }
          }

          @media screen and (max-width: 360px) {
            .chart-avatar {
              width: 32px;
              height: 32px;
              transform: translate(-50%, -50%) translateY(-18px);
            }

            .chart-avatar:hover {
              transform: translate(-50%, -50%) translateY(-18px) scale(1.15);
            }
          }

          .timer-container {
            width: 100%;
            height: 35px;

            border-radius: 8px;
            border: 1px solid #2a2d38;
            background: #1f2229;

            margin: 25px 0;
            position: relative;
            padding: 10px;
          }

          .users {
            width: 100%;
            height: 100px;

            display: flex;
            justify-content: center;
            align-items: center;
            position: relative;

            border-radius: 8px;
            background: #191c25;
            border: 1px solid #2a2d38;
            padding: 10px;

            display: flex;
            gap: 8px;

            overflow: hidden;
          }

          .winner {
            display: flex;
            align-items: center;
            justify-content: center;
            width: 100%;
            max-width: 100%;
          }

          .winner > div {
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            width: 100%;
          }

          .details {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 6px;
            flex-wrap: wrap;
            white-space: normal;
            font-size: 14px;
            text-align: center;
            margin-top: 10px;
          }

          .details img {
            margin: 0 2px;
          }

          .details .bold.white {
            display: flex;
            align-items: center;
          }

          .details .gray {
            font-size: 0.8em;
            margin-left: 0;
          }

          .wonText {
            color: #8a8c99;
            font-size: 12px;
          }

          .spinner {
            display: flex;
            gap: 8px;

            position: absolute;
            left: 50%;
          }

          .arrow {
            position: absolute;
            top: -8px;
          }

          .bets {
            display: flex;
            justify-content: center;
            gap: 20px;
            margin-top: 15px;
            position: relative;
            flex-wrap: wrap;
            float: right;
          }

          .betDisplay {
            display: flex;
            flex-direction: row;
            gap: 8px;
            margin-top: 8px;
            overflow-x: auto;
            overflow-y: hidden;
            white-space: nowrap;
            max-width: 600px;
            background-color: transparent;
          }

          .scrollable {
            max-height: 400px;
            width: 100%;
            padding: 10px;
            border-radius: 10px;
            overflow: auto;
            overflow-x: visible;
            background: #191c25;
            border: 1px solid #2a2d38;
          }

          .betDisplay::-webkit-scrollbar {
            height: 0px;
          }

          .betRow {
            display: inline-block;
            vertical-align: top;
            width: 150px;
            flex-shrink: 0;
            margin-right: 8px;
            margin-bottom: 0;
          }

          .seed {
            color: #888a95;
            font-size: 13px;
            text-align: center;
          }

          .timer {
            position: absolute;
            left: 50%;
            top: -60px;
            transform: translateX(-50%);
            display: flex;
            justify-content: center;
            align-items: center;
            width: 120px;
            height: 40px;
            background: #1f2229;
            border: 1px solid #2a2d38;
            border-radius: 8px;
            color: white;
            font-size: 14px;
            text-align: center;
            font-family: 'Montserrat', sans-serif;
            font-weight: 600;
          }

          .timer span {
            display: flex;
            align-items: center;
            gap: 6px;
          }

          .timer img {
            margin-right: 0;
          }

          .userImage {
            display: flex;
            position: relative;
            margin-bottom: 10px;
            justify-content: center;
          }

          @media screen and (max-width: 1200px) {
            .jackpot-main-layout {
              flex-direction: column;
              align-items: center;
            }

            .jackpot-left {
              margin-top: 0;
            }

            .jackpot-right {
              max-width: 100%;
              width: 100%;
            }

            .stats {
              justify-content: center;
            }

            .infoBoxes {
              align-items: center;
            }

            .betDisplay {
              max-width: 100%;
              justify-content: center;
            }

            .bets {
              float: none;
              justify-content: center;
            }
          }

          @media screen and (max-width: 768px) {
            .jackpot-container {
              padding: 20px 15px;
              overflow-x: hidden;
            }

            .jackpot {
              width: min(400px, 90vw);
              height: min(400px, 90vw);
              margin: 0 auto;
            }

            .jackpot-left {
              margin-top: 0;
              width: 100%;
              display: flex;
              justify-content: center;
            }

            .jackpotWheel::after {
              top: 50px;
              border-left: 26px solid transparent;
              border-right: 26px solid transparent;
              border-bottom: 42px solid #15161b;
            }

            .jackpotInfo {
              top: 42%;
            }

            .join {
              top: 50%;
            }

            .totalPot {
              font-size: 16px;
            }

            .totalAmount {
              font-size: 24px;
            }

            .totalAmount img {
              height: 35px;
              width: 35px;
            }

            .join {
              height: 38px;
              min-width: 130px;
              font-size: 13px;
            }

            .stats {
              gap: 15px;
            }

            .stat {
              height: 80px;
              font-size: 15px;
            }

            .stat p:last-child {
              font-size: 10px;
            }

            .stat-coin {
              height: 18px !important;
              width: 18px !important;
              margin-right: 6px;
            }

            .scrollable {
              max-height: 300px;
            }

            .seed {
              font-size: 11px;
            }

            .infoBoxes {
              width: 100%;
              align-items: center;
              padding: 0 10px;
              box-sizing: border-box;
            }

            .betDisplay {
              max-width: 100%;
              width: 100%;
            }

            .bets {
              float: none;
              width: 100%;
              justify-content: center;
            }

            .currentPot {
              font-size: 18px;
            }
          }

          @media screen and (max-width: 480px) {
            .timer {
              top: -38px;
              width: 80px;
              height: 24px;
              font-size: 9px;
            }
            .jackpot-container {
              padding: 15px 10px;
            }

            .jackpot {
              width: min(340px, 88vw);
              height: min(340px, 88vw);
              margin: 0 auto;
            }

            .jackpotWheel::after {
              top: 50px;
              border-left: 22px solid transparent;
              border-right: 22px solid transparent;
              border-bottom: 34px solid #15161b;
            }

            .jackpotInfo {
              top: 40%;
            }

            .join {
              top: 48%;
            }

            .totalPot {
              font-size: 14px;
            }

            .totalAmount {
              font-size: 20px;
            }

            .totalAmount img {
              height: 28px;
              width: 28px;
            }

            .join {
              height: 36px;
              min-width: 120px;
              font-size: 12px;
            }

            .timer {
              top: -50px;
              width: 95px;
              height: 32px;
              font-size: 11px;
            }

            .timer img {
              height: 14px;
              width: 12px;
            }

            .stat {
              width: 100%;
              height: 70px;
              font-size: 13px;
            }

            .stat p:last-child {
              font-size: 9px;
            }

            .stat-coin {
              height: 16px !important;
              width: 16px !important;
              margin-right: 5px;
            }

            .scrollable {
              max-height: 250px;
            }

            .seed {
              font-size: 10px;
            }

            .currentPot {
              font-size: 14px;
            }

            .userImage {
              top: -180%;
            }

            .userImage img {
              height: 40px;
              width: 40px;
            }

            .infoBoxes {
              padding: 0 5px;
            }

            .betDisplay {
              max-width: 100%;
              width: calc(100% - 10px);
            }

            .betRow {
              width: 120px;
              margin-right: 10px;
            }
          }

          @media screen and (max-width: 360px) {
            .jackpot {
              width: min(300px, 85vw);
              height: min(300px, 85vw);
              margin: 0 auto;
            }

            .jackpotWheel::after {
              top: 44px;
              border-left: 18px solid transparent;
              border-right: 18px solid transparent;
              border-bottom: 28px solid #15161b;
            }

            .jackpotInfo {
              top: 40%;
            }

            .join {
              top: 48%;
            }

            .totalPot {
              font-size: 12px;
            }

            .totalAmount {
              font-size: 18px;
            }

            .totalAmount img {
              height: 24px;
              width: 24px;
            }

            .join {
              height: 32px;
              min-width: 100px;
              font-size: 11px;
            }

            .timer {
              top: -45px;
              width: 85px;
              height: 28px;
              font-size: 10px;
            }

            .seed {
              font-size: 9px;
            }
          }
        `}
      </style>
    </>
  );
}

export default Jackpot;
