import { A, Outlet, useLocation } from '@solidjs/router';
import { createResource, Show } from 'solid-js';
import Loader from '../components/Loader/loader';
import { authedAPI } from '../util/api';
import { useUser } from '../contexts/usercontextprovider';
import { useGame } from '../contexts/gamecontext';
import Level from '../components/Level/level';
import {
  getUserNextLevel,
  progressToNextLevel,
  xpForLevel,
} from '../resources/levels';
import { Title } from '@solidjs/meta';

function Profile(props) {
  const location = useLocation();
  const [user] = useUser();
  const [game] = useGame();
  const [stats, { mutate: mutateStats }] = createResource(
    () => game(),
    fetchStats
  );

  async function fetchStats(currentGame) {
    try {
      let stats = await authedAPI(
        `/user/${user()?.id}/profile/${currentGame}`,
        'GET',
        null
      );
      return mutateStats(stats);
    } catch (e) {
      console.log(e);
      return mutateStats(null);
    }
  }

  function getCurrentXP() {
    return Math.max(0, Math.floor(user().xp - xpForLevel(user()?.xp || 0)));
  }

  function getTotalXPForNext() {
    return Math.max(
      0,
      Math.floor(
        getUserNextLevel(user()?.xp || 0) - xpForLevel(user()?.xp || 0)
      )
    );
  }

  function isActive(page) {
    return location?.pathname?.includes(page);
  }

  return (
    <>
      <Title>RBXTide - Profile</Title>

      <div class="profile-container fadein">
        <Show when={!stats.loading} fallback={<Loader />}>
          <div className="stats">
            <div className="stat">
              <p className="white align">
                <img
                  src="/assets/icons/coin.svg"
                  height="21"
                  width="21"
                  alt=""
                />
                {(stats()?.wagered || 0)?.toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </p>
              <p>WAGERED</p>
            </div>

            <div className="stat">
              <p className="white align">
                <img
                  src="/assets/icons/coin.svg"
                  height="21"
                  width="21"
                  alt=""
                />
                {(stats()?.withdraws || 0)?.toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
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
                {(stats()?.deposits || 0)?.toLocaleString(undefined, {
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
                {(stats()?.profit || 0)?.toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </p>
              <p class="green">TOTAL PROFIT</p>
            </div>
          </div>
        </Show>

        <div class="user-level-container" style={{ margin: '30px 0 10px 0' }}>
          <Level xp={xpForLevel(user()?.xp || 0)} />
          <div class="level-container">
            <div
              class="xp-bar"
              style={{
                width: `${Math.max(0, Math.min(100, 100 - progressToNextLevel(user()?.xp || 0)))}%`,
              }}
            />
          </div>
          <Level xp={getUserNextLevel(user()?.xp || 0)} />

          <p class="xp-progress">
            {getCurrentXP()?.toLocaleString()}
            &nbsp;
            <span className="green-text required">
              / {getTotalXPForNext()?.toLocaleString()} XP
            </span>
          </p>
        </div>

        <Outlet />
      </div>

      <style jsx>{`
        .profile-container {
          width: 100%;
          max-width: 1175px;
          height: fit-content;

          box-sizing: border-box;
          padding: 30px 0;
          margin: 0 auto;
        }

        .bar {
          width: 100%;
          height: 1px;
          min-height: 1px;
          background: #2a2d38;
        }

        .user-info {
          display: flex;
          gap: 10px;
          align-items: center;

          color: #fff;
          font-size: 18px;
          font-weight: 700;
        }

        .user-display {
          display: flex;
          gap: 10px;
          align-items: center;
          margin-left: auto;
          font-size: 14px;
        }

        .id {
          font-size: 14px;
        }

        .id.gray {
          color: #737985;
          font-weight: 500;
        }

        .stats {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
        }

        .stat {
          display: flex;
          align-items: center;
          justify-content: center;
          flex-direction: column;
          gap: 10px;
          margin-top: 50px;

          flex: 1 1 0;
          height: 90px;

          border-radius: 8px;
          background: #1a1d29;
          border: 1px solid #2a2d38;

          color: #fff;
          font-family: 'Montserrat', sans-serif;
          font-size: 20px;
          font-weight: 600;

          padding: 10px 20px;
          transition: all 0.2s;
        }

        .stat:hover {
          transform: translateY(-2px);
          border-color: #3a3f4f;
        }

        .stat.green {
          background: rgba(5, 180, 39, 0.1);
          border: 1px solid rgba(5, 180, 39, 0.3);
        }

        .stat p:last-child {
          color: #737985;
          font-size: 13px;
          font-weight: 600;
        }

        .align {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .green {
          color: #05b427 !important;
        }

        .pagination {
          width: 100%;

          color: #737985;
          font-family: 'Noto Sans', sans-serif;
          font-size: 14px;
          font-weight: 900;

          display: flex;
          align-items: center;
          justify-content: space-between;
        }

        .pagination button {
          outline: unset;
          border: 1px solid #2a2d38;

          width: 78px;
          height: 40px;

          border-radius: 5px;
          background: #1a1d29;
          cursor: pointer;

          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;

          color: #b8bcc8;
          font-family: 'Geogrotesque Wide', sans-serif;
          font-size: 15px;
          font-weight: 700;
          transition: all 0.2s;
        }

        .pagination button:hover {
          background: #23252f;
          border-color: #3a3f4f;
          color: #ffffff;
        }

        .user-level-container {
          display: flex;
          align-items: center;
          gap: 15px;
          width: 100%;
          position: relative;
        }

        .level-container {
          width: 100%;
          height: 15px;
          border-radius: 2525px;
          background: #1a1d29;
          border: 1px solid #2a2d38;
          padding: 4px;
        }

        .xp-bar {
          height: 100%;
          background: linear-gradient(
            90deg,
            var(--primary-color) 0%,
            var(--secondary-color) 100%
          );
          border-radius: 2525px;
          box-shadow: 0 0 10px rgba(var(--primary-color-rgb), 0.3);
        }

        .xp-progress {
          padding: 0 12px;
          height: 27px;
          line-height: 27px;
          text-align: center;

          border-radius: 5px;
          background: #1a1d29;
          border: 1px solid #2a2d38;

          position: absolute;
          left: 50%;
          transform: translateX(-50%);

          color: #fff;
          font-size: 14px;
          font-weight: 700;
        }

        .required {
          font-size: 14px;
          font-weight: 700;
        }

        .pages {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .page {
          font-family: 'Geogrotesque Wide', sans-serif;
          font-size: 13px;
          font-weight: 700;
          padding: 0 15px;
          height: 30px;
          position: relative;

          border: 1px solid transparent;
          transition: all 0.2s;
          color: #737985;
        }

        .page:hover {
          color: #b8bcc8;
        }

        .page.active {
          border: 1px solid #2a2d38;
          background: #1a1d29;
          color: white;
          box-shadow: unset;
        }

        .green-text {
          color: var(--primary-color);
        }

        @media only screen and (max-width: 1000px) {
          .profile-container {
            padding-bottom: 90px;
          }
        }
      `}</style>
    </>
  );
}

export default Profile;
