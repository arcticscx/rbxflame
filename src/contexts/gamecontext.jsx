import {
  createContext,
  useContext,
  createSignal,
  createEffect,
  onMount,
} from 'solid-js';

const GameContext = createContext();

const GAME_THEMES = {
  sab: {
    name: 'Steal A Brainrot',
    logo: '/assets/logo/nav-logo.png',
    primaryColor: '#de5519',
    primaryColorRgb: '222, 85, 25',
    secondaryColor: '#ff6b35',
    accentColor: '#ff8c42',
    iconFilter:
      'brightness(0) saturate(100%) invert(45%) sepia(69%) saturate(1500%) hue-rotate(343deg) brightness(85%) contrast(95%)',
  },
  mm2: {
    name: 'Murder Mystery 2',
    logo: '/assets/logo/mm2flame-logo.png',
    primaryColor: '#dc2626',
    primaryColorRgb: '220, 38, 38',
    secondaryColor: '#dc2626',
    accentColor: '#dc2626',
    iconFilter:
      'brightness(0) saturate(100%) invert(27%) sepia(98%) saturate(2807%) hue-rotate(351deg) brightness(91%) contrast(85%)',
  },
  amp: {
    name: 'Adopt Me',
    logo: '/assets/logo/ampflame-logo.png',
    primaryColor: '#ec4899',
    primaryColorRgb: '236, 72, 153',
    secondaryColor: '#f472b6',
    accentColor: '#f9a8d4',
    iconFilter:
      'brightness(0) saturate(100%) invert(51%) sepia(98%) saturate(2371%) hue-rotate(309deg) brightness(97%) contrast(89%)',
  },
  tap: {
    name: 'Tap Simulator',
    logo: '/assets/logo/tapflame-logo.png',
    primaryColor: '#9C13F8',
    primaryColorRgb: '156, 19, 248',
    secondaryColor: '#b042fa',
    accentColor: '#c571fb',
    iconFilter:
      'brightness(0) saturate(100%) invert(28%) sepia(99%) saturate(5891%) hue-rotate(265deg) brightness(100%) contrast(97%)',
  },
  sd: {
    name: 'Sniper Duels',
    logo: '/assets/logo/nav-logo.png',
    primaryColor: '#de5519',
    primaryColorRgb: '222, 85, 25',
    secondaryColor: '#ff6b35',
    accentColor: '#ff8c42',
    iconFilter:
      'brightness(0) saturate(100%) invert(45%) sepia(69%) saturate(1500%) hue-rotate(343deg) brightness(85%) contrast(95%)',
  },
};

function getCookie(name) {
  const match = document.cookie.match(new RegExp('(^| )' + name + '=([^;]+)'));
  return match ? decodeURIComponent(match[2]) : null;
}

function setCookie(name, value, days = 365) {
  const expires = new Date(Date.now() + days * 864e5).toUTCString();
  const isProd = window.location.hostname.endsWith('rbxflame.com');
  const domain = isProd ? '; domain=.rbxflame.com' : '';
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/${domain}; expires=${expires}`;
}

function applyTheme(gameKey) {
  const theme = GAME_THEMES[gameKey] || GAME_THEMES.sab;
  const root = document.documentElement;

  root.style.setProperty('--primary-color', theme.primaryColor);
  root.style.setProperty('--primary-color-rgb', theme.primaryColorRgb);
  root.style.setProperty('--secondary-color', theme.secondaryColor);
  root.style.setProperty('--accent-color', theme.accentColor);
  root.style.setProperty('--icon-filter', theme.iconFilter);
}

export function GameProvider(props) {
  // Read cookie immediately (synchronously) before creating signal
  const initialGameCookie = getCookie('game');
  const initialGame =
    initialGameCookie && GAME_THEMES[initialGameCookie]
      ? initialGameCookie
      : 'sab';

  // Apply theme immediately before any rendering
  applyTheme(initialGame);

  const [game, setGame] = createSignal(initialGame);

  onMount(() => {
    const cookie = getCookie('game');
    if (cookie && GAME_THEMES[cookie]) {
      if (cookie !== game()) {
        setGame(cookie);
        applyTheme(cookie);
      }
    } else {
      setCookie('game', 'sab');
      applyTheme('sab');
    }
  });

  createEffect(() => {
    const currentGame = game();
    if (currentGame) {
      setCookie('game', currentGame);
      applyTheme(currentGame);
    }
  });

  const getTheme = () => GAME_THEMES[game()] || GAME_THEMES.sab;

  const value = [game, setGame, getTheme];

  return (
    <GameContext.Provider value={value}>{props.children}</GameContext.Provider>
  );
}

export function useGame() {
  const context = useContext(GameContext);
  if (!context) {
    throw new Error('useGame must be used within a GameProvider');
  }
  return context;
}

export { GAME_THEMES };
