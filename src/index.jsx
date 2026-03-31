import { render } from 'solid-js/web';

import './index.css';
import App from './App';
import { Router } from '@solidjs/router';

import { WebsocketProvider } from './contexts/socketprovider';
import { UserProvider } from './contexts/usercontextprovider';
import { ItemGiveawayProvider } from './contexts/itemgiveawaycontext';
import { NotificationProvider } from './contexts/notificationcontext';
import { GameProvider } from './contexts/gamecontext';
import { Meta, MetaProvider, Title } from '@solidjs/meta';

const root = document.getElementById('root');

if (import.meta.env.DEV && !(root instanceof HTMLElement)) {
  throw new Error('Root element not found!');
}

render(
  () => (
    <>
      <GameProvider>
        <UserProvider>
          <WebsocketProvider>
            <NotificationProvider>
              <ItemGiveawayProvider>
                <Router>
                  <MetaProvider>
                    <Title>RBXFlame - SAB Coinflip & Jackpot</Title>
                    <Meta
                      name="title"
                      content="RBXFlame - SAB Coinflip & Jackpot"
                    ></Meta>
                    <Meta
                      name="description"
                      content="RBXFlame: SAB Coinflip & Jackpot. Buy and sell with our marketplace!"
                    ></Meta>

                    <App />
                  </MetaProvider>
                </Router>
              </ItemGiveawayProvider>
            </NotificationProvider>
          </WebsocketProvider>
        </UserProvider>
      </GameProvider>
    </>
  ),
  root
);
