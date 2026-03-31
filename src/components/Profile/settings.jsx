import {
  createEffect,
  createResource,
  createSignal,
  For,
  Show,
  onMount,
} from 'solid-js';
import { authedAPI, createNotification } from '../../util/api';
import { useUser } from '../../contexts/usercontextprovider';
import Switch from '../Toggle/switch';
import Loader from '../Loader/loader';
import { useSearchParams } from '@solidjs/router';

function Settings(props) {
  let slider;
  const [params, setParams] = useSearchParams();
  const [mentions, setMentions] = createSignal(
    localStorage.getItem('mentions') === 'true'
  );
  const [discord, { mutate }] = createResource(fetchDiscord);
  const [linked, setLinked] = createSignal(false);
  const [sound, setSound] = createSignal(localStorage.getItem('sound') || 100);
  const [user, { mutateUser }] = useUser();

  onMount(() => {
    // Check for Discord connection status/errors
    if (params.discord_status === 'success') {
      const username = params.discord_username || 'your Discord account';
      createNotification(
        'success',
        `Discord connected successfully! (${username})`
      );
      // Refetch discord status
      fetchDiscord();
    } else if (params.discord_status === 'already_linked') {
      createNotification('error', 'This Discord account is already linked!');
    } else if (params.discord_error === 'expired') {
      createNotification(
        'error',
        'Discord connection link expired. Please try again.'
      );
    } else if (params.discord_error === 'failed') {
      createNotification(
        'error',
        'Failed to connect Discord. Please try again.'
      );
    } else if (params.discord_error === 'account_exists') {
      createNotification(
        'error',
        'This Discord account is already linked to another user!'
      );
    }

    // Clean up URL params if any Discord status/error exists
    if (params.discord_status || params.discord_error) {
      setParams({
        discord_status: undefined,
        discord_username: undefined,
        discord_error: undefined,
      });
    }
  });

  createEffect(() => {});

  async function fetchDiscord() {
    try {
      let discord = await authedAPI(`/discord`, 'GET', null);
      if (discord.status === 'LINKED') setLinked(true);
      return mutate(discord);
    } catch (e) {
      console.log(e);
      return mutate(null);
    }
  }

  const handleDiscordAction = async () => {
    if (linked()) {
      let res = await authedAPI('/discord/unlink', 'POST', null, true);
      if (
        res.status === 'NOT_LINKED' ||
        res.status === 'UNLINKED' ||
        res.success
      ) {
        createNotification(
          'success',
          'Successfully unlinked your Discord account'
        );
        setLinked(false);
        await fetchDiscord();
      }
      return;
    }

    let res = await authedAPI('/discord/link', 'POST', null, true);
    if (res.url) {
      window.location.href = res.url;
      window.addEventListener(
        'message',
        function (event) {
          if (event.data.type === 'discord') {
            setLinked(true);
            fetchDiscord();
          }
        },
        false
      );
    }
  };

  return (
    <>
      <div class="settings-container fadein">
        <div class="section-header">
          <h2>Account Settings</h2>
          <p class="section-description">
            Manage your account connections and preferences
          </p>
        </div>

        <Show
          when={!discord.loading}
          fallback={
            <div class="discord-card loading-card">
              <Loader type="small" />
            </div>
          }
        >
          <div class="discord-card">
            <div class="discord-header">
              <div class="discord-icon-wrapper">
                <svg
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                >
                  <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515a.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0a12.64 12.64 0 0 0-.617-1.25a.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057a19.9 19.9 0 0 0 5.993 3.03a.078.078 0 0 0 .084-.028a14.09 14.09 0 0 0 1.226-1.994a.076.076 0 0 0-.041-.106a13.107 13.107 0 0 1-1.872-.892a.077.077 0 0 1-.008-.128a10.2 10.2 0 0 0 .372-.292a.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127a12.299 12.299 0 0 1-1.873.892a.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028a19.839 19.839 0 0 0 6.002-3.03a.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419c0-1.333.956-2.419 2.157-2.419c1.21 0 2.176 1.096 2.157 2.42c0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419c0-1.333.955-2.419 2.157-2.419c1.21 0 2.176 1.096 2.157 2.42c0 1.333-.946 2.418-2.157 2.418z" />
                </svg>
              </div>
              <div class="discord-header-text">
                <h3>Discord Integration</h3>
                <p>Connect your Discord account to access exclusive features</p>
              </div>
            </div>

            <Show when={linked() && discord()?.user}>
              <div class="discord-profile">
                <div class="discord-user-info">
                  <div class="discord-avatar">
                    <img
                      src={
                        discord()?.user?.avatar
                          ? `https://cdn.discordapp.com/avatars/${discord()?.user?.id}/${discord()?.user?.avatar}.png?size=128`
                          : '/assets/icons/discord-default-avatar.svg'
                      }
                      alt="Discord Avatar"
                    />
                    <div class="status-indicator connected"></div>
                  </div>
                  <div class="discord-details">
                    <p class="discord-username">
                      {discord()?.user?.username}
                      {discord()?.user?.discriminator &&
                        discord()?.user?.discriminator !== '0' && (
                          <span class="discord-discriminator">
                            #{discord()?.user?.discriminator}
                          </span>
                        )}
                    </p>
                    <div class="connected-badge">
                      <svg
                        width="12"
                        height="12"
                        viewBox="0 0 12 12"
                        fill="currentColor"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <path
                          d="M10.5 3L4.5 9L1.5 6"
                          stroke="currentColor"
                          stroke-width="1.5"
                          fill="none"
                          stroke-linecap="round"
                          stroke-linejoin="round"
                        />
                      </svg>

                      <span>Connected</span>
                    </div>
                  </div>
                </div>

                <button class="button-unlink" onClick={handleDiscordAction}>
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                  >
                    <path d="M18 6L6 18M6 6l12 12" />
                  </svg>
                  Disconnect
                </button>
              </div>
            </Show>

            <Show when={!linked()}>
              <div class="discord-not-linked">
                <div class="benefits-list">
                  <div class="benefit-item">
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2"
                    >
                      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                      <polyline points="22 4 12 14.01 9 11.01" />
                    </svg>
                    <span>Withdraw your SAB items</span>
                  </div>
                  <div class="benefit-item">
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2"
                    >
                      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                      <polyline points="22 4 12 14.01 9 11.01" />
                    </svg>
                    <span>Access exclusive Discord channels</span>
                  </div>
                  <div class="benefit-item">
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2"
                    >
                      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                      <polyline points="22 4 12 14.01 9 11.01" />
                    </svg>
                    <span>Receive notifications for giveaways</span>
                  </div>
                  <div class="benefit-item">
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2"
                    >
                      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                      <polyline points="22 4 12 14.01 9 11.01" />
                    </svg>
                    <span>Get special role on our server</span>
                  </div>
                </div>

                <button class="button-connect" onClick={handleDiscordAction}>
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                  >
                    <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515a.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0a12.64 12.64 0 0 0-.617-1.25a.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057a19.9 19.9 0 0 0 5.993 3.03a.078.078 0 0 0 .084-.028a14.09 14.09 0 0 0 1.226-1.994a.076.076 0 0 0-.041-.106a13.107 13.107 0 0 1-1.872-.892a.077.077 0 0 1-.008-.128a10.2 10.2 0 0 0 .372-.292a.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127a12.299 12.299 0 0 1-1.873.892a.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028a19.839 19.839 0 0 0 6.002-3.03a.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419c0-1.333.956-2.419 2.157-2.419c1.21 0 2.176 1.096 2.157 2.42c0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419c0-1.333.955-2.419 2.157-2.419c1.21 0 2.176 1.096 2.157 2.42c0 1.333-.946 2.418-2.157 2.418z" />
                  </svg>
                  Connect Discord
                </button>
              </div>
            </Show>
          </div>
        </Show>
      </div>

      <style jsx>{`
        .settings-container {
          width: 100%;
          max-width: 1175px;
          height: fit-content;
          box-sizing: border-box;
          padding: 30px 0;
          margin: 0 auto;
        }

        .section-header {
          margin-bottom: 30px;
        }

        .section-header h2 {
          color: #fff;
          font-size: 28px;
          font-weight: 700;
          margin: 0 0 8px 0;
          font-family: 'Montserrat', sans-serif;
        }

        .section-description {
          color: #737985;
          font-size: 15px;
          font-weight: 500;
          margin: 0;
        }

        .discord-card {
          background: linear-gradient(135deg, #1a1d29 0%, #1f2229 100%);
          border: 1px solid #2a2d38;
          border-radius: 12px;
          padding: 32px;
          transition: all 0.3s ease;
          position: relative;
          overflow: hidden;
        }

        .discord-card::before {
          content: '';
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 3px;
          background: linear-gradient(90deg, #5865f2 0%, #7289da 100%);
          opacity: 0;
          transition: opacity 0.3s ease;
        }

        .discord-card:hover::before {
          opacity: 1;
        }

        .discord-card:hover {
          border-color: #3a3f4f;
          transform: translateY(-2px);
          box-shadow: 0 8px 24px rgba(0, 0, 0, 0.3);
        }

        .loading-card {
          display: flex;
          align-items: center;
          justify-content: center;
          min-height: 200px;
        }

        .discord-header {
          display: flex;
          align-items: center;
          gap: 16px;
          margin-bottom: 24px;
        }

        .discord-icon-wrapper {
          width: 48px;
          height: 48px;
          border-radius: 12px;
          background: linear-gradient(135deg, #5865f2 0%, #7289da 100%);
          display: flex;
          align-items: center;
          justify-content: center;
          color: #fff;
          flex-shrink: 0;
        }

        .discord-header-text h3 {
          color: #fff;
          font-size: 20px;
          font-weight: 700;
          margin: 0 0 4px 0;
          font-family: 'Montserrat', sans-serif;
        }

        .discord-header-text p {
          color: #737985;
          font-size: 14px;
          font-weight: 500;
          margin: 0;
        }

        .discord-profile {
          background: rgba(26, 29, 41, 0.5);
          border: 1px solid #2a2d38;
          border-radius: 10px;
          padding: 20px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 20px;
        }

        .discord-user-info {
          display: flex;
          align-items: center;
          gap: 16px;
        }

        .discord-avatar {
          position: relative;
          width: 56px;
          height: 56px;
          flex-shrink: 0;
        }

        .discord-avatar img {
          width: 100%;
          height: 100%;
          border-radius: 50%;
          border: 3px solid #2a2d38;
          object-fit: cover;
        }

        .status-indicator {
          position: absolute;
          bottom: 2px;
          right: 2px;
          width: 16px;
          height: 16px;
          border-radius: 50%;
          border: 3px solid #1a1d29;
        }

        .status-indicator.connected {
          background: #05b427;
          box-shadow: 0 0 8px rgba(5, 180, 39, 0.6);
        }

        .discord-details {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .discord-username {
          color: #fff;
          font-size: 18px;
          font-weight: 700;
          margin: 0;
          display: flex;
          align-items: center;
          gap: 4px;
          font-family: 'Montserrat', sans-serif;
        }

        .discord-discriminator {
          color: #737985;
          font-weight: 500;
        }

        .connected-badge {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 4px 10px;
          background: rgba(5, 180, 39, 0.15);
          border: 1px solid rgba(5, 180, 39, 0.3);
          border-radius: 6px;
          color: #05b427;
          font-size: 12px;
          font-weight: 600;
          width: fit-content;
        }

        .connected-badge svg {
          stroke-width: 3;
        }

        .button-unlink {
          outline: none;
          border: 1px solid #ff4757;
          background: rgba(255, 71, 87, 0.1);
          color: #ff4757;
          padding: 10px 20px;
          border-radius: 8px;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s ease;
          display: flex;
          align-items: center;
          gap: 8px;
          font-family: 'Montserrat', sans-serif;
        }

        .button-unlink:hover {
          background: rgba(255, 71, 87, 0.2);
          border-color: #ff6b7a;
          transform: translateY(-1px);
        }

        .button-unlink:active {
          transform: translateY(0);
        }

        .discord-not-linked {
          display: flex;
          flex-direction: column;
          gap: 24px;
        }

        .benefits-list {
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .benefit-item {
          display: flex;
          align-items: center;
          gap: 12px;
          color: #b8bcc8;
          font-size: 15px;
          font-weight: 500;
        }

        .benefit-item svg {
          color: #05b427;
          flex-shrink: 0;
        }

        .button-connect {
          outline: none;
          border: none;
          background: linear-gradient(90deg, #5865f2 0%, #7289da 100%);
          color: #fff;
          padding: 14px 28px;
          border-radius: 10px;
          font-size: 16px;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.3s ease;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          font-family: 'Montserrat', sans-serif;
        }

        .button-connect:hover {
          transform: translateY(-2px);
          background: linear-gradient(90deg, #6b75f7 0%, #8199e0 100%);
        }

        .button-connect:active {
          transform: translateY(-1px);
        }

        @media only screen and (max-width: 1000px) {
          .settings-container {
            padding-bottom: 90px;
          }

          .discord-card {
            padding: 24px;
          }

          .section-header h2 {
            font-size: 24px;
          }

          .discord-profile {
            flex-direction: column;
            align-items: stretch;
          }

          .discord-user-info {
            flex-direction: column;
            align-items: center;
            text-align: center;
          }

          .button-unlink {
            width: 100%;
            justify-content: center;
          }
        }

        @media only screen and (max-width: 600px) {
          .discord-header {
            flex-direction: column;
            align-items: flex-start;
            text-align: left;
          }

          .section-header h2 {
            font-size: 22px;
          }

          .discord-card {
            padding: 20px;
          }
        }
      `}</style>
    </>
  );
}

export default Settings;
