import {
  createContext,
  useContext,
  createSignal,
  createEffect,
  onCleanup,
} from 'solid-js';
import { useWebsocket } from './socketprovider';
import { useUser } from './usercontextprovider';
import { useGame } from './gamecontext';

const ItemGiveawayContext = createContext([
  () => [],
  () => 0,
  () => {},
  () => 0,
  () => {},
]);

export function ItemGiveawayProvider(props) {
  const [ws] = useWebsocket();
  const [user] = useUser();
  const [game] = useGame();

  const [giveaways, setGiveaways] = createSignal([]);
  const [currentIndex, setCurrentIndex] = createSignal(0);
  const [timeLeft, setTimeLeft] = createSignal(0);

  createEffect(() => {
    if (!ws()) return;

    ws().emit('itemGiveaway:subscribe');

    ws().off('itemGiveaway:active');
    ws().off('itemGiveaway:winner');
    ws().off('itemGiveaway:entry');
    ws().off('itemGiveaway:noEntries');
    ws().off('itemGiveaway:ended');

    ws().on('itemGiveaway:active', (data) => {
      const currentUserId = user()?.id;
      const hasJoined = data.userIds?.includes(currentUserId);

      setGiveaways((prev) => {
        const existing = prev.find((g) => g.id === data.id);
        const updatedGiveaway = {
          id: data.id,
          game: data.game || 'sab',
          endsAt: Date.now() + (data.endsIn || 0),
          items: data.items,
          joined: hasJoined ?? existing?.joined ?? false,
          entries: data.entries ?? 0,
          endedAt: data.endedAt ? Date.now() : null,
          winnerUsername: data.winnerUsername ?? null,
          winnerAvatar: data.winnerAvatar ?? null,
          hostUsername: data.hostUsername ?? existing?.hostUsername ?? null,
          userIds: data.userIds ?? [],
        };

        return existing
          ? prev.map((g) => (g.id === data.id ? updatedGiveaway : g))
          : [...prev, updatedGiveaway];
      });
    });

    ws().on('itemGiveaway:winner', (data) => {
      setGiveaways((prev) =>
        prev.map((g) =>
          g.id === data.id
            ? {
                ...g,
                endedAt: Date.now(),
                winnerUsername: data.username,
                winnerAvatar: data.winnerAvatar,
              }
            : g
        )
      );
    });

    ws().on('itemGiveaway:entry', (data) => {
      setGiveaways((prev) =>
        prev.map((g) =>
          g.id === data.giveawayId ? { ...g, entries: data.entries } : g
        )
      );
    });

    ws().on('itemGiveaway:noEntries', (data) => {
      setGiveaways((prev) => {
        const filtered = prev.filter((g) => g.id !== data.id);

        if (currentIndex() >= filtered.length) {
          setCurrentIndex(0);
        }

        return filtered;
      });
    });

    ws().on('itemGiveaway:ended', (data) => {
      setGiveaways((prev) => {
        const filtered = prev.filter((g) => g.id !== data.id);
        const index = currentIndex();
        if (index >= filtered.length && filtered.length > 0) {
          setCurrentIndex(0);
        }
        return filtered;
      });
    });
  });

  let timer = setInterval(() => {
    const all = giveaways();
    const index = currentIndex();
    const g = all[index];

    if (!g) return;

    if (g.endedAt) {
      const timeSinceEnd = Date.now() - g.endedAt;

      if (timeSinceEnd >= 2 * 60 * 1000) {
        const filtered = all.filter((x) => x.id !== g.id);
        setGiveaways(filtered);
        if (index >= filtered.length) setCurrentIndex(0);
        return;
      }

      setTimeLeft(0);
    } else {
      const remaining = Math.max(0, g.endsAt - Date.now());
      setTimeLeft(remaining);
    }
  }, 1000);

  onCleanup(() => clearInterval(timer));

  function markJoined(id) {
    setGiveaways((prev) =>
      prev.map((g) => (g.id === id ? { ...g, joined: true } : g))
    );
  }

  // Filter giveaways by selected game
  const filteredGiveaways = () => {
    const currentGame = game();
    return giveaways().filter((g) => g.game === currentGame);
  };

  return (
    <ItemGiveawayContext.Provider
      value={[
        filteredGiveaways,
        timeLeft,
        markJoined,
        currentIndex,
        setCurrentIndex,
      ]}
    >
      {props.children}
    </ItemGiveawayContext.Provider>
  );
}

export function useItemGiveaway() {
  return useContext(ItemGiveawayContext);
}
