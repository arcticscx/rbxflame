import { createResource, createSignal, For, Show } from 'solid-js';
import { authedAPI, createNotification } from '../../util/api';
import Loader from '../Loader/loader';
import { useSearchParams } from '@solidjs/router';
import Pagination from '../Pagination/pagination';

function AdminTaxLog(props) {
  let loadedPages = new Set();
  const [total, setTotal] = createSignal(1);
  const [page, setPage] = createSignal(1);
  const [isLoading, setIsLoading] = createSignal(true);
  const [selectedDate, setSelectedDate] = createSignal(
    new Date().toISOString().split('T')[0]
  );

  const [params, setParams] = useSearchParams();
  const [taxLogs, setTaxLogs] = createSignal([], { equals: false });
  const [availableDates, setAvailableDates] = createSignal([]);
  const [stats, setStats] = createSignal(null);

  const [taxLogResource, { mutate: mutateTaxLogs, refetch: refetchTaxLogs }] =
    createResource(fetchTaxLogs);

  createResource(fetchAvailableDates);

  async function fetchAvailableDates() {
    try {
      const res = await authedAPI('/admin/taxlog/dates', 'GET', null);
      if (res.success) {
        setAvailableDates(res.dates);
      }
    } catch (e) {
      console.error(e);
    }
  }

  async function fetchTaxLogs() {
    try {
      setIsLoading(true);
      const res = await authedAPI(
        `/admin/taxlog?date=${selectedDate()}&page=1&limit=50`,
        'GET',
        null
      );

      if (res.success) {
        setTaxLogs({ 1: res.taxLogs });
        setTotal(res.total);
        setStats({
          totalTaxValue: res.totalTaxValue,
          sourceBreakdown: res.sourceBreakdown,
          totalPages: res.totalPages,
        });
        loadedPages.clear();
        loadedPages.add(1);
        setPage(1);
      }

      setIsLoading(false);
      return mutateTaxLogs(res);
    } catch (e) {
      console.error(e);
      setIsLoading(false);
      return mutateTaxLogs(null);
    }
  }

  function addTaxLogPage(data) {
    setTaxLogs((prev) => {
      const updated = { ...prev };
      updated[data.page] = data.taxLogs;
      return updated;
    });
  }

  async function loadPage() {
    if (loadedPages.has(page())) return;

    try {
      setIsLoading(true);
      const res = await authedAPI(
        `/admin/taxlog?date=${selectedDate()}&page=${page()}&limit=50`,
        'GET',
        null
      );

      if (res.success) {
        addTaxLogPage(res);
        loadedPages.add(page());
      }

      setIsLoading(false);
    } catch (e) {
      console.error(e);
      setIsLoading(false);
    }
  }

  async function exportCSV() {
    try {
      const getJWT = () => {
        return (
          document.cookie
            .split('; ')
            .find((row) => row.startsWith('jwt='))
            ?.split('=')[1] || ''
        );
      };

      const res = await fetch(
        `${import.meta.env.VITE_SERVER_URL}/admin/taxlog/export?date=${selectedDate()}`,
        {
          method: 'GET',
          headers: {
            Authorization: getJWT(),
          },
        }
      );

      if (res.ok) {
        const blob = await res.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `taxlog_${selectedDate()}.csv`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
        createNotification('success', 'CSV exported successfully');
      } else {
        createNotification('error', 'Failed to export CSV');
      }
    } catch (e) {
      console.error(e);
      createNotification('error', 'Failed to export CSV');
    }
  }

  function formatValue(value) {
    if (!value) return '0';
    return parseFloat(value).toLocaleString(undefined, {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    });
  }

  function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleString();
  }

  return (
    <>
      <div class="taxlog-wrapper">
        <div class="controls">
          <div class="date-selector">
            <label>Select Date:</label>
            <select
              value={selectedDate()}
              onChange={(e) => {
                setSelectedDate(e.target.value);
                refetchTaxLogs();
              }}
            >
              <For each={availableDates()}>
                {(dateInfo) => (
                  <option value={dateInfo.date}>
                    {dateInfo.date} ({dateInfo.count} items -{' '}
                    {formatValue(dateInfo.totalValue)} value)
                  </option>
                )}
              </For>
            </select>
          </div>

          <button class="export-btn" onClick={exportCSV}>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            Export CSV
          </button>
        </div>

        <Show when={stats()}>
          <div class="stats-summary">
            <div class="stat-card">
              <p class="stat-label">Total Tax Value</p>
              <div class="stat-value">
                <img src="/assets/icons/coin.svg" height="20" alt="" />
                <span>{formatValue(stats()?.totalTaxValue)}</span>
              </div>
            </div>

            <For each={stats()?.sourceBreakdown || []}>
              {(source) => (
                <div class="stat-card">
                  <p class="stat-label">{source.source}</p>
                  <div class="stat-value">
                    <img src="/assets/icons/coin.svg" height="16" alt="" />
                    <span>{formatValue(source.totalValue)}</span>
                    <span class="count">({source.count} items)</span>
                  </div>
                </div>
              )}
            </For>
          </div>
        </Show>

        <div className="table-header">
          <div className="table-column">
            <p>ID</p>
          </div>

          <div className="table-column">
            <p>ITEM NAME</p>
          </div>

          <div className="table-column">
            <p>VALUE</p>
          </div>

          <div className="table-column">
            <p>SOURCE</p>
          </div>

          <div className="table-column">
            <p>GAME</p>
          </div>

          <div className="table-column">
            <p>DATE/TIME</p>
          </div>
        </div>

        <Show when={!isLoading()} fallback={<Loader />}>
          <div class="table">
            <For each={taxLogs()[page()] || []}>
              {(log) => (
                <div className="table-data">
                  <div className="table-column">
                    <p>#{log.id}</p>
                  </div>

                  <div className="table-column item-info">
                    <Show when={log.image_url}>
                      <img
                        src={log.image_url}
                        alt={log.itemName}
                        class="item-img"
                      />
                    </Show>
                    <p>{log.itemName || 'N/A'}</p>
                  </div>

                  <div className="table-column">
                    <img
                      src="/assets/icons/coin.svg"
                      height="15"
                      width="16"
                      alt=""
                    />
                    <p className="white">{formatValue(log.value)}</p>
                  </div>

                  <div className="table-column">
                    <span
                      class={`source-badge ${log.source.toLowerCase().replace(' ', '-')}`}
                    >
                      {log.source}
                    </span>
                  </div>

                  <div className="table-column">
                    <p>{log.game || 'N/A'}</p>
                  </div>

                  <div className="table-column">
                    <p class="timestamp">{formatDate(log.createdAt)}</p>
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
          total={stats()?.totalPages || 1}
          setPage={setPage}
          setParams={setParams}
        />
      </div>

      <style jsx>{`
        .taxlog-wrapper {
          width: 100%;
          display: flex;
          flex-direction: column;
          gap: 20px;
        }

        .controls {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          flex-wrap: wrap;
        }

        .date-selector {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .date-selector label {
          color: #fff;
          font-size: 14px;
          font-weight: 600;
        }

        .date-selector select {
          background: #1f2229;
          border: 1px solid #2a2d38;
          border-radius: 6px;
          padding: 10px 16px;
          color: #fff;
          font-size: 14px;
          font-weight: 500;
          min-width: 400px;
          cursor: pointer;
        }

        .date-selector select:hover {
          border-color: #34373e;
        }

        .export-btn {
          display: flex;
          align-items: center;
          gap: 8px;
          background: #05b427;
          color: #fff;
          border: none;
          border-radius: 6px;
          padding: 10px 20px;
          cursor: pointer;
          font-size: 14px;
          font-weight: 600;
          transition: all 0.2s ease;
        }

        .export-btn:hover {
          background: #06c92b;
          transform: translateY(-1px);
        }

        .stats-summary {
          display: flex;
          gap: 16px;
          flex-wrap: wrap;
        }

        .stat-card {
          flex: 1;
          min-width: 180px;
          background: #1f2229;
          border: 1px solid #2a2d38;
          border-radius: 8px;
          padding: 16px;
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .stat-label {
          color: #7e8495;
          font-size: 12px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }

        .stat-value {
          display: flex;
          align-items: center;
          gap: 8px;
          color: #fff;
          font-size: 18px;
          font-weight: 700;
        }

        .stat-value .count {
          color: #7e8495;
          font-size: 12px;
          font-weight: 500;
        }

        .table-header {
          display: grid;
          grid-template-columns: 80px 2fr 1fr 1fr 1fr 1.5fr;
          gap: 16px;
          padding: 16px 20px;
          background: #1f2229;
          border: 1px solid #2a2d38;
          border-radius: 8px;
        }

        .table-column {
          display: flex;
          align-items: center;
          gap: 6px;
        }

        .table-column p {
          color: #7e8495;
          font-size: 12px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }

        .table {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .table-data {
          display: grid;
          grid-template-columns: 80px 2fr 1fr 1fr 1fr 1.5fr;
          gap: 16px;
          padding: 16px 20px;
          background: #1f2229;
          border: 1px solid #2a2d38;
          border-radius: 8px;
          transition: all 0.2s ease;
        }

        .table-data:hover {
          border-color: #34373e;
          background: #23262e;
        }

        .table-data .table-column p {
          color: #fff;
          font-size: 14px;
          font-weight: 500;
          text-transform: none;
        }

        .table-data .table-column p.white {
          font-weight: 600;
        }

        .item-info {
          gap: 10px;
        }

        .item-img {
          width: 32px;
          height: 32px;
          object-fit: contain;
          border-radius: 4px;
          background: rgba(255, 255, 255, 0.05);
        }

        .source-badge {
          padding: 4px 12px;
          border-radius: 4px;
          font-size: 11px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }

        .source-badge.coinflip {
          background: rgba(255, 193, 7, 0.15);
          color: #ffc107;
        }

        .source-badge.coinflip_coins {
          background: rgba(26, 96, 231, 0.15);
          color: #1a60e7;
        }

        .source-badge.marketplace-sale {
          background: rgba(5, 180, 39, 0.15);
          color: #05b427;
        }

        .source-badge.jackpot {
          background: rgba(240, 91, 26, 0.15);
          color: #f05b1a;
        }

        .timestamp {
          color: #7e8495 !important;
          font-size: 12px !important;
        }
      `}</style>
    </>
  );
}

export default AdminTaxLog;
