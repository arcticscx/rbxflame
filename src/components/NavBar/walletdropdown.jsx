import { A, useSearchParams } from '@solidjs/router';

function WalletDropdown(props) {
  const [searchParams, setSearchParams] = useSearchParams();

  return (
    <>
      <div
        class={
          'dropdown' +
          (props?.mobile ? ' mobile ' : ' ') +
          (props.active ? ' active' : '')
        }
        onClick={(e) => e.stopPropagation()}
      >
        <div class="links">
          <div
            class="dropdown-link"
            onClick={() => {
              props.setShowDeposit(true);
              props.setActive(false);
            }}
          >
            <img src="/assets/icons/balance-coin2.svg" height="15" alt="" />
            Deposit
          </div>

          <div
            class="dropdown-link"
            onClick={() => {
              props.setShowWithdraw(true);
              props.setActive(false);
            }}
          >
            <img src="/assets/icons/cart.svg" height="12" alt="" />
            Withdraw
          </div>

          <div
            class="dropdown-link"
            onClick={() => {
              props.setShow(true);
              props.setActive(false);
            }}
          >
            <img src="/assets/icons/transactions.svg" height="12" alt="" />
            Inventory
          </div>

          <div
            class="dropdown-link"
            onClick={() => {
              props.setShowGiveaway(true);
              props.setActive(false);
            }}
          >
            <img src="/assets/icons/giveaway-home.svg" height="12" alt="" />
            Giveaway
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

        @media only screen and (max-width: 1250px) {
          .dropdown {
            position: fixed;
            top: 80px;
            bottom: unset;
            right: 16px;
            left: 16px;
            min-width: unset;
            max-width: 400px;
            margin: 0 auto;
          }

          .dropdown.active {
            max-height: 200px;
          }

          .links {
            margin-top: 0;
          }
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

export default WalletDropdown;
