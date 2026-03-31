import { A, useSearchParams, useLocation } from '@solidjs/router';
import {
  createSignal,
  createEffect,
  For,
  Show,
  onMount,
  onCleanup,
} from 'solid-js';
import Circularprogress from '../Level/circularprogress';
import { progressToNextLevel } from '../../resources/levels';
import { useGame } from '../../contexts/gamecontext';
import { useWebsocket } from '../../contexts/socketprovider';
import BottomNavBar from './mobilenav';
import UserDropdown from './userdropdown';
import WalletDropdown from './walletdropdown';
import NotificationDropdown from './notificationdropdown';
import { addDropdown, logout, isPossessing, unpossess } from '../../util/api';
import { useNotifications } from '../../contexts/notificationcontext';
import Inventory from '../Inventory/inventory';
import Giveaway from '../Giveaway/giveaway';
import DepositModal from '../Deposits/depositmodal';
import WithdrawModalComponent from '../Withdraws/withdrawmodalcomponent';
import VaultModal from '../Vault/vaultmodal';

function NavBar(props) {
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const [game, setGame, getTheme] = useGame();
  const [socket] = useWebsocket();
  const [userDropdown, setUserDropdown] = createSignal(false);
  const [balanceDropdown, setBalanceDropdown] = createSignal(false);
  const [notificationDropdown, setNotificationDropdown] = createSignal(false);
  const [show, setShow] = createSignal(false);
  const [showGiveaway, setShowGiveaway] = createSignal(false);
  const [showDeposit, setShowDeposit] = createSignal(false);
  const [showWithdraw, setShowWithdraw] = createSignal(false);
  const [showVault, setShowVault] = createSignal(false);
  const [possessing, setPossessing] = createSignal(isPossessing());
  const [jackpotValues, setJackpotValues] = createSignal({
    sab: 0,
    sd: 0,
    mm2: 0,
    amp: 0,
    tap: 0,
  });

  let notifications;
  try {
    notifications = useNotifications();
  } catch (e) {
    notifications = { unreadCount: () => 0 };
  }
  const { unreadCount } = notifications;

  // Check possession status periodically
  createEffect(() => {
    const interval = setInterval(() => {
      setPossessing(isPossessing());
    }, 1000);
    return () => clearInterval(interval);
  });

  // Update CSS variables based on current game theme
  createEffect(() => {
    const theme = getTheme();
    if (theme && theme.primaryColor) {
      document.documentElement.style.setProperty(
        '--primary-color',
        theme.primaryColor
      );
    }
  });

  const [currencyDropdown, setCurrencyDropdown] = createSignal(false);

  addDropdown(setUserDropdown);

  // Subscribe to all game jackpot rooms for real-time value updates
  createEffect(() => {
    const ws = socket();
    if (!ws || !ws.connected) return;

    const games = ['sab', 'sd', 'mm2', 'amp', 'tap'];

    // Unsubscribe from all previous game rooms
    ws.emit('jackpot:unsubscribe', { game: null });

    // Subscribe to each game's jackpot room
    games.forEach((gameId) => {
      ws.emit('jackpot:subscribe', { game: gameId });
    });

    // Named handlers so we can remove only our listeners without affecting jackpot.jsx
    function handleJackpotSet(data) {
      let gameType = data?.round?.game?.toLowerCase();

      if (!gameType && data?.bets && data.bets.length > 0) {
        const firstBet = data.bets[0];
        if (firstBet.items && firstBet.items.length > 0) {
          gameType = firstBet.items[0].game?.toLowerCase();
        }
      }

      if (!gameType) gameType = game()?.toLowerCase();

      if (gameType) {
        let totalValue = 0;
        if (data?.bets && data.bets.length > 0) {
          totalValue = data.bets.reduce((sum, bet) => {
            const betValue =
              bet.items?.reduce(
                (itemSum, item) => itemSum + (item.value || 0),
                0
              ) || 0;
            return sum + betValue;
          }, 0);
        }
        setJackpotValues((prev) => ({ ...prev, [gameType]: totalValue }));
      }
    }

    function handleJackpotBets(bets) {
      if (bets && bets.length > 0) {
        const firstBet = bets[0];
        let gameType = null;

        if (firstBet.items && firstBet.items.length > 0) {
          gameType = firstBet.items[0].game?.toLowerCase();
        }

        if (!gameType) gameType = game()?.toLowerCase();

        if (gameType) {
          const totalValue = bets.reduce((sum, bet) => {
            const betValue =
              bet.items?.reduce(
                (itemSum, item) => itemSum + (item.value || 0),
                0
              ) || 0;
            return sum + betValue;
          }, 0);
          setJackpotValues((prev) => ({ ...prev, [gameType]: totalValue }));
        }
      }
    }

    function handleJackpotNew(roundData) {
      const gameType = roundData?.game?.toLowerCase();
      if (gameType) {
        setJackpotValues((prev) => ({ ...prev, [gameType]: 0 }));
      }
    }

    // Remove only our specific listeners (not all listeners for these events)
    ws.off('jackpot:set', handleJackpotSet);
    ws.off('jackpot:bets', handleJackpotBets);
    ws.off('jackpot:new', handleJackpotNew);

    ws.on('jackpot:set', handleJackpotSet);
    ws.on('jackpot:bets', handleJackpotBets);
    ws.on('jackpot:new', handleJackpotNew);
  });

  // Close notification dropdown when clicking outside
  createEffect(() => {
    const handleClickOutside = (event) => {
      const notificationContainer = document.querySelector(
        '.notification-bell-container'
      );
      if (
        notificationDropdown() &&
        notificationContainer &&
        !notificationContainer.contains(event.target)
      ) {
        setNotificationDropdown(false);
      }
    };
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  });

  // Auto-open deposit modal with SAB when ?modal=sab is in URL
  createEffect(() => {
    if (searchParams.modal === 'sab') {
      setShowDeposit(true);
    }
    if (searchParams.modal === 'sabwithdraw') {
      setShowWithdraw(true);
    }
  });

  function formatJackpotValue(value) {
    if (!value || value === 0) return '';
    if (value >= 1_000_000) return (value / 1_000_000).toFixed(1) + 'M';
    if (value >= 1_000) return (value / 1_000).toFixed(1) + 'K';
    return value.toFixed(0);
  }

  // Get formatted jackpot value for current game
  const currentJackpotValue = () => {
    const currentGame = game()?.toLowerCase();
    const allValues = jackpotValues();
    const value = allValues[currentGame] || 0;
    return formatJackpotValue(value);
  };

  const navItems = {
    Coinflip: {
      icon: '/assets/icons/coinflip-home.svg',
      link: '/coinflip',
      name: 'Coinflip',
    },
    Jackpot: {
      icon: '/assets/icons/jackpot-home.svg',
      link: '/jackpot',
      name: 'Jackpot',
    },
    Leaderboard: {
      icon: '/assets/icons/leaderboard-home.svg',
      link: '/leaderboard',
      name: 'Leaderboard',
    },
    Races: {
      icon: '/assets/icons/race-home.svg',
      link: '/races',
      name: 'Race',
    },
    Marketplace: {
      icon: '/assets/icons/marketplace-home.svg',
      link: '/marketplace',
      name: 'Marketplace',
    },
    /*  Trades: {
      icon: '/assets/icons/trade-home.svg',
      link: '/trades',
      name: 'Trades',
    }, */
  };

  function isNavActive(link, key) {
    let path = location.pathname.split('?')[0] || '';
    path = path.replace(/\/+$/, '');
    if (path === '') path = '/';

    let l = link.replace(/\/+$/, '');
    if (l === '') l = '/';

    return (
      path === l ||
      (path === '/' && key === 'Coinflip') ||
      path.startsWith(l + '/')
    );
  }

  return (
    <>
      {show() && (
        <Inventory
          close={() => setShow(false)}
          total={flips()?.reduce((val, flip) => val + flip?.amount, 0)}
        />
      )}

      {showGiveaway() && (
        <Giveaway
          close={() => setShowGiveaway(false)}
          total={flips()?.reduce((val, flip) => val + flip?.amount, 0)}
        />
      )}

      {showDeposit() && (
        <DepositModal
          initialType={searchParams.modal === 'sab' ? 'sab' : null}
          close={() => {
            setShowDeposit(false);
            // Clear modal param after closing
            setSearchParams({ modal: undefined });
          }}
        />
      )}

      {showWithdraw() && (
        <WithdrawModalComponent
          close={() => {
            setShowWithdraw(false);
            setSearchParams({ modal: undefined });
          }}
          initialType={searchParams.modal === 'sabwithdraw' ? 'sab' : null}
        />
      )}

      {showVault() && <VaultModal close={() => setShowVault(false)} />}

      <div class="navbar-container">
        <div class="navbar-logo-fixed">
          <A href="/">
            <img src={getTheme().logo} height="50" alt={getTheme().name} />
          </A>
        </div>
        <div
          class="main-navbar"
          classList={{ 'sidebar-collapsed': !props.sidebarVisible }}
        >
          <div class="content between">
            <div class="header-links">
              <For each={Object.keys(navItems)}>
                {(itemKey) => (
                  <div
                    class={`header-link ${isNavActive(navItems[itemKey].link, itemKey) ? 'active' : ''}`}
                  >
                    <A href={navItems[itemKey].link}>
                      <div class="header-link-content">
                        <img
                          class={
                            itemKey === 'Races'
                              ? 'nav-icon nav-icon--race'
                              : 'nav-icon'
                          }
                          src={navItems[itemKey].icon}
                          alt=""
                        />
                        <span class="nav-item-text">
                          {navItems[itemKey].name}
                          <Show
                            when={
                              itemKey === 'Jackpot' && currentJackpotValue()
                            }
                          >
                            <span class="jackpot-value">
                              ({currentJackpotValue()})
                            </span>
                          </Show>
                        </span>
                      </div>
                    </A>
                  </div>
                )}
              </For>
            </div>
            <div class="parent-container">
              <div class={'content-block'}>
                {props.user && (
                  <div class="wallet-container">
                    <div class="wallet-balance-display">
                      <div class="balance-section">
                        <img
                          className="dollar-icon"
                          src="/assets/icons/balance-coin.svg"
                          height="20"
                        />
                        <span class="balance-amount">
                          {(props?.user?.balance).toFixed(2)}
                        </span>
                      </div>
                      <Show when={game()?.toLowerCase() === 'sd'}>
                        <div class="gems-section">
                          <img
                            className="gems-icon"
                            src="/assets/icons/gem.svg"
                            height="18"
                            alt="gems"
                          />
                          <span class="gems-amount">
                            {(props?.user?.sd_gems || 0).toLocaleString()}
                          </span>
                        </div>
                      </Show>
                      <button
                        class="wallet-button"
                        onClick={() => setBalanceDropdown(!balanceDropdown())}
                      >
                        <svg
                          class="wallet-icon"
                          width="18"
                          height="18"
                          viewBox="0 0 24 24"
                          fill="currentColor"
                          xmlns="http://www.w3.org/2000/svg"
                        >
                          <path d="M21 18v1c0 1.1-.9 2-2 2H5c-1.11 0-2-.9-2-2V5c0-1.1.89-2 2-2h14c1.1 0 2 .9 2 2v1h-9c-1.11 0-2 .9-2 2v8c0 1.1.89 2 2 2h9zm-9-2h10V8H12v8zm4-2.5c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5z" />
                        </svg>
                        <span>Wallet</span>
                      </button>
                    </div>

                    <WalletDropdown
                      active={balanceDropdown()}
                      setActive={setBalanceDropdown}
                      setShow={setShow}
                      setShowGiveaway={setShowGiveaway}
                      setShowDeposit={setShowDeposit}
                      setShowWithdraw={setShowWithdraw}
                    />
                  </div>
                )}
              </div>
            </div>

            <div
              class={[
                'user-container',
                !props.user && 'user-container_button',
              ].join(' ')}
            >
              {props.user ? (
                <>
                  <Show when={possessing()}>
                    <button
                      onClick={unpossess}
                      class="exit-possession-btn"
                      style={{
                        background: '#dc3545',
                        border: '1px solid #e74c3c',
                        color: 'white',
                        padding: '8px 16px',
                        'border-radius': '6px',
                        cursor: 'pointer',
                        'font-weight': '600',
                        'font-size': '13px',
                        'font-family': 'Montserrat, sans-serif',
                        transition: 'all 0.2s',
                        'margin-right': '12px',
                        height: '38px',
                        display: 'flex',
                        'align-items': 'center',
                        gap: '6px',
                      }}
                      onMouseOver={(e) =>
                        (e.currentTarget.style.background = '#f14455ff')
                      }
                      onMouseOut={(e) =>
                        (e.currentTarget.style.background = '#dc3545')
                      }
                    >
                      <svg
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="white"
                      >
                        <path d="M17 7l-1.41 1.41L18.17 11H8v2h10.17l-2.58 2.58L17 17l5-5zM4 5h8V3H4c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h8v-2H4V5z" />
                      </svg>
                      EXIT ACCOUNT
                    </button>
                  </Show>

                  {/* Notification Bell */}
                  <div
                    class="notification-bell-container"
                    onClick={(e) => {
                      e.stopPropagation();
                      setNotificationDropdown(!notificationDropdown());
                    }}
                  >
                    <div class="notification-bell">
                      <svg
                        width="18"
                        height="18"
                        viewBox="0 0 16 16"
                        fill="currentColor"
                      >
                        <path d="M8 16a2 2 0 0 0 2-2H6a2 2 0 0 0 2 2m.995-14.901a1 1 0 1 0-1.99 0A5 5 0 0 0 3 6c0 1.098-.5 6-2 7h14c-1.5-1-2-5.902-2-7 0-2.42-1.72-4.44-4.005-4.901" />
                      </svg>
                      <Show when={unreadCount() > 0}>
                        <div class="notification-badge">{unreadCount()}</div>
                      </Show>
                    </div>
                    <NotificationDropdown active={notificationDropdown()} />
                  </div>

                  <div
                    class={
                      'Cashier__Dropdown__Links-wrapper ' +
                      (userDropdown() ? 'active' : '')
                    }
                    onClick={(e) => {
                      setUserDropdown(!userDropdown());
                      e.stopPropagation();
                    }}
                  >
                    <div class="avatar-wrapper">
                      <Circularprogress
                        progress={progressToNextLevel(props?.user?.xp || 0)}
                      >
                        <div class="avatar">
                          <img
                            src={`${import.meta.env.VITE_SERVER_URL}/user/${
                              props.user?.id
                            }/img`}
                            width="31"
                            height="31"
                          />
                        </div>
                      </Circularprogress>
                      <p class="avatar-username">{props.user?.username}</p>
                    </div>

                    <svg
                      class="arrow"
                      width="7"
                      height="5"
                      viewBox="0 0 7 5"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        d="M3.50001 0.994671C3.62547 0.994671 3.7509 1.04269 3.84655 1.13852L6.8564 4.15579C7.04787 4.34773 7.04787 4.65892 6.8564 4.85078C6.66501 5.04263 6.5 4.99467 6.16316 4.99467L3.50001 4.99467L1 4.99467C0.5 4.99467 0.335042 5.04254 0.14367 4.85068C-0.0478893 4.65883 -0.0478893 4.34764 0.14367 4.1557L3.15347 1.13843C3.24916 1.04258 3.3746 0.994671 3.50001 0.994671Z"
                        fill="#676b75"
                      />
                    </svg>

                    <UserDropdown
                      user={props?.user}
                      active={userDropdown()}
                      setActive={setUserDropdown}
                      setShowVault={setShowVault}
                    />
                  </div>
                </>
              ) : (
                <button
                  class="Button__Primary Signin__Button__User"
                  onClick={() => setSearchParams({ modal: 'login' })}
                >
                  Login
                </button>
              )}
            </div>
          </div>
        </div>
        <div class="mobile-bottom-nav">
          <BottomNavBar chat={props.chat} setChat={props.setChat} />
        </div>
      </div>

      <style jsx>{`
        .navbar-container {
          width: 100%;
          height: fit-content;
          position: sticky;
          top: 0;
          left: 0;
          z-index: 21;

          /* Prevent iOS notch/status bar overlap on refresh */
          padding-top: constant(safe-area-inset-top);
          padding-top: env(safe-area-inset-top, 0px);
          background: #1f2229;
        }

        .mobile-bottom-nav {
          z-index: 1000;
        }

        .main-navbar {
          width: 100%;
          height: calc(85px + constant(safe-area-inset-top));
          height: calc(85px + env(safe-area-inset-top, 0px));

          padding-top: constant(safe-area-inset-top);
          padding-top: env(safe-area-inset-top, 0px);

          background: linear-gradient(135deg, #1f2229 0%, #1f2229 100%);
          border-bottom: 2px solid #34373e;

          display: flex;
          justify-content: center;

          padding: 0 25px;
          z-index: 1;
          position: relative;
          transition: padding-left 0.3s ease;
        }

        .main-navbar.sidebar-collapsed {
          padding-left: 375px;
        }

        @media (max-width: 1440px) {
          .main-navbar.sidebar-collapsed {
            padding-left: 325px;
          }
        }

        .main-navbar .content {
          max-width: 100%;
        }

        .content {
          width: 100%;
          max-width: 1175px;
          display: flex;
          align-items: center;
          gap: 20px;
        }

        .content.between {
          justify-content: space-between;
          align-items: center;
        }

        .navbar-logo-fixed {
          position: fixed;
          left: 0;
          top: 0;
          width: 350px;
          height: 85px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: #1f2229;
          border-bottom: 2px solid #34373e;
          z-index: 11;
        }

        @media (max-width: 1440px) {
          .navbar-logo-fixed {
            width: 300px;
          }
        }

        @media (max-width: 1250px) {
          .navbar-logo-fixed {
            display: none;
          }
        }

        .navbar-logo-fixed img {
          display: block;
        }

        .content-nav {
          width: 100%;
          max-width: 1175px;
          margin: 0 auto;
          display: flex;
          align-items: center;
          gap: 20px;
        }

        .content-nav.between {
          justify-content: space-between;
        }

        .header-links {
          display: flex;
          align-items: stretch;
          height: 85px;
          gap: 0;
          position: relative;
          z-index: 3;
        }

        .header-link {
          width: 9vw;
          height: 100%;
          display: inline-block;
          text-align: center;
          line-height: 70px;
          transform: skewX(26deg);
          transition: background-color 0.4s cubic-bezier(0.4, 0, 0.2, 1) 0s;
          transition-behavior: normal;
          transition-duration: 0.4s;
          transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
          transition-delay: 0s;
          transition-property: background-color;
          cursor: pointer;
          position: relative;
          z-index: 0;
          white-space: nowrap;
          border-right: 1px solid #34373e;
          border-bottom: 3px solid transparent;
        }

        .header-link::after {
          content: '';
          position: absolute;
          bottom: -3px;
          left: 50%;
          width: 0;
          height: 3px;
          background-color: var(--primary-color);
          transform: translateX(-50%);
          transition: width 0.35s cubic-bezier(0.4, 0, 0.2, 1) 0s;
          z-index: 5;
        }

        .header-link:first-child {
          border-left: 1px solid #34373e;
        }

        .header-link:hover,
        .header-link.active {
          background-color: #23262d;
        }

        /* Ensure active links get a left border similar to the first link */
        .header-link.active {
          border-left: 1px solid #34373e;
          z-index: 1;
        }

        .header-link:hover::after,
        .header-link.active::after {
          width: 100%;
        }

        /* removed custom left wedge - restored original behavior */

        .header-link a {
          text-decoration: none;
          color: #a7a8ac !important;
          font-size: 14px !important;
          font-weight: 600 !important;
          display: block;
          position: relative;
          transition: color 0.6s cubic-bezier(0.25, 0.46, 0.45, 0.94) 0s;
          width: 100%;
          margin: auto;
        }

        .header-link:hover a,
        .header-link.active a {
          color: #fff !important;
        }

        .header-link a span {
          color: #a7a8ac !important;
          font-weight: 600 !important;
          transition: color 0.6s cubic-bezier(0.25, 0.46, 0.45, 0.94) 0s;
        }

        .header-link:hover a span,
        .header-link.active a span {
          color: #fff !important;
        }

        .header-link-content {
          transform: skewX(-26deg);
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          height: 100%;
        }

        .nav-icon {
          width: 24px;
          height: 24px;
          filter: brightness(0) saturate(100%) invert(67%) sepia(3%)
            saturate(430%) hue-rotate(202deg) brightness(91%) contrast(93%);
          transition: filter 0.3s ease;
        }

        .nav-icon--race {
          width: 20px;
          height: 20px;
        }

        .header-link:hover .nav-icon {
          filter: brightness(0) invert(1);
        }

        .header-link.active .nav-icon {
          filter: brightness(0) invert(1);
        }

        .header-link-content span {
          font-size: 1vw;
          font-weight: 600 !important;
          color: #a7a8ac !important;
          transition: color 0.6s cubic-bezier(0.25, 0.46, 0.45, 0.94) 0s;
        }

        .nav-item-text {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 0px;
          position: relative;
        }

        .nav-item-text .jackpot-value {
          font-size: 13px !important;
          font-weight: 600 !important;
          color: #10b981 !important;
          line-height: 1;
          position: absolute;
          bottom: 6px;
          left: 50%;
          transform: translateX(-50%);
          white-space: nowrap;
          z-index: 10;
        }

        .header-link:hover .header-link-content .jackpot-value,
        .header-link.active .header-link-content .jackpot-value {
          color: #10b981 !important;
        }

        .header-link:hover .jackpot-value {
          opacity: 1;
        }

        .header-link:hover .header-link-content span,
        .header-link.active .header-link-content span {
          color: #fff !important;
        }

        .header-link:hover
          .header-link-content
          span.nav-item-text
          .jackpot-value,
        .header-link.active
          .header-link-content
          span.nav-item-text
          .jackpot-value {
          color: #10b981 !important;
        }

        .header-link-value {
          position: fixed;
          font-size: 0.6vw;
          bottom: 15px;
          line-height: normal;
          width: 100%;
          left: 0;
          font-weight: 400;
          opacity: 0.4;
        }

        .parent-container {
          display: flex;
          justify-content: center;
          align-items: center;
          right: 250%;
        }

        .content-block {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 24px;
          max-width: 1175px;
          width: 100%;
          margin: 0 auto;
        }

        @media (max-width: 1600px) {
          .content-block {
            position: relative;
            left: 0;
            transform: none;
          }
        }

        @media (max-width: 1000px) {
          .content-block {
            width: 100%;
          }
        }

        .wallet-container {
          position: relative;
          font-family: 'Montserrat', sans-serif;
        }

        .wallet-balance-display {
          display: flex;
          align-items: center;
          height: 45px;
          border-radius: 5px;
          border: 1px solid #34373e;
          background: #12151c;
          overflow: hidden;
        }

        .balance-section {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 0 16px;
          color: white;
          font-weight: 700;
          font-size: 14px;
          min-width: 120px;
          font-variant-numeric: tabular-nums;
        }

        .gems-section {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 0 12px;
          border-left: 1px solid #34373e;
          font-weight: 600;
          font-size: 13px;
          font-variant-numeric: tabular-nums;
        }

        .gems-icon {
          width: 18px;
          height: 18px;
        }

        .gems-amount {
          color: #fff;
          font-weight: 600;
        }

        .balance-amount {
          color: white;
          font-weight: 700;
        }

        .dollar-icon {
          width: 20px;
          height: 20px;
        }

        .wallet-button {
          display: flex;
          justify-content: center;
          align-items: center;
          gap: 6px;
          outline: none;
          border: none;
          height: 100%;
          padding: 0 16px;
          background: #05b427;
          font-family: 'Montserrat', sans-serif;
          color: white;
          font-weight: 600;
          font-size: 14px;
          cursor: pointer;
          transition: all 0.2s ease;
          border-left: 1px solid rgba(255, 255, 255, 0.1);
        }

        .wallet-button:hover {
          background: #21d945;
        }

        .wallet-icon {
          display: none;
        }

        .user-container {
          display: flex;
          gap: 8px;
          align-items: center;
          height: 100%;
        }

        .notification-bell-container {
          position: relative;
          display: flex;
          align-items: center;
          cursor: pointer;
        }

        .notification-bell {
          position: relative;
          display: flex;
          align-items: center;
          justify-content: center;
          width: 50px;
          height: 50px;
          background: #12151c;
          border: 1px solid #34373e;
          border-radius: 5px;
          color: rgba(255, 255, 255, 0.7);
          transition: all 0.2s ease;
        }

        .notification-badge {
          position: absolute;
          top: -4px;
          right: -4px;
          min-width: 18px;
          height: 18px;
          background: #ef4444;
          color: white;
          border-radius: 10px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-family: 'Montserrat', sans-serif;
          font-size: 10px;
          font-weight: 700;
          padding: 0 5px;
        }

        .Cashier__Dropdown__Links-wrapper {
          display: flex;
          align-items: center;
          height: 43px;
          position: relative;

          gap: 8px;

          font-family: 'Montserrat', sans-serif;
          font-weight: 700;
          font-size: 14px;

          color: #34373e;
          cursor: pointer;
        }

        .avatar-wrapper {
          background: #12151c;
          border: 1px solid #34373e;
          border-radius: 3px;
          width: 130px;
          height: 50px !important;

          display: flex;
          align-items: center;
          justify-content: center;

          height: 100%;
          aspect-ratio: 1;
        }

        .avatar-username {
          margin-left: 5px;
          font-size: 12px;
          color: white;
          font-weight: 600;
          max-width: 60px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .Cashier__Dropdown__Links-wrapper.active svg {
          transform: rotate(180deg);
        }

        .avatar {
          position: relative;
          height: 35px;
          width: 35px;
          overflow: hidden;

          display: flex;
          align-items: center;
          justify-content: center;

          border-radius: 3px;
        }

        .avatar img {
          position: relative;
          z-index: 1;
          border-radius: 3px;
        }

        .avatar:before {
          width: 31px;
          height: 31px;

          content: '';

          position: absolute;
          top: 2px;
          left: 2px;

          background: #12151c;
          z-index: 1;
          border-radius: 3px;
        }

        .home {
          border: unset;
          outline: unset;
          padding: unset;
          position: relative;

          height: 45px;
          width: 45px;
          margin-right: 40px;

          background-image: url('/assets/icons/house.svg');
          background-repeat: no-repeat;
          background-position: center;

          display: flex;
          align-items: center;
          justify-content: center;

          cursor: pointer;
        }

        .Signin__Button__User {
          border: unset;
          outline: unset;
          padding: unset;

          height: 43px;
          width: 115px;

          font-family: 'Montserrat';
          font-weight: 500;
          font-size: 14px;
          color: white;

          cursor: pointer;

          border-radius: 5px;
        }

        .navlinks {
          display: flex;
          gap: 15px;
          align-items: center;
          font-family: 'Montserrat';
          font-weight: 700;
          font-size: 12px;
          color: #9aa0c1;
        }

        .navlinks a {
          cursor: pointer;
        }

        .navlinks-noselect {
          display: flex;
          margin-right: 150px;
          gap: 10px;
          font-family: 'Montserrat';
          font-weight: 700;
          font-size: 12px;
          color: #9aa0c1;
        }

        .extralinks {
          display: flex;
          margin-left: auto;
          gap: 10px;
        }

        .link {
          font-family: 'Montserrat';
          font-style: normal;
          font-weight: 700;
          font-size: 13px;

          background: #9aa0c1;
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
          text-fill-color: transparent;
          opacity: 0.75;
          transition: opacity 0.3s;
          text-decoration: none;
        }

        .link-pointer {
          cursor: pointer;
        }

        .green-link {
          font-family: 'Montserrat';
          font-style: normal;
          font-weight: 700;
          font-size: 13px;

          background: #4dff49;
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
          text-fill-color: transparent;
          transition: opacity 0.3s;
          text-decoration: none;
        }

        .red-link {
          font-family: 'Montserrat';
          font-style: normal;
          font-weight: 700;
          font-size: 13px;

          background: #ff4b55;
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
          text-fill-color: transparent;
          transition: opacity 0.3s;
          text-decoration: none;
        }

        .affiliates {
          background: #59e878;
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
          text-fill-color: transparent;
          opacity: 1;
        }

        .link:hover {
          opacity: 1;
        }

        .green-link:hover {
          cursor: pointer;
          opacity: 0.75;
        }

        .red-link:hover {
          cursor: pointer;
          opacity: 0.75;
        }

        .logout {
          color: #e35555;
          cursor: pointer;
        }

        .logout:hover {
          opacity: 0.75;
        }

        .jackpotValue {
          color: #7bf578;
        }

        .leaderboard {
          background: linear-gradient(53.13deg, #ff9900 54.58%, #f9ac39 69.11%);
          opacity: 1;

          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
          text-fill-color: transparent;
        }

        .bar {
          width: 100%;
          height: 1px;
          background: linear-gradient(#262c52 0%, #444d78 100%);
        }

        @media (max-width: 1000px) {
          .content-block {
            position: relative;
            top: 0;
            left: 0;
            transform: none;
            flex-direction: row;
            justify-content: center;
            gap: 16px;
          }

          .header-links {
            display: none;
          }
        }

        @media (max-width: 768px) {
          .content-block {
            gap: 12px;
          }
        }

        @media only screen and (max-width: 1000px) {
          .links,
          .withdraw {
            display: none;
          }

          .logo-wrapper {
            display: none;
          }

          .wallet-balance-display {
            height: 35px;
          }

          .balance-section {
            font-size: 12px;
            padding: 0 12px;
            min-width: 100px;
          }

          .gems-section {
            font-size: 12px;
            padding: 0 10px;
            gap: 5px;
          }

          .gems-icon {
            width: 16px;
            height: 16px;
          }

          .wallet-button {
            font-size: 12px;
            padding: 0 12px;
          }

          .dollar-icon {
            width: 18px;
            height: 18px;
          }

          .avatar-wrapper {
            width: 110px;
          }

          .avatar-username {
            font-size: 11px;
            max-width: 50px;
          }
        }

        @media (max-width: 768px) {
          .wallet-button span {
            display: none;
          }

          .wallet-icon {
            display: block;
          }

          .wallet-button {
            padding: 0 10px;
            min-width: 38px;
          }

          .balance-section {
            padding: 0 6px;
            min-width: 70px;
            font-size: 10px;
            gap: 4px;
          }

          .gems-section {
            padding: 0 6px;
            font-size: 10px;
            gap: 4px;
          }

          .gems-icon {
            width: 14px;
            height: 14px;
          }

          .dollar-icon {
            width: 14px;
            height: 14px;
          }

          .avatar-wrapper {
            width: 95px;
          }

          .avatar-username {
            font-size: 10px;
            max-width: 45px;
          }

          .notification-bell {
            width: 38px;
            height: 38px;
          }

          .notification-bell svg {
            width: 16px;
            height: 16px;
          }
        }

        @media only screen and (max-width: 375px) {
          .logo-wrapper {
            display: none;
          }
        }
      `}</style>
    </>
  );
}

export default NavBar;
