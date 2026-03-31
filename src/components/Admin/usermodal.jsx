import Avatar from '../Level/avatar';
import Level from '../Level/level';
import Switch from '../Toggle/switch';
import {
  authedAPI,
  createNotification,
  getJWT,
  fetchUser,
} from '../../util/api';
import { createEffect, createSignal, Show } from 'solid-js';
import { useNavigate } from '@solidjs/router';
import Loader from '../Loader/loader';
import { getUserLevel, levelToXP } from '../../resources/levels';
import { useWebsocket } from '../../contexts/socketprovider';
import { useUser } from '../../contexts/usercontextprovider';
import InventoryUser from './inventoryuser';
import SpawnItems from './spawnitems';
import WithdrawModal from './withdrawmodal';
import TipModal from './tipmodal';
import ChatModal from './chathistory';

function AdminUserModal(props) {
  const navigate = useNavigate();
  const [inventoryOpen, setInventoryOpen] = createSignal(false);
  const [spawnItemsOpen, setSpawnItemsOpen] = createSignal(false);
  const [withdrawModalOpen, setWithdrawModalOpen] = createSignal(false);
  const [tipModalOpen, setTipModalOpen] = createSignal(false);
  const [chatModalOpen, setChatModalOpen] = createSignal(false);

  createEffect(() => {
    if (!props?.user?.userId) return;

    setBanned(props?.user?.banned);
    setTipBan(props?.user?.tipBan);
    setLeaderboardBan(props?.user?.leaderboardBan);
    setGiveawayBan(props?.user?.giveawayBan);
    setLockAccount(props?.user?.accountLock);
    setSponsorLock(props?.user?.sponsorLock);
    setRank(props?.user?.role);
    setSeconds(props?.user?.muteSeconds);
    setBalance(props?.user?.balance || 0);
    setMaxRain(props?.user?.rainTipAllowance);
    setMaxTip(props?.user?.tipAllowance);
    setMaxPerTip(props?.user?.maxPerTip);
    setMaxTipPerUser(props?.user?.maxTipPerUser);
    setCryptoAllowance(props?.user?.cryptoAllowance);
    setLevel(getUserLevel(props?.user?.xp));
    setDiscord(props?.user?.discordId);
  }, [props?.user]);

  const [banned, setBanned] = createSignal(false);
  const [tipBan, setTipBan] = createSignal(false);
  const [leaderboardBan, setLeaderboardBan] = createSignal(false);
  const [giveawayBan, setGiveawayBan] = createSignal(false);
  const [lockAccount, setLockAccount] = createSignal(false);
  const [sponsorLock, setSponsorLock] = createSignal(false);
  const [seconds, setSeconds] = createSignal(0);
  const [balance, setBalance] = createSignal(0);
  const [maxRain, setMaxRain] = createSignal(0);
  const [maxTip, setMaxTip] = createSignal(0);
  const [maxPerTip, setMaxPerTip] = createSignal(0);
  const [maxTipPerUser, setMaxTipPerUser] = createSignal(0);
  const [cryptoAllowance, setCryptoAllowance] = createSignal(0);
  const [level, setLevel] = createSignal(0);
  const [rank, setRank] = createSignal('USER');
  const [discord, setDiscord] = createSignal(null);

  const [user, { mutateUser }] = useUser();
  const [ws] = useWebsocket();

  async function handleLoginData(data) {
    if (data.token) {
      const d = new Date(Date.now() + data.expiresIn * 1000);
      document.cookie = `jwt=${data.token}; expires=${d.toUTCString()};`;

      if (ws() && ws()?.connected) {
        ws().emit('auth', getJWT());
      }

      let user = await fetchUser();
      mutateUser(user);
    }

    return true;
  }

  return (
    <>
      <Show when={inventoryOpen()}>
        <InventoryUser
          userId={props?.user?.userId}
          close={() => setInventoryOpen(false)}
        />
      </Show>

      <Show when={spawnItemsOpen()}>
        <SpawnItems
          userId={props?.user?.userId}
          close={() => setSpawnItemsOpen(false)}
        />
      </Show>

      <Show when={withdrawModalOpen()}>
        <WithdrawModal
          userId={props?.user?.userId}
          close={() => setWithdrawModalOpen(false)}
        />
      </Show>

      <Show when={tipModalOpen()}>
        <TipModal
          userId={props?.user?.userId}
          username={props?.user?.username}
          close={() => setTipModalOpen(false)}
        />
      </Show>

      <Show when={chatModalOpen()}>
        <ChatModal
          userId={props?.user?.userId}
          username={props?.user?.username}
          close={() => setChatModalOpen(false)}
        />
      </Show>

      <div className="modal" onClick={() => props?.close()}>
        <div class="user-container" onClick={(e) => e.stopPropagation()}>
          <Show when={!props?.loading && props?.user} fallback={<Loader />}>
            <>
              <div className="user-header">
                <p className="close bevel-light" onClick={() => navigate('/')}>
                  X
                </p>
                <h1>
                  <img
                    src="/assets/icons/user.svg"
                    style={{ margin: '0 10px 0 0' }}
                    height={16}
                  />
                  ADMIN SETTINGS
                </h1>

                <div className="user-info">
                  <p className="id">
                    <span className="blue bold">ACCOUNT ID</span>{' '}
                    {props?.user?.userId}
                  </p>

                  <p>{props?.user?.username || 'Unknown'}</p>
                  <Level xp={props?.user?.xp || 0} />
                </div>
              </div>

              <div className="user-content">
                <div className="stats">
                  <div className="stat">
                    <p className="white align">
                      <img
                        src="/assets/icons/coin.svg"
                        height="21"
                        width="21"
                        alt=""
                      />
                      {(props?.user?.wagered || 0)?.toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </p>
                    <p>TOTAL WAGERED</p>
                  </div>

                  <div className="stat">
                    <p className="white align">
                      <img
                        src="/assets/icons/coin.svg"
                        height="21"
                        width="21"
                        alt=""
                      />
                      {(props?.user?.withdraws || 0)?.toLocaleString(
                        undefined,
                        {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        }
                      )}
                    </p>
                    <p>WITHDRAWN</p>
                  </div>

                  <div className="stat">
                    <p className="white align">
                      <img
                        src="/assets/icons/coin.svg"
                        height="21"
                        width="21"
                        alt=""
                      />
                      {(props?.user?.deposits || 0)?.toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </p>
                    <p>DEPOSITED</p>
                  </div>

                  <div className="stat green">
                    <p className="white align">
                      <img
                        src="/assets/icons/greencoin.svg"
                        height="21"
                        width="21"
                        alt=""
                      />
                      {(
                        props?.user?.withdraws - props?.user?.deposits || 0
                      )?.toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </p>
                    <p className="green">TOTAL PROFIT</p>
                  </div>
                </div>

                <div className="bar" style={{ margin: '25px 0 35px 0' }} />

                <div className="settings">
                  <div className="table-data">
                    <div className="table-column">
                      <p>BANNED</p>
                    </div>

                    <div className="table-column">
                      <Switch
                        dark={true}
                        active={banned()}
                        toggle={async () => {
                          let res = await authedAPI(
                            `/admin/users/${props?.user?.userId}`,
                            'POST',
                            JSON.stringify({
                              banned: !banned(),
                            }),
                            true
                          );

                          if (res.success) {
                            setBanned(!banned());
                            createNotification(
                              'success',
                              `Successfully ${banned() ? '' : 'un'}banned ` +
                                props?.user?.username
                            );
                          }
                        }}
                      />
                    </div>
                  </div>

                  <div className="table-data">
                    <div className="table-column">
                      <p>TIP BAN</p>
                    </div>

                    <div className="table-column">
                      <Switch
                        dark={true}
                        active={tipBan()}
                        toggle={async () => {
                          let res = await authedAPI(
                            `/admin/users/${props?.user?.userId}`,
                            'POST',
                            JSON.stringify({
                              tipBan: !tipBan(),
                            }),
                            true
                          );

                          if (res.success) {
                            setTipBan(!tipBan());
                            createNotification(
                              'success',
                              `Successfully tip ${
                                tipBan() ? '' : 'un'
                              }banned ` + props?.user?.username
                            );
                          }
                        }}
                      />
                    </div>
                  </div>

                  <div className="table-data">
                    <div className="table-column">
                      <p>LEADERBOARD BAN</p>
                    </div>

                    <div className="table-column">
                      <Switch
                        dark={true}
                        active={leaderboardBan()}
                        toggle={async () => {
                          let res = await authedAPI(
                            `/admin/users/${props?.user?.userId}`,
                            'POST',
                            JSON.stringify({
                              leaderboardBan: !leaderboardBan(),
                            }),
                            true
                          );

                          if (res.success) {
                            setLeaderboardBan(!leaderboardBan());
                            createNotification(
                              'success',
                              `Successfully leaderboard ${
                                leaderboardBan() ? '' : 'un'
                              }banned ` + props?.user?.username
                            );
                          }
                        }}
                      />
                    </div>
                  </div>

                  <div className="table-data">
                    <div className="table-column">
                      <p>GIVEAWAY BAN</p>
                    </div>

                    <div className="table-column">
                      <Switch
                        dark={true}
                        active={giveawayBan()}
                        toggle={async () => {
                          let res = await authedAPI(
                            `/admin/users/${props?.user?.userId}`,
                            'POST',
                            JSON.stringify({
                              giveawayBan: !giveawayBan(),
                            }),
                            true
                          );

                          if (res.success) {
                            setGiveawayBan(!giveawayBan());
                            createNotification(
                              'success',
                              `Successfully giveaway ${
                                giveawayBan() ? '' : 'un'
                              }banned ` + props?.user?.username
                            );
                          }
                        }}
                      />
                    </div>
                  </div>

                  <div className="table-data">
                    <div className="table-column">
                      <p>LOCK ACCOUNT</p>
                    </div>

                    <div className="table-column">
                      <Switch
                        dark={true}
                        active={lockAccount()}
                        toggle={async () => {
                          let res = await authedAPI(
                            `/admin/users/${props?.user?.userId}`,
                            'POST',
                            JSON.stringify({
                              accountLock: !lockAccount(),
                            }),
                            true
                          );

                          if (res.success) {
                            setLockAccount(!lockAccount());
                            createNotification(
                              'success',
                              `Successfully ${
                                lockAccount() ? '' : 'un'
                              }locked ` + props?.user?.username
                            );
                          }
                        }}
                      />
                    </div>
                  </div>

                  <div className="table-data">
                    <div className="table-column">
                      <p>SPONSOR LOCK</p>
                    </div>

                    <div className="table-column">
                      <Switch
                        dark={true}
                        active={sponsorLock()}
                        toggle={async () => {
                          let res = await authedAPI(
                            `/admin/users/${props?.user?.userId}`,
                            'POST',
                            JSON.stringify({
                              sponsorLock: !sponsorLock(),
                            }),
                            true
                          );

                          if (res.success) {
                            setSponsorLock(!sponsorLock());
                            createNotification(
                              'success',
                              `Successfully sponsor ${
                                sponsorLock() ? '' : 'un'
                              }locked ` + props?.user?.username
                            );
                          }
                        }}
                      />
                    </div>
                  </div>

                  <div className="table-data">
                    <div className="table-column">
                      <p>VIEW INVENTORY</p>
                    </div>
                    <div className="table-column">
                      <button
                        className="view"
                        onClick={() => setInventoryOpen(true)}
                      >
                        VIEW
                      </button>
                    </div>
                  </div>

                  <div className="table-data">
                    <div className="table-column">
                      <p>SPAWN ITEMS</p>
                    </div>
                    <div className="table-column">
                      <button
                        className="view"
                        onClick={() => setSpawnItemsOpen(true)}
                      >
                        SPAWN
                      </button>
                    </div>
                  </div>

                  <div className="table-data">
                    <div className="table-column">
                      <p>OPEN WITHDRAWALS</p>
                    </div>
                    <div className="table-column">
                      <button
                        className="view"
                        onClick={() => setWithdrawModalOpen(true)}
                      >
                        OPEN
                      </button>
                    </div>
                  </div>

                  <div className="table-data">
                    <div className="table-column">
                      <p>OPEN TIPS</p>
                    </div>
                    <div className="table-column">
                      <button
                        className="view"
                        onClick={() => setTipModalOpen(true)}
                      >
                        OPEN
                      </button>
                    </div>
                  </div>

                  <div className="table-data">
                    <div className="table-column">
                      <p>OPEN CHAT</p>
                    </div>
                    <div className="table-column">
                      <button
                        className="view"
                        onClick={() => setChatModalOpen(true)}
                      >
                        OPEN
                      </button>
                    </div>
                  </div>

                  <div className="table-data">
                    <div className="table-column">
                      <p>MUTE USER</p>
                    </div>

                    <div className="table-column">
                      <div class="input-wrapper">
                        <div class="input-label">SECONDS</div>
                        <input
                          class="input blue"
                          type="number"
                          placeholder="0"
                          value={seconds()}
                          onInput={(e) => setSeconds(e.target.valueAsNumber)}
                        />
                      </div>

                      <button
                        class="bevel-light update"
                        onClick={async () => {
                          let res = await authedAPI(
                            `/admin/users/${props?.user?.userId}`,
                            'POST',
                            JSON.stringify({
                              muteSeconds: isNaN(seconds()) ? null : seconds(),
                            }),
                            true
                          );

                          if (res.success) {
                            createNotification(
                              'success',
                              `Successfully muted ${
                                props?.user?.username
                              }'s for ${seconds()} seconds.`
                            );
                          }
                        }}
                      >
                        UPDATE
                      </button>
                    </div>
                  </div>

                  <div className="table-data">
                    <div className="table-column">
                      <p>POSSESS USER</p>
                    </div>

                    <div className="table-column">
                      <button
                        class="bevel-light update"
                        onClick={async () => {
                          let res = await authedAPI(
                            `/admin/users/${props?.user?.userId}/possess`,
                            'GET',
                            null
                          );

                          if (res.success) {
                            createNotification(
                              'success',
                              `Successfully possessed ${props?.user?.username}'s account!`
                            );
                            // Reload page to show possession banner
                            setTimeout(() => {
                              window.location.href = '/';
                            }, 500);
                          }
                        }}
                      >
                        POSSESS
                      </button>
                    </div>
                  </div>

                  <div className="table-data">
                    <div className="table-column">
                      <p>SET BALANCE</p>
                    </div>

                    <div className="table-column">
                      <div className="input-wrapper">
                        <img
                          src="/assets/icons/coin.svg"
                          height="16"
                          width="16"
                          alt=""
                        />
                        <input
                          class="input"
                          type="number"
                          placeholder="0"
                          value={balance()}
                          onInput={(e) => setBalance(e.target.valueAsNumber)}
                        />
                      </div>

                      <button
                        className="bevel-light update"
                        onClick={async () => {
                          let res = await authedAPI(
                            `/admin/users/${props?.user?.userId}`,
                            'POST',
                            JSON.stringify({
                              balance: balance(),
                            }),
                            true
                          );

                          if (res.success) {
                            createNotification(
                              'success',
                              `Successfully set ${
                                props?.user?.username
                              }'s balance to ${balance()}`
                            );
                          }
                        }}
                      >
                        UPDATE
                      </button>
                    </div>
                  </div>

                  <div className="table-data">
                    <div className="table-column">
                      <p>SELECT RANK</p>
                    </div>

                    <div className="table-column">
                      <div className="input-wrapper">
                        <div className="input-label">RANK</div>
                        <select
                          class="input"
                          value={rank()}
                          onInput={(e) => setRank(e.target.value)}
                        >
                          <option value="OWNER">OWNER</option>
                          <option value="ADMIN">ADMIN</option>
                          <option value="MOD">MOD</option>
                          <option value="VIP">VIP</option>
                          <option value="DIAMOND WHALE">DIAMOND WHALE</option>
                          <option value="WHALE">WHALE</option>
                          <option value="HIGHROLLER">HIGHROLLER</option>
                          <option value="USER">USER</option>
                        </select>
                      </div>

                      <button
                        className="bevel-light update"
                        onClick={async () => {
                          let res = await authedAPI(
                            `/admin/users/${props?.user?.userId}`,
                            'POST',
                            JSON.stringify({
                              role: rank(),
                            }),
                            true
                          );

                          if (res.success) {
                            createNotification(
                              'success',
                              `Successfully set ${
                                props?.user?.username
                              }'s role to ${rank()}`
                            );
                          }
                        }}
                      >
                        UPDATE
                      </button>
                    </div>
                  </div>

                  <div className="table-data">
                    <div className="table-column">
                      <p>SET CRYPTO ALLOWANCE</p>
                    </div>

                    <div className="table-column">
                      <div className="input-wrapper">
                        <img
                          src="/assets/icons/coin.svg"
                          height="16"
                          width="16"
                          alt=""
                        />
                        <input
                          className="input"
                          type="number"
                          placeholder="0"
                          value={cryptoAllowance()}
                          onInput={(e) =>
                            setCryptoAllowance(e.target.valueAsNumber)
                          }
                        />
                      </div>

                      <button
                        className="bevel-light update"
                        onClick={async () => {
                          let res = await authedAPI(
                            `/admin/users/${props?.user?.userId}`,
                            'POST',
                            JSON.stringify({
                              cryptoAllowance: isNaN(cryptoAllowance())
                                ? null
                                : cryptoAllowance(),
                            }),
                            true
                          );

                          if (res.success) {
                            createNotification(
                              'success',
                              `Successfully set ${
                                props?.user?.username
                              }'s crypto allowance allowance to ${maxRain()}`
                            );
                          }
                        }}
                      >
                        UPDATE
                      </button>
                    </div>
                  </div>

                  <div className="table-data">
                    <div className="table-column">
                      <p>SET USER LEVEL</p>
                    </div>

                    <div className="table-column">
                      <div className="input-wrapper">
                        <div className="input-label">LEVEL</div>
                        <input
                          className="input blue"
                          type="number"
                          placeholder="0"
                          value={level()}
                          onInput={(e) => setLevel(e.target.valueAsNumber)}
                        />
                      </div>

                      <button
                        className="set"
                        onClick={async () => {
                          let res = await authedAPI(
                            `/admin/users/${props?.user?.userId}`,
                            'POST',
                            JSON.stringify({
                              xp: Number(levelToXP(level()) || 0),
                            }),
                            true
                          );

                          if (res.success) {
                            createNotification(
                              'success',
                              `Successfully set ${
                                props?.user?.username
                              }'s level to ${level()}`
                            );
                          }
                        }}
                      >
                        SET
                      </button>
                    </div>
                  </div>

                  {discord() && (
                    <div className="table-data">
                      <div className="table-column">
                        <p>UNLINK DISCORD</p>
                      </div>

                      <div className="table-column">
                        <button
                          className="unlink"
                          onClick={async () => {
                            let res = await authedAPI(
                              `/admin/users/${props?.user?.userId}`,
                              'POST',
                              JSON.stringify({
                                unlinkDiscord: true,
                              }),
                              true
                            );

                            if (res.success) {
                              setDiscord(null);
                              createNotification(
                                'success',
                                `Successfully unlinked ${props?.user?.username}'s discord.`
                              );
                            }
                          }}
                        >
                          UNLINK
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </>
          </Show>
        </div>
      </div>

      <style jsx>{`
        .modal {
          position: fixed;
          top: 0;
          left: 0;

          width: 100vw;
          height: 100vh;

          background: rgba(0, 0, 0, 0.75);
          backdrop-filter: blur(10px);

          display: flex;
          align-items: center;
          justify-content: center;

          z-index: 500;
          animation: fadeIn 0.2s ease;
        }

        @keyframes fadeIn {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }

        .user-container {
          max-width: 900px;
          color: white;

          width: 100%;
          max-height: 85%;

          background: #191c25;
          border: 1px solid #2a2d38;
          box-shadow: 0px 8px 32px rgba(0, 0, 0, 0.5);
          border-radius: 12px;

          display: flex;
          flex-direction: column;
          align-items: center;
          font-weight: 600;

          position: relative;
          overflow: scroll;
          scrollbar-color: transparent transparent;
          animation: bounceIn 0.3s ease;
        }

        @keyframes bounceIn {
          0% {
            transform: scale(0.9);
            opacity: 0;
          }
          50% {
            transform: scale(1.02);
          }
          100% {
            transform: scale(1);
            opacity: 1;
          }
        }

        .user-container::-webkit-scrollbar {
          display: none;
        }

        .user-header {
          width: 100%;
          max-width: 1500px;
          min-height: 70px;
          background: #1f2229;
          border-bottom: 1px solid #2a2d38;

          display: flex;
          align-items: center;
          padding: 0 24px;
          gap: 16px;
        }

        h1 {
          color: #fff;
          font-family: 'Montserrat', sans-serif;
          font-size: 17px;
          font-weight: 600;
          display: flex;
          align-items: center;
        }

        .close {
          width: 32px;
          height: 32px;

          background: transparent;
          border: 1px solid #2a2d38;
          border-radius: 6px;

          display: flex;
          align-items: center;
          justify-content: center;

          font-weight: 600;
          font-size: 18px;
          color: #7e8495;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .close:hover {
          background: #1f2229;
          border-color: #ff8c32;
          color: #ff8c32;
        }

        .userId {
          color: #9f9ac8;
          font-family: 'Montserrat', sans-serif;
          font-size: 14px;
          font-weight: 500;
        }

        .user-info {
          display: flex;
          gap: 10px;
          align-items: center;

          margin-left: auto;
        }

        .user-content {
          padding: 32px 24px;
          width: 100%;
        }

        .stats {
          display: flex;
          flex-wrap: wrap;
          gap: 16px;

          width: 100%;
        }

        .stat {
          display: flex;
          align-items: center;
          justify-content: center;
          flex-direction: column;
          gap: 10px;

          flex: 1 1 0;
          min-width: 200px;
          height: 100px;

          border-radius: 8px;
          background: #1f2229;
          border: 1px solid #2a2d38;

          color: #fff;
          font-family: 'Montserrat', sans-serif;
          font-size: 22px;
          font-weight: 600;

          padding: 16px 24px;
          transition: all 0.2s ease;
        }

        .stat:hover {
          border-color: #34373e;
          background: #23262e;
        }

        .stat.green {
          background: rgba(5, 180, 39, 0.1);
          border-color: rgba(5, 180, 39, 0.2);
        }

        .stat.green:hover {
          border-color: rgba(5, 180, 39, 0.3);
        }

        .stat p:last-child {
          color: #7e8495;
          font-size: 13px;
          font-weight: 500;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }

        .align {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .green {
          color: #05b427 !important;
        }

        .bar {
          width: 100%;
          height: 1px;
          min-height: 1px;
          background: #2a2d38;
          margin: 20px 0;
        }

        .settings {
          display: flex;
          flex-direction: column;
          border-radius: 8px;
          overflow: hidden;
          gap: 8px;
        }

        .table-header,
        .table-data {
          display: flex;
          justify-content: space-between;
        }

        .table-data {
          height: 60px;
          background: #1f2229;
          border: 1px solid #2a2d38;
          padding: 0 24px;

          display: flex;
          align-items: center;

          color: #c0c3cc;
          font-size: 14px;
          font-weight: 600;
          border-radius: 8px;
          transition: all 0.2s ease;
        }

        .table-data:hover {
          background: #23262e;
          border-color: #34373e;
        }

        .table-column {
          display: flex;
          align-items: center;
          gap: 10px;
          flex: 1 1 0;
          text-transform: uppercase;
        }

        .table-column:nth-of-type(2n) {
          justify-content: flex-end;
        }

        .input-wrapper {
          display: flex;
          align-items: center;
          height: 42px;
          gap: 10px;
          padding: 10px 12px;

          border-radius: 6px;
          background: #191c25;
          border: 1px solid #2a2d38;

          width: 100%;
          max-width: 250px;
          transition: all 0.2s ease;
        }

        .input-wrapper:focus-within {
          border-color: #ff8c32;
        }

        .input-label {
          padding: 4px 8px;
          font-family: 'Montserrat', sans-serif;
          color: #7e8495;
          font-weight: 600;
          font-size: 12px;

          border-radius: 4px;
          background: #1f2229;
        }

        .input {
          width: 100%;
          height: 100%;
          background: unset;
          border: unset;
          outline: unset;

          font-family: 'Montserrat', sans-serif;
          font-weight: 600;
          color: white;
        }

        option {
          background: #191c25;
        }

        .update,
        .set,
        .view,
        .unlink {
          border: unset;
          outline: unset;
          min-width: 90px;
          height: 38px;
          font-family: 'Montserrat', sans-serif;
          font-weight: 600;
          cursor: pointer;
          border-radius: 6px;
          transition: all 0.2s ease;
          font-size: 13px;
        }

        .set {
          background: #05b427;
          color: white;
        }

        .set:hover {
          background: #06c82b;
        }

        .view {
          background: #ff8c32;
          color: white;
        }

        .view:hover {
          background: #ff9d4d;
        }

        .unlink {
          background: #e74c3c;
          color: white;
        }

        .unlink:hover {
          background: #ec6555;
        }
      `}</style>
    </>
  );
}

export default AdminUserModal;
