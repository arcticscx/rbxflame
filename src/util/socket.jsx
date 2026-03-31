export let subscriptions = [];

// Accepts an optional game argument
export function subscribeToGame(ws, name, game) {
  if (game) {
    ws.emit(`${name}:subscribe`, { game });
    subscriptions.push(`${name}:${game}`);
  } else {
    ws.emit(`${name}:subscribe`);
    subscriptions.push(name);
  }
}

export function unsubscribeFromGames(ws) {
  subscriptions.forEach((sub) => {
    if (sub.includes(':')) {
      const [name, game] = sub.split(':');
      ws.emit(`${name}:unsubscribe`, { game });
    } else {
      ws.emit(`${sub}:unsubscribe`);
    }
  });
  subscriptions = [];
}
