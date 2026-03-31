import { createResource, Show } from 'solid-js';
import { authedAPI, createNotification } from '../../util/api';
import Loader from '../Loader/loader';
import LineChart from './linechart';

function AdminDashboard(props) {
  const [stats, { mutate: mutateStats, refetch: refetchStats }] =
    createResource(fetchStats);

  async function fetchStats() {
    try {
      let stats = await authedAPI(`/admin/dashboard`, 'GET', null);

      if (stats.growth) {
        stats.growth = stats.growth.reverse();
      }

      return mutateStats(stats);
    } catch (e) {
      console.log(e);
      return mutateStats(null);
    }
  }

  return (
    <>
      <Show when={!stats.loading} fallback={<Loader />}>
        <div className="stats">
          <div className="stat">
            <p className="white align">
              $
              {(stats()?.profit?.currentDay || 0)?.toLocaleString(undefined, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </p>
            <p>PROFIT ON DAY</p>
          </div>

          <div className="stat">
            <p className="white align">
              $
              {(stats()?.profit?.currentWeek || 0)?.toLocaleString(undefined, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </p>
            <p>PROFIT ON WEEK</p>
          </div>

          <div className="stat">
            <p className="white align">
              $
              {(stats()?.profit?.currentMonth || 0)?.toLocaleString(undefined, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </p>
            <p>PROFIT ON MONTH</p>
          </div>

          <div className="stat green">
            <p className="white align">
              $
              {(stats()?.profit?.total || 0)?.toLocaleString(undefined, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </p>
            <p class="green">OVERALL PROFIT</p>
          </div>
        </div>
      </Show>

      <div class="bar" style={{ margin: '30px 0 10px 0' }} />

      <div className="banner">
        <p>GROWTH CHART</p>
        <div className="line" />
      </div>

      <div class="graph">
        <Show when={!stats.loading} fallback={<Loader />}>
          <LineChart data={stats()?.growth || []} />
        </Show>
      </div>

      <style jsx>{`
        .stats {
          display: flex;
          flex-wrap: wrap;
          gap: 16px;
        }

        .stat {
          display: flex;
          align-items: center;
          justify-content: center;
          flex-direction: column;
          gap: 10px;

          flex: 1 1 0;
          min-width: 220px;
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
        }

        .banner {
          outline: unset;
          border: unset;

          width: 100%;
          height: 50px;

          border-radius: 8px;
          background: transparent;

          padding: 0 20px;
          display: flex;
          align-items: center;
          gap: 12px;

          color: white;
          font-size: 20px;
          font-weight: 600;

          margin: 40px 0 24px 0;
        }

        .line {
          flex: 1;
          height: 1px;

          border-radius: 2525px;
          background: #2a2d38;
        }

        .graph {
          width: 100%;
          height: 280px;

          border-radius: 8px;
          background: #1f2229;
          border: 1px solid #2a2d38;
          padding: 20px;
        }
      `}</style>
    </>
  );
}

export default AdminDashboard;
