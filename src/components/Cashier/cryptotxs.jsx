import { createResource, createSignal, For, Show } from 'solid-js';
import { authedAPI, createNotification } from '../../util/api';
import Loader from '../Loader/loader';
import Avatar from '../Level/avatar';
import { useSearchParams } from '@solidjs/router';
import Pagination from '../Pagination/pagination';
import { addPage } from '../../util/pagination';
import { formatNumber } from '../../util/numbers';

function AdminCryptoCashier(props) {
  let loadedPages = new Set();
  const [total, setTotal] = createSignal(1);
  const [page, setPage] = createSignal(1);
  const [isLoading, setIsLoading] = createSignal(true);

  const [username, setUsername] = createSignal('');
  const [transactions, setTransactions] = createSignal([], { equals: false });

  const [params, setParams] = useSearchParams();
  const [
    txsResource,
    { mutate: mutateTransactions, refetch: refetchTransactions },
  ] = createResource(() => params?.search || '', fetchCryptoTransactions);

  async function fetchCryptoTransactions(search) {
    try {
      setUsername(search);
      setPage(+params?.page || 1);
      let txRes = await authedAPI(
        `/admin/cashier/crypto?sortBy=robuxAmount&sortOrder=DESC&page=${page()}${
          params?.search ? `&search=${params?.search}` : ''
        }`,
        'GET',
        null
      );

      setTotal(txRes.pages);
      setIsLoading(false);
      addPage(txRes?.data, page(), setTransactions);
      return mutateTransactions(txRes);
    } catch (e) {
      console.log(e);
      return mutateTransactions(null);
    }
  }

  async function loadPage() {
    if (isLoading()) return;
    setIsLoading(true);
    setParams({ page: page() });

    let moreData = await authedAPI(
      `/admin/cashier/crypto?sortBy=robuxAmount&sortOrder=DESC&page${page()}${
        params?.search ? `&search=${params?.search}` : ''
      }`,
      'GET',
      null
    );
    if (!moreData) return setIsLoading(false);

    addPage(moreData.data, page(), setTransactions);
    setTotal(moreData.pages);
    loadedPages.add(page());

    setIsLoading(false);
  }

  async function approveTX(tx) {
    let res = await authedAPI(
      `/admin/cashier/crypto/accept/${tx.id}`,
      'POST',
      null,
      true
    );

    if (res?.success) {
      createNotification(
        'success',
        `Successfully approved the crypto transaction.`
      );
      let newTxs = transactions();
      let index = newTxs[params.page || 1].findIndex((t) => t.id === tx.id);

      newTxs[params.page || 1] = [
        ...newTxs[params.page || 1].slice(0, index),
        ...newTxs[params.page || 1].slice(index + 1),
      ];

      setTransactions(newTxs);
    }
  }

  async function denyTX(tx) {
    let res = await authedAPI(
      `/admin/cashier/crypto/deny/${tx.id}`,
      'POST',
      null,
      true
    );

    if (res?.success) {
      createNotification('success', `Successfully cancelled the transaction.`);
      let newTxs = transactions();
      let index = newTxs[params.page || 1].findIndex((t) => t.id === tx.id);

      newTxs[params.page || 1] = [
        ...newTxs[params.page || 1].slice(0, index),
        ...newTxs[params.page || 1].slice(index + 1),
      ];

      setTransactions(newTxs);
    }
  }

  return (
    <>
      <div className="users-wrapper">
        <div className="table-header">
          <div className="table-column">
            <p>USERNAME</p>
          </div>

          <div className="table-column">
            <p>METHOD</p>
          </div>

          <div className="table-column">
            <p>AMOUNT</p>
          </div>

          <div className="table-column">
            <p>OPTION</p>
          </div>
        </div>

        <Show when={!txsResource.loading} fallback={<Loader />}>
          <div className="table">
            <For each={transactions()[page()]}>
              {(tx, index) => (
                <div className="table-data">
                  <div className="table-column">
                    <Avatar id={tx?.userId} xp={tx.xp} height="30" />
                    <p className="white" id="username">
                      {tx?.username || 'Anonymous'}
                    </p>
                  </div>
                  <div className="table-column">
                    <p>
                      <span class="gold">{tx?.currency}</span> {tx?.chain}
                    </p>
                  </div>
                  <div className="table-column">
                    <img
                      src="/assets/icons/coin.svg"
                      height="15"
                      width="16"
                      alt=""
                    />
                    <p className="white">{formatNumber(tx?.robuxAmount)}</p>
                    <p>
                      <span class="gold">$</span> {formatNumber(tx?.fiatAmount)}
                    </p>
                  </div>
                  <div className="table-column">
                    <button
                      className="approve"
                      onClick={async () => approveTX(tx)}
                    >
                      APPROVE
                    </button>

                    <button className="remove" onClick={async () => denyTX(tx)}>
                      DENY
                    </button>
                  </div>
                </div>
              )}
            </For>
          </div>
        </Show>

        <Pagination
          isLoading={isLoading()}
          loadedPages={loadedPages}
          loadPage={loadPage}
          page={page()}
          total={total()}
          setPage={setPage}
          setParams={setParams}
        />
      </div>

      <style jsx>{`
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

        .table-header {
          margin: 0 0 16px 0;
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

        .table-column:nth-of-type(4n) {
          justify-content: flex-end;
        }

        .table-column #username {
          margin-right: 10px;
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

        .view {
          background: unset;
          outline: unset;
          border: unset;

          display: flex;
          align-items: center;
          gap: 6px;

          color: #7e8495;
          font-family: 'Montserrat', sans-serif;
          font-size: 13px;
          font-weight: 600;

          cursor: pointer;
          transition: all 0.2s ease;
        }

        .view:hover {
          color: #ff8c32;
        }

        .users-wrapper {
          width: 100%;
        }

        .approve {
          outline: unset;
          border: unset;

          border-radius: 6px;
          background: #05b427;

          color: #fff;
          font-family: 'Montserrat', sans-serif;
          font-size: 13px;
          font-weight: 600;

          min-width: 90px;
          height: 38px;

          cursor: pointer;
          transition: all 0.2s ease;
        }

        .approve:hover {
          background: #06c82b;
        }

        .remove {
          outline: unset;
          border: unset;

          border-radius: 6px;
          background: #e74c3c;

          color: #fff;
          font-family: 'Montserrat', sans-serif;
          font-size: 13px;
          font-weight: 600;

          min-width: 90px;
          height: 38px;

          cursor: pointer;
          transition: all 0.2s ease;
        }

        .remove:hover {
          background: #ec6555;
        }

        .white {
          color: #fff;
        }

        .gold {
          color: #ff8c32;
        }
      `}</style>
    </>
  );
}

export default AdminCryptoCashier;
