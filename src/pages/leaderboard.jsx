import { createResource, createSignal, For, onCleanup, Show } from 'solid-js';
import Avatar from '../components/Level/avatar';
import { api } from '../util/api';
import Loader from '../components/Loader/loader';
import { Meta, Title } from '@solidjs/meta';
import { useSearchParams } from '@solidjs/router';
import { useGame } from '../contexts/gamecontext';

function Leaderboard(props) {
  const [params, setParams] = useSearchParams();
  const [period, setPeriod] = createSignal('daily');
  const [placements, setPlacements] = createSignal([]);
  const [alltimePlacements, setAlltimePlacements] = createSignal([]);
  const [game] = useGame();
  const [time, setTime] = createSignal(0);
  const [leaderboard, { mutate }] = createResource(
    () => ({ period: period(), game: game() }),
    ({ period: p }) => fetchLBInternal(p)
  );
  const [alltimeLeaderboard] = createResource(
    () => game(),
    fetchAlltimeLBInternal
  );

  async function fetchLBInternal(p) {
    try {
      let lb = await api(`/leaderboard/${p}`, 'GET', null);
      if (lb) {
        setPlacements(lb.users || []);
      }
      if (lb && lb.endsIn) {
        lb.endsAt = Date.now() + lb.endsIn;
        setTime(lb.endsAt - Date.now());
      }

      return mutate(lb);
    } catch (e) {
      console.log(e);
      setPlacements([]);
      return mutate(null);
    }
  }

  async function fetchAlltimeLBInternal(_game) {
    try {
      let lb = await api(`/leaderboard/alltime`, 'GET', null);
      if (lb && lb.users) {
        setAlltimePlacements(lb.users);
      } else {
        setAlltimePlacements([]);
      }
      return lb;
    } catch (e) {
      console.log('Error fetching alltime:', e);
      setAlltimePlacements([]);
      return null;
    }
  }

  const timer = setInterval(() => {
    if (!leaderboard() || !leaderboard().endsAt) return;
    setTime(leaderboard().endsAt - Date.now());
  }, 1000);
  onCleanup(() => clearInterval(timer));

  const getRankColor = (index) => {
    if (index === 0) {
      return 'gold-rank';
    } else if (index === 1) {
      return 'silver-rank';
    } else if (index === 2) {
      return 'bronze-rank';
    } else {
      return '';
    }
  };

  return (
    <>
      <Title> RBXFlame - Leaderboard </Title>
      <Meta name="title" content="Leaderboard"></Meta>
      <Meta
        name="description"
        content="Start wagering on RBXFlame - The leading in game wagering site!"
      ></Meta>

      <div class="leaderboard-container fadein">
        <Show when={!leaderboard.loading} fallback={<Loader />}>
          <>
            <div class="leaderboards-wrapper">
              <div class="leaderboard-section">
                <div class="section-header">
                  <h2>ALL TIME</h2>
                </div>
                <div class="leaderboard-table">
                  <div class="table-header-row">
                    <span class="col-rank">№</span>
                    <span class="col-user">Username</span>
                    <span class="col-profit">Wagered</span>
                  </div>
                  <For each={alltimePlacements().slice(0, 10)}>
                    {(placement, index) => (
                      <div class={`table-row ${getRankColor(index())}`}>
                        <span class="col-rank">{index() + 1}</span>
                        <div class="col-user">
                          <div
                            class="avatar-clickable"
                            onClick={() => setParams({ user: placement?.id })}
                          >
                            <Avatar id={placement?.id} height="40" />
                          </div>
                          <span>{placement?.username || 'Anonymous'}</span>
                        </div>
                        <span class="col-profit green">
                          {(placement?.totalWagered || 0)?.toLocaleString()}
                        </span>
                      </div>
                    )}
                  </For>
                </div>
              </div>

              <div class="leaderboard-section">
                <div class="section-header">
                  <h2>TOP 10 OF THE DAY</h2>
                </div>

                <Show when={placements().length >= 3}>
                  <div class="podium-wrapper">
                    <div class="podium-card second">
                      <div
                        class="avatar-clickable"
                        onClick={() => setParams({ user: placements()[1]?.id })}
                      >
                        <Avatar id={placements()[1]?.id} height="80" />
                      </div>
                      <p class="podium-username">{placements()[1]?.username}</p>
                      <p class="podium-profit green">
                        Wagered:{' '}
                        {(placements()[1]?.totalWagered || 0)?.toLocaleString()}
                      </p>
                      <div class="podium-rank">#2</div>
                    </div>

                    <div class="podium-card first">
                      <div
                        class="avatar-clickable"
                        onClick={() => setParams({ user: placements()[0]?.id })}
                      >
                        <Avatar id={placements()[0]?.id} height="100" />
                      </div>
                      <p class="podium-username">{placements()[0]?.username}</p>
                      <p class="podium-profit green">
                        Wagered:{' '}
                        {(placements()[0]?.totalWagered || 0)?.toLocaleString()}
                      </p>
                      <div class="podium-rank">#1</div>
                    </div>

                    <div class="podium-card third">
                      <div
                        class="avatar-clickable"
                        onClick={() => setParams({ user: placements()[2]?.id })}
                      >
                        <Avatar id={placements()[2]?.id} height="80" />
                      </div>
                      <p class="podium-username">{placements()[2]?.username}</p>
                      <p class="podium-profit green">
                        Wagered:{' '}
                        {(placements()[2]?.totalWagered || 0)?.toLocaleString()}
                      </p>
                      <div class="podium-rank">#3</div>
                    </div>
                  </div>
                </Show>

                <div class="leaderboard-table compact">
                  <div class="table-header-row">
                    <span class="col-rank">№</span>
                    <span class="col-user">Username</span>
                    <span class="col-profit">Wagered</span>
                  </div>
                  <For each={placements().slice(0, 10)}>
                    {(placement, index) => (
                      <div class={`table-row ${getRankColor(index())}`}>
                        <span class="col-rank">{index() + 1}</span>
                        <div class="col-user">
                          <div
                            class="avatar-clickable"
                            onClick={() => setParams({ user: placement?.id })}
                          >
                            <Avatar id={placement?.id} height="35" />
                          </div>
                          <span>{placement?.username || 'Anonymous'}</span>
                        </div>
                        <span class="col-profit green">
                          {(placement?.totalWagered || 0)?.toLocaleString()}
                        </span>
                      </div>
                    )}
                  </For>
                </div>
              </div>
            </div>
          </>
        </Show>
      </div>

      <style jsx>{`
        .leaderboard-container {
          width: 100%;
          max-width: 1400px;
          height: fit-content;
          box-sizing: border-box;
          padding: 30px 20px 50px;
          margin: 0 auto;
        }

        .stats-bar {
          display: flex;
          gap: 20px;
          margin-bottom: 30px;
        }

        .stat {
          flex: 1;
          background: rgba(25, 28, 37, 0.8);
          border: 1px solid #34373e;
          border-radius: 5px;
          padding: 20px;
        }

        .stat-label {
          color: #b8bcc8;
          font-size: 13px;
          font-weight: 600;
          margin: 0 0 8px 0;
          text-transform: uppercase;
        }

        .stat-value {
          color: #fff;
          font-size: 24px;
          font-weight: 700;
          margin: 0;
        }

        .stat-value.green {
          color: #fff;
        }

        .leaderboards-wrapper {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 20px;
        }

        .leaderboard-section {
          background: rgba(25, 28, 37, 0.8);
          border: 1px solid #34373e;
          border-radius: 5px;
          padding: 0;
          overflow: hidden;
        }

        .section-header {
          background: rgba(17, 19, 26, 0.9);
          padding: 20px;
          border-bottom: 1px solid #34373e;
        }

        .section-header h2 {
          color: #fff;
          font-size: 18px;
          font-weight: 700;
          margin: 0;
          text-transform: uppercase;
        }

        .podium-wrapper {
          display: flex;
          align-items: flex-end;
          justify-content: center;
          gap: 24px;
          padding: 50px 20px 30px;
          background: linear-gradient(
            180deg,
            rgba(17, 19, 26, 0) 0%,
            rgba(25, 28, 37, 0.4) 100%
          );
          border-bottom: 1px solid #2a2d38;
          position: relative;
        }

        .podium-card {
          background: linear-gradient(
            135deg,
            rgba(26, 29, 41, 0.95) 0%,
            rgba(35, 37, 47, 0.95) 100%
          );
          border: 1px solid #2a2d38;
          border-radius: 12px;
          padding: 24px 16px 16px;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 12px;
          position: relative;
          transition: all 0.3s ease;
          box-shadow: 0 8px 24px rgba(0, 0, 0, 0.3);
        }

        .podium-card::before {
          content: '';
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 4px;
          border-radius: 12px 12px 0 0;
        }

        .podium-card.first::before {
          background: linear-gradient(90deg, #d4af37 0%, #f0c75e 100%);
        }

        .podium-card.second::before {
          background: linear-gradient(90deg, #c0c0c0 0%, #e8e8e8 100%);
        }

        .podium-card.third::before {
          background: linear-gradient(90deg, #cd7f32 0%, #e89b5a 100%);
        }

        .podium-card:hover {
          transform: translateY(-8px);
          box-shadow: 0 12px 32px rgba(0, 0, 0, 0.4);
        }

        .podium-card.first {
          width: 250px;
          order: 2;
          z-index: 3;
        }

        .podium-card.first:hover::before {
          box-shadow: 0 0 20px rgba(212, 175, 55, 0.6);
        }

        .podium-card.second {
          width: 220px;
          order: 1;
          z-index: 2;
        }

        .podium-card.third {
          width: 220px;
          order: 3;
          z-index: 2;
        }

        .podium-rank {
          position: absolute;
          top: -20px;
          right: 16px;
          width: 42px;
          height: 42px;
          border-radius: 10px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 800;
          font-size: 20px;
          color: #ffffff;
          border: 3px solid #1a1d29;
          transform: rotate(-8deg);
          transition: all 0.3s ease;
        }

        .podium-card:hover .podium-rank {
          transform: rotate(0deg) scale(1.1);
        }

        .podium-card.first .podium-rank {
          background: linear-gradient(135deg, #d4af37 0%, #f0c75e 100%);
          box-shadow: 0 4px 16px rgba(212, 175, 55, 0.5);
        }

        .podium-card.second .podium-rank {
          background: linear-gradient(135deg, #c0c0c0 0%, #e8e8e8 100%);
          box-shadow: 0 4px 16px rgba(192, 192, 192, 0.4);
          color: #1a1d29;
        }

        .podium-card.third .podium-rank {
          background: linear-gradient(135deg, #cd7f32 0%, #e89b5a 100%);
          box-shadow: 0 4px 16px rgba(205, 127, 50, 0.4);
        }

        .podium-username {
          color: #ffffff;
          font-weight: 700;
          font-size: 16px;
          margin: 8px 0 0 0;
          text-align: center;
          letter-spacing: 0.5px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          width: 100%;
          max-width: 100%;
        }

        .podium-profit {
          color: #b8bcc8;
          font-weight: 600;
          font-size: 14px;
          margin: 0;
          padding: 8px 16px;
          border-radius: 8px;
          width: 100%;
          text-align: center;
          box-sizing: border-box;
          transition: all 0.2s ease;
        }

        .podium-profit.green {
          color: #22c55e;
        }

        .podium-profit.red {
          color: #ef4444;
        }

        .leaderboard-table {
          padding: 0;
        }

        .leaderboard-table.compact {
          max-height: 400px;
          overflow-y: auto;
        }

        .table-header-row {
          display: grid;
          grid-template-columns: 60px 1fr 150px;
          padding: 15px 20px;
          background: rgba(17, 19, 26, 0.9);
          border-bottom: 1px solid #34373e;
          color: #b8bcc8;
          font-size: 12px;
          font-weight: 600;
          text-transform: uppercase;
        }

        .table-row {
          display: grid;
          grid-template-columns: 60px 1fr 150px;
          padding: 15px 20px;
          border-bottom: 1px solid #34373e;
          align-items: center;
          transition: background 0.2s;
        }

        .table-row:last-child {
          border-bottom: none;
        }

        .col-rank {
          color: #b8bcc8;
          font-weight: 600;
          font-size: 14px;
        }

        .table-row.gold-rank .col-rank {
          color: #fbbf24;
          font-weight: 700;
          font-size: 16px;
        }

        .table-row.silver-rank .col-rank {
          color: #8a8d96;
          font-weight: 700;
          font-size: 16px;
        }

        .table-row.bronze-rank .col-rank {
          color: #b8864e;
          font-weight: 700;
          font-size: 16px;
        }

        .col-user {
          display: flex;
          align-items: center;
          gap: 12px;
          color: #fff;
          font-weight: 600;
          font-size: 14px;
        }

        .avatar-clickable {
          cursor: pointer;
          transition: transform 0.2s ease;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .avatar-clickable:hover {
          transform: scale(1.05);
        }

        .col-profit {
          text-align: right;
          font-weight: 600;
          font-size: 14px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .col-profit.green {
          color: #22c55e;
        }

        .col-profit.red {
          color: #ef4444;
        }

        .green {
          color: #22c55e;
        }

        .red {
          color: #ef4444;
        }

        @media (max-width: 1200px) {
          .leaderboards-wrapper {
            grid-template-columns: 1fr;
          }
        }

        @media (max-width: 768px) {
          .stats-bar {
            flex-direction: column;
          }

          .leaderboard-container {
            padding: 0 2px 90px 2px;
            box-sizing: border-box;
          }

          .leaderboards-wrapper {
            flex-direction: column;
            gap: 18px;
          }

          .leaderboard-section {
            min-width: 0;
            width: 100%;
          }

          .leaderboard-table {
            overflow-x: auto;
            min-width: 320px;
            width: 100%;
            box-sizing: border-box;
          }

          .table-header-row,
          .table-row {
            grid-template-columns: 35px 1fr 100px;
            padding: 10px 8px;
            font-size: 11px;
            min-width: 320px;
          }

          .col-user {
            gap: 6px;
            font-size: 12px;
            overflow: hidden;
          }

          .col-user span {
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
          }

          .col-rank {
            font-size: 12px;
          }

          .col-profit {
            font-size: 12px;
          }

          .podium-wrapper {
            gap: 10px;
            padding: 20px 4px;
            flex-direction: column;
            align-items: center;
          }

          .podium-card {
            width: 100%;
            max-width: 100%;
            min-width: 0;
            padding: 15px 6px;
            box-sizing: border-box;
            order: unset !important;
            margin-top: 0 !important;
          }

          .podium-card.first,
          .podium-card.second,
          .podium-card.third {
            width: 100%;
            max-width: 100%;
          }

          .podium-rank {
            top: -15px;
            width: 38px;
            height: 38px;
            font-size: 18px;
          }

          .podium-username {
            font-size: 14px;
            word-break: break-word;
            max-width: 90%;
          }

          .podium-profit {
            font-size: 12px;
            padding: 6px 8px;
          }

          .col-profit {
            font-size: 12px;
          }

          .leaderboards-wrapper {
            margin-top: 10px;
          }
        }

        @media only screen and (max-width: 1000px) {
          .leaderboard-container {
            padding-bottom: 90px;
          }
        }
      `}</style>
    </>
  );
}

export default Leaderboard;
