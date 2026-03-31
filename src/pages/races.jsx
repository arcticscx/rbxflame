import { createSignal, createEffect, For, Show } from 'solid-js';
import { authedAPI } from '../util/api';
import { useGame } from '../contexts/gamecontext';
import { useUser } from '../contexts/usercontextprovider';
import Avatar from '../components/Level/avatar';
import { Meta, Title } from '@solidjs/meta';
import { useSearchParams } from '@solidjs/router';

export default function Races() {
  const [game] = useGame();
  const [user] = useUser();
  const [params, setParams] = useSearchParams();
  const [activeRace, setActiveRace] = createSignal(null);
  const [userPosition, setUserPosition] = createSignal(null);
  const [timeRemaining, setTimeRemaining] = createSignal({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
    ended: false,
  });
  const [loading, setLoading] = createSignal(true);

  const fetchActiveRace = async () => {
    try {
      setLoading(true);
      const response = await authedAPI(`/races/active/${game()}`, 'GET');
      setActiveRace(response.race);

      if (user() && response.race) {
        const posResponse = await authedAPI(`/races/position/${game()}`, 'GET');
        setUserPosition(posResponse);
      }
    } catch (error) {
      console.error('Error fetching race:', error);
    } finally {
      setLoading(false);
    }
  };

  // Update time remaining
  createEffect(() => {
    const race = activeRace();
    if (!race) return;

    const updateTimer = () => {
      const now = Date.now();

      let end = race.endsAt;

      // if it's a number and looks like seconds, convert to ms
      if (typeof end === 'number' && end < 1e12) {
        end *= 1000;
      } else {
        end = new Date(end).getTime();
      }

      if (isNaN(end)) {
        setTimeRemaining({
          days: 0,
          hours: 0,
          minutes: 0,
          seconds: 0,
          ended: true,
        });
        return;
      }

      const distance = end - now;

      if (distance <= 0) {
        setTimeRemaining({
          days: 0,
          hours: 0,
          minutes: 0,
          seconds: 0,
          ended: true,
        });
        return;
      }

      const totalSeconds = Math.floor(distance / 1000);

      const days = Math.floor(totalSeconds / 86400);
      const hours = Math.floor((totalSeconds % 86400) / 3600);
      const minutes = Math.floor((totalSeconds % 3600) / 60);
      const seconds = totalSeconds % 60;

      setTimeRemaining({ days, hours, minutes, seconds, ended: false });
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  });

  createEffect(() => {
    fetchActiveRace();
  });

  const getRankColor = (index) => {
    if (index === 0) return 'gold-rank';
    else if (index === 1) return 'silver-rank';
    else if (index === 2) return 'bronze-rank';
    else return '';
  };

  return (
    <>
      <Title>Wagering Race - {game()?.toUpperCase()} | RBXFlame</Title>
      <Meta
        name="description"
        content="Compete in weekly wagering races and win exclusive prizes!"
      />

      <div class="race-container fadein">
        <Show when={loading()}>
          <div class="loading-container">
            <div class="loader"></div>
          </div>
        </Show>

        <Show when={!loading() && !activeRace()}>
          <div class="no-race-card">
            <h2>No Active Race</h2>
            <p>
              There is currently no wagering race active for{' '}
              {game()?.toUpperCase()}.
            </p>
            <p>Check back later or try a different game!</p>
          </div>
        </Show>

        <Show when={!loading() && activeRace()}>
          <div class="race-section">
            <div class="section-header">
              <h2>{game()?.toUpperCase()} WAGERING RACE</h2>
              <Show
                when={!timeRemaining().ended}
                fallback={<div class="race-ended-badge">Race Ended</div>}
              >
                <div class="header-timer">
                  <div class="timer-unit">
                    <div class="timer-value">
                      {String(timeRemaining().days).padStart(2, '0')}
                    </div>
                    <div class="timer-label">Days</div>
                  </div>
                  <div class="timer-unit">
                    <div class="timer-value">
                      {String(timeRemaining().hours).padStart(2, '0')}
                    </div>
                    <div class="timer-label">Hours</div>
                  </div>
                  <div class="timer-unit">
                    <div class="timer-value">
                      {String(timeRemaining().minutes).padStart(2, '0')}
                    </div>
                    <div class="timer-label">Minutes</div>
                  </div>
                  <div class="timer-unit">
                    <div class="timer-value">
                      {String(timeRemaining().seconds).padStart(2, '0')}
                    </div>
                    <div class="timer-label">Seconds</div>
                  </div>
                </div>
              </Show>
            </div>

            <Show
              when={
                activeRace().leaderboard && activeRace().leaderboard.length >= 3
              }
            >
              <div class="podium-wrapper">
                <div class="podium-card second">
                  <div
                    class="avatar-clickable"
                    onClick={() =>
                      setParams({ user: activeRace().leaderboard[1]?.userId })
                    }
                  >
                    <Avatar
                      id={activeRace().leaderboard[1]?.userId}
                      height="80"
                    />
                  </div>
                  <p class="podium-username">
                    {activeRace().leaderboard[1]?.username}
                  </p>
                  <p class="podium-profit green">
                    Wagered:{' '}
                    {(
                      activeRace().leaderboard[1]?.totalWagered || 0
                    ).toLocaleString()}
                  </p>
                  <div class="podium-rank">#2</div>
                  <Show
                    when={activeRace().prizes?.find((p) => p.position === 2)}
                  >
                    <div class="podium-prize">
                      <div class="prize-label">Prize:</div>
                      <Show
                        when={
                          activeRace().prizes?.find((p) => p.position === 2)
                            ?.image_url
                        }
                      >
                        <img
                          src={
                            activeRace().prizes?.find((p) => p.position === 2)
                              ?.image_url
                          }
                          alt={
                            activeRace().prizes?.find((p) => p.position === 2)
                              ?.itemName
                          }
                          class="prize-image"
                        />
                      </Show>
                      <div class="prize-name">
                        {
                          activeRace().prizes?.find((p) => p.position === 2)
                            ?.itemName
                        }
                      </div>
                      <div class="prize-value">
                        {Number(
                          activeRace().prizes?.find((p) => p.position === 2)
                            ?.itemValue || 0
                        ).toLocaleString()}{' '}
                      </div>
                    </div>
                  </Show>
                </div>

                <div class="podium-card first">
                  <div
                    class="avatar-clickable"
                    onClick={() =>
                      setParams({ user: activeRace().leaderboard[0]?.userId })
                    }
                  >
                    <Avatar
                      id={activeRace().leaderboard[0]?.userId}
                      height="100"
                    />
                  </div>
                  <p class="podium-username">
                    {activeRace().leaderboard[0]?.username}
                  </p>
                  <p class="podium-profit green">
                    Wagered:{' '}
                    {(
                      activeRace().leaderboard[0]?.totalWagered || 0
                    ).toLocaleString()}
                  </p>
                  <div class="podium-rank">#1</div>
                  <Show
                    when={activeRace().prizes?.find((p) => p.position === 1)}
                  >
                    <div class="podium-prize">
                      <div class="prize-label">Prize:</div>
                      <Show
                        when={
                          activeRace().prizes?.find((p) => p.position === 1)
                            ?.image_url
                        }
                      >
                        <img
                          src={
                            activeRace().prizes?.find((p) => p.position === 1)
                              ?.image_url
                          }
                          alt={
                            activeRace().prizes?.find((p) => p.position === 1)
                              ?.itemName
                          }
                          class="prize-image"
                        />
                      </Show>
                      <div class="prize-name">
                        {
                          activeRace().prizes?.find((p) => p.position === 1)
                            ?.itemName
                        }
                      </div>
                      <div class="prize-value">
                        {Number(
                          activeRace().prizes?.find((p) => p.position === 1)
                            ?.itemValue || 0
                        ).toLocaleString()}{' '}
                      </div>
                    </div>
                  </Show>
                </div>

                <div class="podium-card third">
                  <div
                    class="avatar-clickable"
                    onClick={() =>
                      setParams({ user: activeRace().leaderboard[2]?.userId })
                    }
                  >
                    <Avatar
                      id={activeRace().leaderboard[2]?.userId}
                      height="80"
                    />
                  </div>
                  <p class="podium-username">
                    {activeRace().leaderboard[2]?.username}
                  </p>
                  <p class="podium-profit green">
                    Wagered:{' '}
                    {(
                      activeRace().leaderboard[2]?.totalWagered || 0
                    ).toLocaleString()}
                  </p>
                  <div class="podium-rank">#3</div>
                  <Show
                    when={activeRace().prizes?.find((p) => p.position === 3)}
                  >
                    <div class="podium-prize">
                      <div class="prize-label">Prize:</div>
                      <Show
                        when={
                          activeRace().prizes?.find((p) => p.position === 3)
                            ?.image_url
                        }
                      >
                        <img
                          src={
                            activeRace().prizes?.find((p) => p.position === 3)
                              ?.image_url
                          }
                          alt={
                            activeRace().prizes?.find((p) => p.position === 3)
                              ?.itemName
                          }
                          class="prize-image"
                        />
                      </Show>
                      <div class="prize-name">
                        {
                          activeRace().prizes?.find((p) => p.position === 3)
                            ?.itemName
                        }
                      </div>
                      <div class="prize-value">
                        {Number(
                          activeRace().prizes?.find((p) => p.position === 3)
                            ?.itemValue || 0
                        ).toLocaleString()}{' '}
                      </div>
                    </div>
                  </Show>
                </div>
              </div>
            </Show>

            <div class="leaderboard-table compact">
              <div class="table-header-row">
                <span class="col-rank">№</span>
                <span class="col-user">Username</span>
                <span class="col-profit">Wagered</span>
                <span class="col-prize">Prize</span>
              </div>
              <For
                each={activeRace().leaderboard?.slice(0, 10) || []}
                fallback={
                  <div class="no-entries">
                    No participants yet. Be the first to wager!
                  </div>
                }
              >
                {(entry, index) => {
                  const prize = activeRace().prizes?.find(
                    (p) => p.position === index() + 1
                  );
                  return (
                    <div
                      class={`table-row ${getRankColor(index())}`}
                      classList={{
                        'current-user': user()?.id === entry.userId,
                      }}
                    >
                      <span class="col-rank">{index() + 1}</span>
                      <div class="col-user">
                        <div
                          class="avatar-clickable"
                          onClick={() => setParams({ user: entry.userId })}
                        >
                          <Avatar id={entry.userId} height="35" />
                        </div>
                        <span>{entry.username || 'Anonymous'}</span>
                      </div>
                      <span class="col-profit green">
                        {(entry.totalWagered || 0).toLocaleString()}
                      </span>
                      <div class="col-prize">
                        <Show
                          when={prize}
                          fallback={<span class="no-prize">-</span>}
                        >
                          <div class="prize-info">
                            <Show when={prize?.image_url}>
                              <img
                                src={prize?.image_url}
                                alt={prize?.itemName}
                                class="prize-thumb"
                              />
                            </Show>
                            <div class="prize-details">
                              <div class="prize-name-small">
                                {prize?.itemName}
                              </div>
                              <div class="prize-value-small">
                                {Number(prize?.itemValue || 0).toLocaleString()}
                              </div>
                            </div>
                          </div>
                        </Show>
                      </div>
                    </div>
                  );
                }}
              </For>
            </div>
          </div>
        </Show>
      </div>

      <style jsx>{`
        .race-container {
          width: 100%;
          max-width: 1000px;
          height: fit-content;
          box-sizing: border-box;
          padding: 30px 20px 50px;
          margin: 0 auto;
        }

        .loading-container {
          display: flex;
          justify-content: center;
          padding: 64px 0;
        }

        .loader {
          width: 48px;
          height: 48px;
          border: 4px solid rgba(var(--primary-color-rgb), 0.2);
          border-top-color: rgb(var(--primary-color-rgb));
          border-radius: 50%;
          animation: spin 1s linear infinite;
        }

        @keyframes spin {
          to {
            transform: rotate(360deg);
          }
        }

        .no-race-card {
          background: rgba(25, 28, 37, 0.8);
          border: 1px solid #34373e;
          border-radius: 8px;
          padding: 64px 32px;
          text-align: center;
        }

        .no-race-card h2 {
          color: #fff;
          font-size: 32px;
          margin-bottom: 16px;
        }

        .no-race-card p {
          color: #b8bcc8;
          font-size: 16px;
          margin-bottom: 8px;
        }

        .race-section {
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
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .section-header h2 {
          color: #fff;
          font-size: 18px;
          font-weight: 700;
          margin: 0;
          text-transform: uppercase;
        }

        .header-timer {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .timer-unit {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 4px;
        }

        .timer-value {
          background: rgba(var(--primary-color-rgb), 0.1);
          border: 1px solid rgba(var(--primary-color-rgb), 0.3);
          border-radius: 6px;
          padding: 8px 12px;
          color: rgb(var(--primary-color-rgb));
          font-size: 20px;
          font-weight: 700;
          min-width: 50px;
          text-align: center;
        }

        .timer-label {
          color: #7e8495;
          font-size: 11px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }

        .race-ended-badge {
          background: rgba(239, 68, 68, 0.15);
          border: 1px solid rgba(239, 68, 68, 0.3);
          border-radius: 6px;
          padding: 8px 16px;
          color: #ef4444;
          font-size: 14px;
          font-weight: 700;
          text-transform: uppercase;
        }

        .podium-wrapper {
          display: flex;
          align-items: flex-end;
          justify-content: center;
          gap: 24px;
          padding: 0 20px 30px;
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
          padding: 16px 16px 16px;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 12px;
          position: relative;
          transition: all 0.3s ease;
          box-shadow: 0 8px 24px rgba(0, 0, 0, 0.3);
          min-height: 380px;
          max-height: 380px;
          margin-top: 10px;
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
          margin-top: 30px;
        }

        .podium-card.third {
          width: 220px;
          order: 3;
          z-index: 2;
          margin-top: 50px;
        }

        .podium-rank {
          position: absolute;
          top: -15px;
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
          flex-shrink: 0;
          min-height: 24px;
          line-height: 1.5;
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

        .podium-prize {
          width: 100%;
          padding: 8px;
          background: rgba(17, 19, 26, 0.6);
          border: 1px solid #2a2d38;
          border-radius: 8px;
          text-align: center;
          margin-top: 4px;
          flex-shrink: 0;
          height: 140px;
          max-height: 140px;
          overflow: hidden;
          display: flex;
          flex-direction: column;
          justify-content: center;
        }

        .prize-label {
          color: #7e8495;
          font-size: 10px;
          font-weight: 600;
          text-transform: uppercase;
          margin-bottom: 4px;
        }

        .prize-image {
          width: 60px;
          height: 60px;
          object-fit: contain;
          border-radius: 6px;
          margin: 6px auto;
          display: block;
          background: rgba(0, 0, 0, 0.3);
        }

        .prize-name {
          color: #fff;
          font-size: 12px;
          font-weight: 600;
          margin-bottom: 2px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .prize-value {
          color: #22c55e;
          font-size: 11px;
          font-weight: 600;
        }

        .leaderboard-table {
          padding: 0;
        }

        .leaderboard-table.compact {
          max-height: 450px;
          overflow-y: auto;
        }

        .table-header-row {
          display: grid;
          grid-template-columns: 60px 1fr 150px 200px;
          padding: 15px 20px;
          background: rgba(17, 19, 26, 0.9);
          border-bottom: 1px solid #34373e;
          color: #b8bcc8;
          font-size: 12px;
          font-weight: 600;
          text-transform: uppercase;
          position: sticky;
          top: 0;
          z-index: 10;
        }

        .table-row {
          display: grid;
          grid-template-columns: 60px 1fr 150px 200px;
          padding: 15px 20px;
          border-bottom: 1px solid #34373e;
          align-items: center;
          transition: background 0.2s;
          position: relative;
          z-index: 1;
        }

        .table-row:last-child {
          border-bottom: none;
        }

        .table-row:hover {
          background: rgba(17, 19, 26, 0.5);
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

        .table-row.gold-rank,
        .table-row.silver-rank,
        .table-row.bronze-rank {
          background: transparent;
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
          position: relative;
          z-index: 0;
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

        .col-prize {
          text-align: right;
          padding-right: 10px;
        }

        .no-prize {
          color: #7e8495;
          font-size: 14px;
        }

        .prize-info {
          display: flex;
          align-items: center;
          gap: 8px;
          justify-content: flex-end;
        }

        .prize-thumb {
          width: 32px;
          height: 32px;
          object-fit: contain;
          border-radius: 4px;
          background: rgba(0, 0, 0, 0.3);
          flex-shrink: 0;
        }

        .prize-details {
          display: flex;
          flex-direction: column;
          align-items: flex-end;
          gap: 2px;
          overflow: hidden;
        }

        .prize-name-small {
          color: #fff;
          font-size: 12px;
          font-weight: 600;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          max-width: 140px;
        }

        .prize-value-small {
          color: #22c55e;
          font-size: 11px;
          font-weight: 600;
        }

        .no-entries {
          padding: 40px 20px;
          text-align: center;
          color: #7e8495;
          font-size: 14px;
        }

        @media (max-width: 768px) {
          .race-container {
            padding: 20px 10px 50px;
          }

          .podium-wrapper {
            flex-direction: column;
            align-items: center;
            gap: 16px;
            padding: 0 10px 20px;
          }

          .podium-card {
            margin-top: 20px;
          }

          .podium-card.first,
          .podium-card.second,
          .podium-card.third {
            width: 100%;
            max-width: 100%;
            gap: 8px;
          }

          .timer-value {
            font-size: 16px;
            padding: 6px 10px;
            min-width: 40px;
          }

          .timer-label {
            font-size: 9px;
          }

          .race-ended-badge {
            font-size: 12px;
            padding: 6px 12px;
          }

          .podium-card.first {
            order: 1;
          }

          .podium-card.second {
            order: 2;
          }

          .podium-card.third {
            order: 3;
          }

          .section-header {
            flex-direction: column;
            gap: 12px;
            align-items: center;
            text-align: center;
          }

          .section-header h2 {
            font-size: 16px;
          }

          .header-timer {
            width: 100%;
            justify-content: center;
          }

          .timer-text {
            font-size: 14px;
          }

          .table-header-row,
          .table-row {
            grid-template-columns: 35px 1fr 90px 110px;
            padding: 10px 8px;
            font-size: 11px;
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

          .podium-username {
            font-size: 14px;
          }

          .podium-profit {
            font-size: 13px;
          }

          .podium-rank {
            width: 38px;
            height: 38px;
            font-size: 18px;
          }

          .prize-thumb {
            width: 28px;
            height: 28px;
          }

          .prize-name-small {
            font-size: 11px;
            max-width: 90px;
          }

          .prize-value-small {
            font-size: 10px;
          }

          .col-prize {
            padding-right: 4px;
          }
        }
      `}</style>
    </>
  );
}
