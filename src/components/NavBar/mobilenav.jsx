import { useLocation, useNavigate } from '@solidjs/router';

function BottomNavBar(props) {
  const location = useLocation();
  const navigate = useNavigate();

  return (
    <>
      <div class="bottom-navbar">
        <button
          class={[
            'button',
            location.pathname === '/coinflip' || location.pathname === '/'
              ? 'active'
              : '',
          ].join(' ')}
          onClick={() => {
            props.setChat(false);
            navigate('/coinflip');
          }}
        >
          <img src="/assets/icons/coinflip-home.svg" width="20" alt="" />
          <p>Coinflip</p>
        </button>

        <button
          class={[
            'button',
            location.pathname === '/jackpot' ? 'active' : '',
          ].join(' ')}
          onClick={() => {
            props.setChat(false);
            navigate('/jackpot');
          }}
        >
          <img src="/assets/icons/jackpot-home.svg" width="20" alt="" />
          <p>Jackpot</p>
        </button>

        <button
          class={[
            'button',
            location.pathname === '/leaderboard' ? 'active' : '',
          ].join(' ')}
          onClick={() => {
            props.setChat(false);
            navigate('/leaderboard');
          }}
        >
          <img src="/assets/icons/leaderboard-home.svg" width="20" alt="" />
          <p>Leaderboard</p>
        </button>

        <button
          class={[
            'button',
            location.pathname === '/races' ? 'active' : '',
          ].join(' ')}
          onClick={() => {
            props.setChat(false);
            navigate('/races');
          }}
        >
          <img
            class="race-icon"
            src="/assets/icons/race-home.svg"
            width="20"
            alt=""
          />
          <p>Races</p>
        </button>

        <button
          class={[
            'button',
            location.pathname === '/marketplace' ? 'active' : '',
          ].join(' ')}
          onClick={() => {
            props.setChat(false);
            navigate('/marketplace');
          }}
        >
          <img src="/assets/icons/marketplace-home.svg" width="20" alt="" />
          <p>Marketplace</p>
        </button>

        {/*<button
          class={[
            'button',
            location.pathname === '/trades' ? 'active' : '',
          ].join(' ')}
          onClick={() => {
            props.setChat(false);
            navigate('/trades');
          }}
        >
          <img src="/assets/icons/trade-home.svg" width="20" alt="" />
          <p>Trades</p>
        </button>*/}

        {props.user && (
          <button
            class={[
              'button',
              location.pathname === '/deposit' ? 'active' : '',
            ].join(' ')}
            onClick={() => {
              props.setChat(false);
              navigate('/deposit');
            }}
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path d="M21 18v1c0 1.1-.9 2-2 2H5c-1.11 0-2-.9-2-2V5c0-1.1.89-2 2-2h14c1.1 0 2 .9 2 2v1h-9c-1.11 0-2 .9-2 2v8c0 1.1.89 2 2 2h9zm-9-2h10V8H12v8zm4-2.5c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5z" />
            </svg>
            <p>Wallet</p>
          </button>
        )}

        <button
          class={['button', props.chat() ? 'active' : ''].join(' ')}
          onClick={() => {
            props.setChat(!props.chat());
          }}
        >
          <img src="/assets/icons/chat-home.svg" width="17" alt="" />
          <p>Chat</p>
        </button>
      </div>

      <style jsx>{`
        .bottom-navbar {
          display: none;
        }

        @media only screen and (max-width: 1250px) {
          .bottom-navbar {
            position: fixed;
            bottom: 0;
            left: 0;
            width: 100%;
            height: 65px;
            background: #191c25;
            border-top: 1px solid #2a2d38;
            display: flex;
            align-items: center;
            justify-content: space-around;
            z-index: 9999;
            padding: 0 8px;
          }

          .button {
            flex: 1;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            gap: 2px;
            background: none;
            border: none;
            cursor: pointer;
            padding: 6px 4px;
            transition: all 0.2s;
            text-decoration: none;
            min-width: 0;
          }

          .button svg {
            flex-shrink: 0;
            width: 18px;
            height: 18px;
          }

          .button img {
            flex-shrink: 0;
            width: 16px;
            height: 16px;
            filter: brightness(0) saturate(100%) invert(47%) sepia(8%)
              saturate(448%) hue-rotate(202deg) brightness(92%) contrast(86%);
            transition: none;
          }

          .button img.race-icon {
            width: 14px;
            height: 14px;
          }

          .button svg path {
            fill: #737985;
            transition: fill 0.2s ease;
          }

          .button p {
            font-size: 9px;
            font-weight: 500;
            margin: 0;
            font-family: 'Montserrat', sans-serif;
            color: #737985;
            transition: color 0.2s ease;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            max-width: 110%;
          }

          .button.active img {
            filter: var(--icon-filter) !important;
          }

          .button.active svg path {
            fill: var(--primary-color) !important;
          }

          .button.active p {
            color: var(--primary-color) !important;
          }

          .button:hover:not(.active) img {
            filter: brightness(0) saturate(100%) invert(78%) sepia(8%)
              saturate(355%) hue-rotate(202deg) brightness(93%) contrast(90%);
          }

          .button:hover:not(.active) svg path {
            fill: #b8bcc8;
          }

          .button:hover:not(.active) p {
            color: #b8bcc8;
          }
        }
      `}</style>
    </>
  );
}

export default BottomNavBar;
