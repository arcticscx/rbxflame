import { createResource, createSignal, For, Show } from 'solid-js';
import { authedAPI, createNotification } from '../../util/api';
import Loader from '../Loader/loader';
import { useSearchParams } from '@solidjs/router';
import Pagination from '../Pagination/pagination';

function AdminStatsbook(props) {
  let loadedPages = new Set();
  const [total, setTotal] = createSignal(1);
  const [page, setPage] = createSignal(1);
  const [isLoading, setIsLoading] = createSignal(true);

  const [params, setParams] = useSearchParams();
  const [stats, setStats] = createSignal([], { equals: false });
  const [statsbook, { mutate: mutateStats, refetch: refetchStats }] =
    createResource(fetchStats);

  async function fetchStats() {
    try {
      let statsbookRes = await authedAPI(
        `/admin/statsbook?page=${params.page || 1}`,
        'GET',
        null
      );
      if (statsbookRes.error && statsbookRes.error === '2FA_REQUIRED') {
        return mutateStats({ mfa: true });
      }

      setPage(+params?.page || 1);
      setTotal(statsbookRes?.pages);
      addStatsPage(statsbookRes.data);
      setIsLoading(false);
      return mutateStats(statsbookRes);
    } catch (e) {
      console.log(e);
      return mutateStats(null);
    }
  }

  function addStatsPage(data) {
    return setStats((stats) => {
      stats[page()] = data;
      return stats;
    });
  }

  async function loadPage() {
    if (isLoading()) return;
    setIsLoading(true);
    setParams({ page: page() });

    let moreData = await authedAPI(
      `/admin/statsbook?page=${page()}`,
      'GET',
      null
    );
    if (!moreData) return setIsLoading(false);

    addStatsPage(moreData.data);
    setTotal(moreData.pages);
    loadedPages.add(page());

    setIsLoading(false);
  }

  function getColor(amount) {
    if (amount === 0) return '';
    if (amount > 0) return 'green';
    return 'red';
  }
  return (
    <>
      <div class="statsbook-wrapper">
        <div className="table-header">
          <div className="table-column">
            <p>DATE</p>
          </div>

          <div className="table-column">
            <p>NPC</p>
          </div>

          <div className="table-column">
            <p>TOTAL TAX</p>
          </div>

          <div class="gap"></div>

          <div className="table-column">
            <p>CRYPTO</p>
          </div>

          <div className="table-column">
            <p>CC</p>
          </div>
        </div>

        <Show when={!statsbook.loading} fallback={<Loader />}>
          <div class="table">
            <For each={stats()[page()] || []}>
              {(stat, index) => (
                <div className="table-data">
                  <div className="table-column">
                    <p>{stat?.date}</p>
                  </div>

                  <div className="table-column">
                    <p>{stat?.npc}</p>
                  </div>

                  <div className="table-column">
                    <img
                      src="/assets/icons/coin.svg"
                      height="15"
                      width="16"
                      alt=""
                    />
                    <div class="tax-cell">
                      <p className="white">
                        {(stat?.totalTax || 0)?.toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </p>

                      <Show
                        when={
                          stat?.taxByGame &&
                          Object.values(stat.taxByGame).some(
                            (v) => (v || 0) > 0
                          )
                        }
                      >
                        <div class="tax-breakdown">
                          <For
                            each={Object.entries(stat.taxByGame)
                              .filter(([, v]) => (v || 0) > 0)
                              .sort((a, b) => b[1] - a[1])}
                          >
                            {([game, value], idx) => (
                              <span class="tax-breakdown-item">
                                {game.toUpperCase()}:{' '}
                                {Number(value || 0).toFixed(2)}
                                <Show
                                  when={
                                    idx() <
                                    Object.entries(stat.taxByGame).filter(
                                      ([, v]) => (v || 0) > 0
                                    ).length -
                                      1
                                  }
                                >
                                  <span class="tax-breakdown-sep">|</span>
                                </Show>
                              </span>
                            )}
                          </For>
                        </div>
                      </Show>
                    </div>
                  </div>

                  <div class="gap"></div>

                  <div className="table-column">
                    <img
                      src="/assets/icons/coin.svg"
                      height="15"
                      width="16"
                      alt=""
                    />
                    <p className="white">
                      $
                      {(stat?.cryptoDeposits || 0)?.toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </p>{' '}
                    /{' '}
                    <p className="red">
                      $
                      {(stat?.cryptoWithdraws || 0)?.toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </p>
                  </div>

                  <div className="table-column">
                    <img
                      src="/assets/icons/coin.svg"
                      height="15"
                      width="16"
                      alt=""
                    />
                    <p className="white">
                      $
                      {(stat?.cardDeposits || 0)?.toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </p>
                  </div>
                </div>
              )}
            </For>
          </div>

          <Pagination
            isLoading={isLoading()}
            loadedPages={loadedPages}
            loadPage={loadPage}
            page={page()}
            total={total()}
            setPage={setPage}
            setParams={setParams}
          />
        </Show>
      </div>

      <style jsx>{`
        .statsbook-wrapper {
          display: flex;
          flex-direction: column;
        }

        .table {
          display: flex;
          flex-direction: column;
          gap: 8px;
          margin-bottom: 24px;
        }

        .table-header,
        .table-data {
          display: flex;
          justify-content: space-between;
        }

        .red {
          color: #e74c3c;
          margin-right: 10px;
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
        }

        .tax-cell {
          display: flex;
          flex-direction: column;
          gap: 2px;
        }

        .tax-breakdown {
          font-size: 11px;
          font-weight: 600;
          color: #7e8495;
          line-height: 1.1;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          max-width: 240px;
        }

        .tax-breakdown-sep {
          margin: 0 6px;
          color: #34373e;
        }

        .table-column:nth-of-type(4n) {
          justify-content: flex-end;
        }

        .table-header {
          margin: 0 0 16px 0;
        }

        .table-header p {
          background: #1f2229;
          border: 1px solid #2a2d38;
          height: 32px;
          line-height: 30px;
          padding: 0 16px;
          border-radius: 6px;

          color: #7e8495;
          font-size: 12px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }

        .gap {
          margin-right: 10%;
        }
      `}</style>
    </>
  );
}

export default AdminStatsbook;
