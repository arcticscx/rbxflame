import { A, useSearchParams, useNavigate } from '@solidjs/router';
import { ADMIN_ROLES } from '../../resources/users';
import { createNotification, logout } from '../../util/api';

function UserDropdown(props) {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  return (
    <>
      <div
        class={
          'dropdown' +
          (props?.mobile ? ' mobile ' : ' ') +
          (props.active ? 'active' : '')
        }
        onClick={(e) => e.stopPropagation()}
      >
        <div class="links">
          {props?.mobile && (
            <div
              class="dropdown-link"
              onClick={() => {
                navigate('/withdraw');
                props.setActive(false);
              }}
            >
              <img src="/assets/icons/cart.svg" height="12" alt="" />
              Withdraw
            </div>
          )}

          <div
            class="dropdown-link"
            onClick={() => {
              navigate('/profile/history');
              props.setActive(false);
            }}
          >
            <img src="/assets/icons/user.svg" height="12" alt="" />
            Profile
          </div>

          <div
            class="dropdown-link"
            onClick={() => {
              props.setShowVault(true);
              props.setActive(false);
            }}
          >
            <span style="display: inline-flex; align-items: center; justify-content: center; width: 12px; height: 12px;">
              <img
                src="/assets/icons/vault-icon.svg"
                height="14"
                width="14"
                alt=""
                style="display: block;"
              />
            </span>
            Vault
          </div>

          <div
            class="dropdown-link"
            onClick={() => {
              navigate('/profile/transactions');
              props.setActive(false);
            }}
          >
            <img src="/assets/icons/transactions.svg" height="12" alt="" />
            Transactions
          </div>

          <div
            class="dropdown-link"
            onClick={() => {
              navigate('/profile/settings');
              props.setActive(false);
            }}
          >
            <img src="/assets/icons/settings.svg" height="12" alt="" />
            Settings
          </div>

          {ADMIN_ROLES?.includes(props?.user?.role) && (
            <div
              class="dropdown-link"
              onClick={() => {
                navigate('/admin');
                props?.setActive(false);
              }}
            >
              <img src="/assets/icons/user.svg" height="12" alt="" />
              Admin
            </div>
          )}

          <div class="dropdown-link" onClick={() => logout()}>
            <img src="/assets/icons/signout.svg" height="12" alt="" />
            Sign out
          </div>
        </div>
      </div>

      <style jsx>{`
        .dropdown {
          position: absolute;
          min-width: 180px;
          max-height: 0;

          top: 40px;
          right: 0;
          z-index: 1;

          border-radius: 5px;
          transition: max-height 0.3s;
          overflow: hidden;

          cursor: default;
        }

        .mobile {
          top: unset;
          min-width: 200px;
          left: 0;
          bottom: 60px;
          position: fixed;
          height: calc(100% - 86px - 60px);
          max-height: 100%;
          transform: translateY(120%);
          transition: transform 0.3s;
          z-index: 0;
        }

        .mobile .links {
          width: 100%;
          height: 100%;
          margin-top: 0;
          justify-content: center;
          border: 0;
          border-radius: 0;
        }

        .mobile.dropdown.active {
          max-height: 100% !important;
          transform: translateY(0);
        }

        .dropdown.active {
          max-height: 240px;
        }

        svg.active {
          transform: rotate(180deg);
        }

        .mobile .decoration-arrow {
          display: none;
        }

        .links {
          display: flex;
          flex-direction: column;
          gap: 4px;
          padding: 8px;

          border: 1px solid #34373e;
          border-radius: 8px;
          background: #1a1d24;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);

          margin-top: 9px;
        }

        .dropdown-link {
          color: white;
          background: transparent;
          border: none;
          padding: 6px 8px;
          border-radius: 4px;
          font-weight: 500;
          transition: all 0.2s ease;
          display: flex;
          align-items: center;
          gap: 8px;
          text-decoration: none;
          cursor: pointer;
          width: 100%;
          font-size: 13px;
        }

        .dropdown-link:hover {
          background: #2a2d34;
          color: white;
          transform: translateX(2px);
        }
      `}</style>
    </>
  );
}

export default UserDropdown;
