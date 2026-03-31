import { createSignal } from 'solid-js';
import { authedAPI, createNotification } from '../../util/api';
import AdminItemsCashier from '../Cashier/itemstxs';
import AdminCryptoCashier from '../Cashier/cryptotxs';
import { useSearchParams } from '@solidjs/router';

function AdminCashier(props) {
  const [params, setParams] = useSearchParams();
  const [username, setUsername] = createSignal('');

  const [worth, setWorth] = createSignal(3);
  const [amount, setAmount] = createSignal(1);

  return (
    <>
      <div className="content">
        {params.type === 'items' ? (
          <AdminItemsCashier />
        ) : (
          <AdminCryptoCashier />
        )}

        <div class="filters">
          <div class="search-wrapper">
            <input
              class="search"
              placeholder="SEARCH FOR USERS"
              value={username()}
              onInput={(e) => setUsername(e.target.value)}
            />
            <button
              class="search-button"
              onClick={() => setParams({ search: username() })}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="19"
                height="19"
                viewBox="0 0 19 19"
                fill="none"
              >
                <path
                  d="M16.2987 17.8313L16.2988 17.8314C16.5039 18.0371 16.7798 18.15 17.0732 18.15C17.3511 18.15 17.6162 18.0476 17.818 17.8601C18.2484 17.4602 18.2624 16.7948 17.8478 16.3785L17.7415 16.4843L17.8478 16.3785L13.7547 12.2684C14.7979 11.0227 15.3686 9.47437 15.3686 7.86374C15.3686 3.99137 12.1072 0.85 8.10932 0.85C4.11147 0.85 0.85 3.99137 0.85 7.86374C0.85 11.7361 4.11147 14.8775 8.10932 14.8775C9.56844 14.8775 10.9619 14.4644 12.163 13.6786L16.2987 17.8313ZM8.10932 2.94054C10.929 2.94054 13.214 5.15409 13.214 7.86374C13.214 10.5734 10.929 12.7869 8.10932 12.7869C5.28964 12.7869 3.00461 10.5734 3.00461 7.86374C3.00461 5.15409 5.28964 2.94054 8.10932 2.94054Z"
                  fill="#7e8495"
                  stroke="#7e8495"
                  stroke-width="0.3"
                />
              </svg>
            </button>
          </div>
        </div>
      </div>

      <style jsx>{`
        .table {
          display: flex;
          flex-direction: column;
          margin-bottom: 20px;
        }

        .table-header,
        .table-data {
          display: flex;
          justify-content: space-between;
        }

        .table-header {
          margin: 0 0 20px 0;
        }

        .table-data {
          height: 55px;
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
          gap: 8px;
          flex: 1 1 0;
        }

        .table-column:nth-of-type(4n) {
          justify-content: flex-end;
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
          font-size: 14px;
          font-weight: 600;

          cursor: pointer;
          transition: all 0.2s ease;
        }

        .view:hover {
          color: #ff8c32;
        }

        .content {
          display: flex;
          gap: 40px;
        }

        .filters {
          width: 100%;
          max-width: 320px;
          gap: 12px;

          display: flex;
          flex-direction: column;
        }

        .search-wrapper {
          width: 100%;
          height: 52px;

          display: flex;

          border-radius: 8px;
          background: #1f2229;
          border: 1px solid #2a2d38;
          overflow: hidden;
          transition: all 0.2s ease;
        }

        .search-wrapper:focus-within {
          border-color: #ff8c32;
        }

        .search {
          width: 100%;
          height: 100%;

          background: unset;
          border: unset;
          outline: unset;

          color: white;
          font-family: 'Montserrat', sans-serif;
          font-size: 14px;
          font-weight: 600;

          padding: 0 16px;
        }

        .search::placeholder {
          color: #7e8495;
          font-family: 'Montserrat', sans-serif;
          font-size: 14px;
          font-weight: 500;
        }

        .search-button {
          height: 100%;
          min-width: 52px;

          outline: unset;
          border: unset;
          border-left: 1px solid #2a2d38;

          background: #191c25;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .search-button:hover {
          background: #1f2229;
        }

        .search-button svg path {
          transition: fill 0.2s ease;
        }

        .search-button:hover svg path {
          fill: #ff8c32;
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

        .generate {
          width: 100%;
          height: 42px;
          background: #ff8c32;
          color: #fff;
          border: none;
          border-radius: 8px;
          cursor: pointer;

          font-family: 'Montserrat', sans-serif;
          font-weight: 600;
          font-size: 14px;
          transition: all 0.2s ease;
        }

        .generate:hover {
          background: #ff9d4d;
        }

        .dropdown-container {
          width: 100%;
          height: 42px;
          background: #1f2229;
          border: 1px solid #2a2d38;
          border-radius: 8px;

          font-family: 'Montserrat', sans-serif;
          font-weight: 600;
          font-size: 14px;
          color: #c0c3cc;

          display: flex;
          align-items: center;
          gap: 4px;

          padding: 0 12px;
          transition: all 0.2s ease;
        }

        .dropdown-container:focus-within {
          border-color: #ff8c32;
        }

        .dropdown {
          width: 100%;
          height: 100%;

          background: unset;
          border: unset;
          outline: unset;

          font-family: 'Montserrat', sans-serif;
          font-size: 14px;
          font-weight: 600;
          color: white;
        }

        .dropdown option {
          font-family: 'Montserrat', sans-serif;
          font-size: 14px;
          font-weight: 600;
          background: #191c25;
          color: white;
        }

        option {
          background: #191c25;
        }
      `}</style>
    </>
  );
}

export default AdminCashier;
