import { createSignal, createEffect, For, Show } from 'solid-js';
import { authedAPI, createNotification } from '../../util/api';
import RaceCreateModal from './racecreatemodal';

export default function RaceManager() {
  const [selectedGame, setSelectedGame] = createSignal('sab');
  const [activeRace, setActiveRace] = createSignal(null);
  const [allRaces, setAllRaces] = createSignal([]);
  const [loading, setLoading] = createSignal(false);
  const [showCreateModal, setShowCreateModal] = createSignal(false);

  // Fetch active race for selected game
  const fetchActiveRace = async () => {
    try {
      const response = await authedAPI(
        `/races/active/${selectedGame()}`,
        'GET'
      );
      console.log('Fetched active race for', selectedGame(), ':', response);
      setActiveRace(response.race);
    } catch (error) {
      console.error('Error fetching active race:', error);
    }
  };

  // Fetch all races (admin view)
  const fetchAllRaces = async () => {
    try {
      const response = await authedAPI('/races/admin/all', 'GET');
      console.log('Fetched races:', response);
      setAllRaces(response.races || []);
    } catch (error) {
      console.error('Error fetching races:', error);
    }
  };

  createEffect(() => {
    fetchActiveRace();
    fetchAllRaces();
  });

  createEffect(() => {
    // Refetch when game changes
    fetchActiveRace();
  });

  function closeCreateModal() {
    setShowCreateModal(false);
  }

  function handleRaceCreated() {
    fetchActiveRace();
    fetchAllRaces();
  }

  const endRace = async (raceId) => {
    if (!confirm('Are you sure you want to end this race and award prizes?'))
      return;

    setLoading(true);
    try {
      const response = await authedAPI(`/races/admin/end/${raceId}`, 'POST');
      if (response.success) {
        createNotification(
          'success',
          `Race ended! ${response.winners} winners awarded`
        );
        fetchActiveRace();
        fetchAllRaces();
      } else {
        createNotification('error', response.error || 'Failed to end race');
      }
    } catch (error) {
      console.error('Error ending race:', error);
      createNotification('error', 'Failed to end race');
    } finally {
      setLoading(false);
    }
  };

  const cancelRace = async (raceId) => {
    if (
      !confirm(
        'Are you sure you want to cancel this race? Items will be returned.'
      )
    )
      return;

    setLoading(true);
    try {
      const response = await authedAPI(`/races/admin/cancel/${raceId}`, 'POST');
      if (response.success) {
        createNotification('success', 'Race cancelled');
        fetchActiveRace();
        fetchAllRaces();
      } else {
        createNotification('error', response.error || 'Failed to cancel race');
      }
    } catch (error) {
      console.error('Error cancelling race:', error);
      createNotification('error', 'Failed to cancel race');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div class="content">
        <div class="race-manager">
          <div class="user-header">
            <h1>
              <img
                src="/assets/icons/leaderboard-home.svg"
                style={{
                  margin: '0 10px 0 0',
                  filter: 'brightness(0) invert(1)',
                }}
                height={16}
              />
              RACE MANAGER
            </h1>

            <div class="game-selector">
              <select
                value={selectedGame()}
                onChange={(e) => setSelectedGame(e.target.value)}
                class="game-select"
              >
                <option value="sab">SAB</option>
                <option value="amp">AMP</option>
                <option value="tap-sim">Tap Sim</option>
                <option value="mm2">MM2</option>
                <option value="sd">SD</option>
              </select>
            </div>
          </div>

          <div class="controls">
            <button
              class="btn-create"
              onClick={() => setShowCreateModal(true)}
              disabled={
                loading() ||
                (activeRace() &&
                  activeRace().game === selectedGame() &&
                  activeRace().status === 'active')
              }
            >
              {activeRace() &&
              activeRace().game === selectedGame() &&
              activeRace().status === 'active'
                ? 'Race Already Active'
                : 'Create New Race'}
            </button>
          </div>

          <Show
            when={
              activeRace() &&
              activeRace().game === selectedGame() &&
              activeRace().status === 'active'
            }
          >
            <div class="active-race">
              <h3>{activeRace().game.toUpperCase()} Race - Active</h3>

              <div class="stats">
                <div class="stat">
                  <p class="white">
                    {new Date(activeRace().endsAt).toLocaleString()}
                  </p>
                  <p>ENDS AT</p>
                </div>

                <div class="stat">
                  <p class="white">{activeRace().participantCount}</p>
                  <p>PARTICIPANTS</p>
                </div>
              </div>

              <div class="bar" />

              <div class="settings">
                <h4 style={{ color: '#fff', margin: '0 0 10px 0' }}>
                  Race Prizes
                </h4>
                <For each={activeRace().prizes}>
                  {(prize) => (
                    <div class="table-data">
                      <div class="table-column">
                        <span class="position-badge">#{prize.position}</span>
                        <span>{prize.itemName}</span>
                      </div>
                      <div class="table-column">
                        <span class="value">
                          {Number(prize.itemValue || 0).toLocaleString()} coins
                        </span>
                        {prize.awarded && (
                          <span class="awarded">✓ Awarded</span>
                        )}
                      </div>
                    </div>
                  )}
                </For>
              </div>

              <div class="race-actions">
                <button
                  class="update"
                  onClick={() => endRace(activeRace().id)}
                  disabled={loading() || activeRace().status !== 'active'}
                >
                  End Race Now
                </button>
                <button
                  class="unlink"
                  onClick={() => cancelRace(activeRace().id)}
                  disabled={loading() || activeRace().status !== 'active'}
                >
                  Cancel Race
                </button>
              </div>
            </div>
          </Show>

          <div class="race-history">
            <h3 style={{ color: '#fff', margin: '30px 0 15px 0' }}>
              Race History
            </h3>
            <div class="races-grid">
              <For each={allRaces()}>
                {(race) => (
                  <div class={`race-card status-${race.status}`}>
                    <div class="race-card-header">
                      <h4>{race.game.toUpperCase()}</h4>
                      <span class={`badge badge-${race.status}`}>
                        {race.status}
                      </span>
                    </div>
                    <div class="race-card-body">
                      <p>
                        <span class="label">Created by:</span>{' '}
                        {race.createdByUsername}
                      </p>
                      <p>
                        <span class="label">Started:</span>{' '}
                        {new Date(race.startedAt).toLocaleString()}
                      </p>
                      <p>
                        <span class="label">Ends:</span>{' '}
                        {new Date(race.endsAt).toLocaleString()}
                      </p>
                      <p>
                        <span class="label">Participants:</span>{' '}
                        {race.participantCount}
                      </p>
                    </div>
                  </div>
                )}
              </For>
            </div>
          </div>
        </div>
      </div>

      {showCreateModal() && (
        <RaceCreateModal
          game={selectedGame()}
          close={closeCreateModal}
          onSuccess={handleRaceCreated}
        />
      )}

      <style jsx>{`
        .race-manager {
          padding: 20px;
        }

        .user-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 30px;
        }

        .user-header h1 {
          display: flex;
          align-items: center;
          font-size: 24px;
          font-weight: 700;
          color: #fff;
          margin: 0;
          text-transform: uppercase;
        }

        .game-selector {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .game-select {
          padding: 10px 16px;
          background: #191c25;
          border: 1px solid #2a2d38;
          border-radius: 6px;
          color: #fff;
          font-size: 14px;
          font-weight: 600;
          font-family: 'Montserrat', sans-serif;
          cursor: pointer;
          transition: border-color 0.2s;
        }

        .game-select:hover,
        .game-select:focus {
          outline: none;
          border-color: #3a3d48;
        }

        .controls {
          margin-bottom: 30px;
        }

        .btn-create {
          padding: 12px 24px;
          background: #ff8c32;
          border: none;
          border-radius: 6px;
          color: #fff;
          font-size: 14px;
          font-weight: 600;
          font-family: 'Montserrat', sans-serif;
          cursor: pointer;
          transition: all 0.2s;
        }

        .btn-create:hover:not(:disabled) {
          opacity: 0.9;
        }

        .btn-create:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .active-race {
          background: #1f2229;
          border: 1px solid #2a2d38;
          border-radius: 8px;
          padding: 24px;
          margin-bottom: 30px;
        }

        .active-race h3 {
          font-size: 18px;
          font-weight: 600;
          color: #fff;
          margin: 0 0 20px 0;
        }

        .stats {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 20px;
          margin-bottom: 20px;
        }

        .stat {
          text-align: center;
        }

        .stat .white {
          font-size: 20px;
          font-weight: 700;
          color: #fff;
          margin: 0 0 8px 0;
        }

        .stat p:last-child {
          font-size: 12px;
          font-weight: 600;
          color: #7e8495;
          text-transform: uppercase;
          margin: 0;
        }

        .bar {
          width: 100%;
          height: 1px;
          background: #2a2d38;
          margin: 20px 0;
        }

        .settings {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .table-data {
          display: flex;
          justify-content: space-between;
          height: 60px;
          background: #191c25;
          border: 1px solid #2a2d38;
          padding: 0 24px;
          align-items: center;
          color: #c0c3cc;
          font-size: 14px;
          font-weight: 600;
          border-radius: 8px;
          transition: all 0.2s ease;
        }

        .table-data:hover {
          background: #1a1d26;
          border-color: #34373e;
        }

        .table-column {
          display: flex;
          align-items: center;
          gap: 12px;
          flex: 1;
        }

        .table-column:nth-of-type(2) {
          justify-content: flex-end;
        }

        .position-badge {
          background: #ff8c32;
          color: #fff;
          padding: 4px 10px;
          border-radius: 4px;
          font-weight: 700;
          font-size: 12px;
        }

        .value {
          color: #7e8495;
          font-size: 13px;
        }

        .awarded {
          color: #05b427;
          font-size: 13px;
          font-weight: 600;
        }

        .race-actions {
          display: flex;
          gap: 10px;
          margin-top: 20px;
        }

        .update,
        .unlink {
          border: none;
          outline: none;
          min-width: 120px;
          height: 38px;
          font-family: 'Montserrat', sans-serif;
          font-weight: 600;
          cursor: pointer;
          border-radius: 6px;
          transition: all 0.2s ease;
          font-size: 13px;
        }

        .update {
          background: #05b427;
          color: white;
        }

        .update:hover:not(:disabled) {
          background: #06c82b;
        }

        .unlink {
          background: #e74c3c;
          color: white;
        }

        .unlink:hover:not(:disabled) {
          background: #ec6555;
        }

        .update:disabled,
        .unlink:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .races-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
          gap: 15px;
        }

        .races-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
          gap: 16px;
        }

        .race-card {
          background: #1f2229;
          border: 1px solid #2a2d38;
          border-radius: 8px;
          padding: 20px;
          transition: all 0.2s;
        }

        .race-card:hover {
          background: #22252d;
          border-color: #3a3d48;
        }

        .race-card.status-active {
          border-color: #2a2d38;
        }

        .race-card-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 12px;
        }

        .race-card-header h4 {
          font-size: 16px;
          font-weight: 600;
          color: #fff;
          margin: 0;
        }

        .badge {
          padding: 4px 12px;
          border-radius: 4px;
          font-size: 11px;
          font-weight: 600;
          text-transform: uppercase;
        }

        .badge-active {
          background: rgba(5, 180, 39, 0.1);
          color: #05b427;
        }

        .badge-ended {
          background: rgba(126, 132, 149, 0.1);
          color: #7e8495;
        }

        .badge-cancelled {
          background: rgba(231, 76, 60, 0.1);
          color: #e74c3c;
        }

        .race-card-body p {
          margin: 6px 0;
          color: #c0c3cc;
          font-size: 13px;
        }

        .race-card-body .label {
          color: #7e8495;
          font-weight: 600;
        }

        @media (max-width: 768px) {
          .races-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </>
  );
}
