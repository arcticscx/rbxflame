import { A, Outlet, useLocation, useSearchParams } from '@solidjs/router';
import { useUser } from '../contexts/usercontextprovider';

const URL_TO_PAGE = {
  '/admin': 'DASHBOARD',
  '/admin/users': 'USERS',
  '/admin/user': 'USERS',
  '/admin/filter': 'FILTER',
  '/admin/cashier': 'CASHIER',
  '/admin/statsbook': 'STATSBOOK',
  '/admin/settings': 'SETTINGS',
  '/admin/deposit-bots': 'DEPOSIT BOTS',
  '/admin/withdrawal-bots': 'WITHDRAWAL BOTS',
  '/admin/deposit-management': 'DEPOSITS SYSTEM',
  '/admin/authorized-users': 'AUTHORIZED USERS',
  '/admin/holder-bots': 'HOLDER BOTS',
  '/admin/withdrawals': 'WITHDRAWALS',
  '/admin/inventory-audit': 'INVENTORY AUDIT',
  '/admin/race-manager': 'RACE MANAGER',
};

function Admin(props) {
  const location = useLocation();
  const [user] = useUser();
  const [params, setParams] = useSearchParams();

  return (
    <>
      <div class="admin-container fadein">
        <div class="user-info">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="19"
            viewBox="0 0 16 19"
            fill="none"
          >
            <path
              d="M7.99971 0.104492C5.35299 0.104492 3.19971 2.25777 3.19971 4.90449C3.19971 7.55121 5.35299 9.70449 7.99971 9.70449C10.6464 9.70449 12.7997 7.55121 12.7997 4.90449C12.7997 2.25777 10.6464 0.104492 7.99971 0.104492Z"
              fill="#FFF"
            />
            <path
              d="M13.9721 12.8403C12.658 11.506 10.9159 10.7712 9.06667 10.7712H6.93333C5.08416 10.7712 3.34201 11.506 2.02788 12.8403C0.720178 14.1681 0 15.9208 0 17.7756C0 18.0702 0.238791 18.309 0.533333 18.309H15.4667C15.7612 18.309 16 18.0702 16 17.7756C16 15.9208 15.2798 14.1681 13.9721 12.8403Z"
              fill="#FFF"
            />
          </svg>

          <p>
            ADMIN USER - &nbsp;<span class="blue id">ACCOUNT ID</span>
            &nbsp;<span class="id gray">{user()?.id}</span>
          </p>

          <div class="pages-container">
            {URL_TO_PAGE[location?.pathname] === 'CASHIER' && (
              <div
                className="pages bevel-light"
                onClick={(e) => e.currentTarget.classList.toggle('active')}
              >
                <p>{params?.type || 'CRYPTO'}</p>

                <div
                  className="pages-dropdown"
                  onClick={(e) => e.stopPropagation()}
                >
                  <p onClick={() => setParams({ type: 'crypto' })}>CRYPTO</p>
                  <p onClick={() => setParams({ type: 'items' })}>ITEMS</p>
                </div>
              </div>
            )}

            <div
              class="pages bevel-light"
              onClick={(e) => e.currentTarget.classList.toggle('active')}
            >
              <p>{URL_TO_PAGE[location?.pathname]}</p>

              <div class="pages-dropdown" onClick={(e) => e.stopPropagation()}>
                <A href="/admin/inventory-audit" class="admin-link">
                  INVENTORY AUDIT
                </A>
                <A href="/admin/authorized-users" class="admin-link">
                  AUTHORIZED USERS
                </A>
                <A href="/admin/deposit-management" class="admin-link">
                  DEPOSIT SYSTEM
                </A>
                <A href="/admin/withdrawal-bots" class="admin-link">
                  WITHDRAWAL BOTS
                </A>
                <A href="/admin/deposit-bots" class="admin-link">
                  DEPOSIT BOTS
                </A>
                <A href="/admin/holder-bots" class="admin-link">
                  HOLDER BOTS
                </A>
                <A href="/admin/race-manager" class="admin-link">
                  RACE MANAGER
                </A>
                <A href="/admin/withdrawals" class="admin-link">
                  WITHDRAWALS
                </A>
                <A href="/admin" class="admin-link">
                  DASHBOARD
                </A>
                <A href="/admin/statsbook" class="admin-link">
                  STATSBOOK
                </A>
                <A href="/admin/cashier" class="admin-link">
                  CASHIER
                </A>
                <A href="/admin/settings" class="admin-link">
                  SETTINGS
                </A>
                <A href="/admin/filter" class="admin-link">
                  FILTER
                </A>
                <A href="/admin/users" class="admin-link">
                  USERS
                </A>
              </div>
            </div>
          </div>
        </div>

        <div className="bar" style={{ margin: '25px 0 30px 0' }} />

        <Outlet />
      </div>

      <style jsx>{`
        .admin-container {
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
          margin: 25px 0 30px 0;
        }

        .user-info {
          display: flex;
          gap: 12px;
          align-items: center;

          color: #fff;
          font-size: 18px;
          font-weight: 600;
        }

        .pages-container {
          margin-left: auto;
          display: flex;
          gap: 12px;
        }

        .pages {
          display: flex;
          gap: 10px;
          align-items: center;
          justify-content: center;
          font-size: 14px;
          font-weight: 600;
          position: relative;

          user-select: none;

          width: 200px;
          height: 42px;

          background: #1f2229;
          border: 1px solid #2a2d38;
          border-radius: 8px;

          cursor: pointer;
          transition: all 0.2s ease;
        }

        .pages:hover {
          border-color: #34373e;
          background: #23262e;
        }

        .pages-dropdown {
          display: none;
          position: absolute;
          z-index: 1;

          border-radius: 8px;
          background: #191c25;
          border: 1px solid #2a2d38;
          box-shadow: 0px 4px 16px rgba(0, 0, 0, 0.5);

          flex-direction: column;
          gap: 4px;

          width: 200px;
          top: 52px;

          padding: 8px;
        }

        .pages {
          text-transform: uppercase;
        }

        .pages-dropdown a,
        .pages-dropdown p {
          color: #c0c3cc;
          transition: all 0.2s ease;
          padding: 10px 12px;
          border-radius: 6px;
          font-size: 13px;
          font-weight: 600;
        }

        .pages-dropdown a:hover,
        .pages-dropdown p:hover {
          background: #1f2229;
          color: #ff8c32;
        }

        .active .pages-dropdown {
          display: flex;
          animation: fadeIn 0.2s ease;
        }

        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(-10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .id {
          font-size: 14px;
        }

        .id.gray {
          color: #7e8495;
          font-weight: 500;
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

        .blue {
          color: #ff8c32;
        }

        @media only screen and (max-width: 1000px) {
          .admin-container {
            padding-bottom: 90px;
          }
        }
      `}</style>
    </>
  );
}

export default Admin;
