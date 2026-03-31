import { A, useSearchParams } from '@solidjs/router';
import { createResource, createSignal, For, Show } from 'solid-js';
import { authedAPI } from '../../util/api';
import Loader from '../Loader/loader';
import NumberPrefix from '../Transactions/prefix';
import Pagination from '../Pagination/pagination';

function History(props) {
  let loadedPages = new Set();
  const [total, setTotal] = createSignal(1);
  const [page, setPage] = createSignal(1);

  const [searchParams, setSearchParams] = useSearchParams();
  const [bets, setBets] = createSignal([], { equals: false });
  const [historyData, { mutate: mutateHistory }] = createResource(
    () => searchParams.filter || '',
    fetchHistory
  );
  const [isLoading, setIsLoading] = createSignal(true);

  async function fetchHistory() {
    try {
      setPage(+searchParams?.page || 1);
      let historyRes = await authedAPI(
        `/user/bets?page=${page()}${queryParams()}`,
        'GET',
        null
      );

      setIsLoading(false);
      setTotal(historyRes?.pages);
      addPage(historyRes?.data);
      return mutateHistory(historyRes);
    } catch (e) {
      console.log(e);
      setIsLoading(false);
      return mutateHistory(null);
    }
  }

  function isActive(filter) {
    if (filter === '')
      return !searchParams?.filter || searchParams?.filter === filter;

    return searchParams?.filter === filter;
  }

  function queryParams() {
    let params = '';

    switch (searchParams?.filter || '') {
      case 'cases':
        params += `&games=case`;
        break;
      case 'battles':
        params += `&games=battle`;
        break;
      default:
        if (!searchParams?.filter) return params;
        params += `&games=${searchParams?.filter}`;
        break;
    }

    return params;
  }

  function addPage(data) {
    return setBets((bets) => {
      bets[page()] = data;
      return bets;
    });
  }

  async function loadPage() {
    if (isLoading()) return;
    setIsLoading(true);
    setSearchParams({ page: page() });

    let moreData = await authedAPI(
      `/user/bets?page=${page()}${queryParams()}`,
      'GET',
      null
    );
    if (!moreData) return setIsLoading(false);

    addPage(moreData.data);
    setTotal(moreData.pages);
    loadedPages.add(page());

    setIsLoading(false);
  }

  return (
    <>
      <div class="historycontainer fadein">
        <Show
          when={!historyData.loading}
          fallback={<Loader />}
          style={{ margin: '25px 0 20px 0' }}
        >
          <>
            <div class="table">
              <div class="table-header">
                <div class="table-column">
                  <p>GAME</p>
                </div>

                <div class="table-column">
                  <p>DATE</p>
                </div>

                <div class="table-column">
                  <p>WAGER</p>
                </div>

                <div class="table-column">
                  <p>WINNINGS</p>
                </div>
              </div>

              <For each={bets()[page()]}>
                {(bet, index) => (
                  <div class="table-data">
                    <div class="table-column">
                      <p class="white bold">
                        {bet?.type?.toUpperCase() || bet?.game}
                      </p>
                    </div>

                    <div class="table-column">
                      <p>
                        {new Date(bet?.createdAt || 0)?.toLocaleString([], {
                          year: 'numeric',
                          month: 'numeric',
                          day: 'numeric',
                          hour: 'numeric',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>

                    <div class="table-column">
                      <img
                        src="/assets/icons/coin.svg"
                        height="17"
                        width="17"
                        alt="coin icon"
                      />
                      <p class="white bold">
                        {Math.abs(bet?.amount || 0)?.toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </p>
                    </div>

                    <div class="table-column">
                      <img
                        src="/assets/icons/coin.svg"
                        height="17"
                        width="17"
                        alt="coin icon"
                      />
                      <p
                        class="bold"
                        classList={{
                          'profit-green': bet?.winnings > 0,
                          'profit-red': bet?.winnings < 0,
                          white: bet?.winnings === 0,
                        }}
                      >
                        {bet?.winnings > 0 ? '+' : ''}
                        {bet?.winnings?.toLocaleString(undefined, {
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
              setParams={setSearchParams}
            />
          </>
        </Show>
      </div>

      <style jsx>{`
        .historycontainer {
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
          background: #191c25;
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
          background: #1f2229;
          border-color: #34373e;
          color: #ffffff;
        }

        .tabs {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .tab {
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

        .tab:hover {
          color: #b8bcc8;
        }

        .tab.active {
          border: 1px solid #2a2d38;
          background: #191c25;
          color: white;
          box-shadow: unset;
        }

        .table-header,
        .table {
          margin-bottom: 20px;
        }

        .table-header,
        .table-data {
          display: flex;
          justify-content: space-between;
        }

        .table-data {
          height: 55px;
          background: #1f2229;
          padding: 0 20px;
          border-radius: 5px;
          margin-bottom: 4px;

          display: flex;
          align-items: center;

          color: #737985;
          font-size: 14px;
          font-weight: 600;
          transition: all 0.2s;
        }

        .table-data:hover {
          background: #24272f;
        }

        .table-column {
          display: flex;
          align-items: center;
          gap: 8px;
          flex: 1 1 0;
          text-transform: uppercase;
        }

        .table-column:nth-of-type(4n),
        .table-column:nth-of-type(5n) {
          justify-content: flex-end;
        }

        .table-header p {
          background: #191c25;
          height: 25px;
          line-height: 25px;
          padding: 0 15px;
          border-radius: 5px;
          border: 1px solid #2a2d38;

          color: #fff;
          font-size: 12px;
          font-weight: 700;
          text-transform: uppercase;
        }

        .verify {
          outline: unset;
          border: unset;

          width: 70px;
          height: 25px;

          padding: unset;
          margin: unset;

          border-radius: 5px;
          background: linear-gradient(
            90deg,
            var(--primary-color) 0%,
            var(--secondary-color) 100%
          );
          position: relative;

          color: #fff;
          font-family: 'Montserrat', sans-serif;
          font-size: 12px;
          font-weight: 700;

          cursor: pointer;
          transition: all 0.2s;
        }

        .verify:hover {
          transform: translateY(-1px);
          box-shadow: 0 4px 8px rgba(var(--primary-color-rgb), 0.3);
        }

        .verify:active {
          transform: translateY(0);
        }

        .green {
          color: var(--primary-color);
        }

        .profit-green {
          color: #22c55e !important;
        }

        .profit-red {
          color: #ef4444 !important;
        }

        @media only screen and (max-width: 1000px) {
          .historycontainer {
            padding-bottom: 90px;
          }
        }
      `}</style>
    </>
  );
}

export default History;
