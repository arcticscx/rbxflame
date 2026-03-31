import { createSignal } from 'solid-js';
import LimitedsWithdraw from '../components/Withdraws/limitedswithdraw';
import WithdrawItem from '../components/Items/withdrawnitem';
import { authedAPI, createNotification } from '../util/api';
import { Meta, Title } from '@solidjs/meta';

function Marketplace(props) {
  const [selectedItems, setSelectedItems] = createSignal([]);
  const [refetchMarket, setRefetchMarket] = createSignal(false);
  const [handlingLimitedBuy, setHandlingLimitedBuy] = createSignal(false);

  return (
    <>
      <Title>RBXFlame | Marketplace</Title>
      <Meta name="title" content="SAB Marketplace"></Meta>
      <Meta
        name="description"
        content="Buy and sell your SAB items on RBXFlame!"
      ></Meta>

      <div className="withdraws-wrapper">
        <div className="withdraws-container">
          <LimitedsWithdraw
            refetch={refetchMarket()}
            selectedItems={selectedItems}
            setSelectedItems={setSelectedItems}
          />
        </div>

        <div className="selected-container">
          {selectedItems() && selectedItems().length > 0 ? (
            <>
              <div className="cart-header">
                <p className="cart-title">
                  Item Cart ({selectedItems().length})
                </p>
              </div>
              <div className="cart-footer">
                <p className="total-text">Cart total:</p>
                <div className="depo-amount">
                  <div className="dollar">
                    <img
                      className="dollar-icon"
                      src="/assets/icons/balance-coin.svg"
                      height="20"
                    />
                  </div>
                  <p>
                    {selectedItems()
                      .reduce((total, item) => {
                        const price = item.items[0].price;
                        const discount = item.items[0].discount || 0;
                        const discountedPrice = price * (1 - discount / 100);
                        return total + discountedPrice;
                      }, 0)
                      .toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                  </p>
                </div>
                <button
                  className="button-green withdraw"
                  onClick={async () => {
                    if (handlingLimitedBuy()) return;

                    setHandlingLimitedBuy(true);

                    let res = await authedAPI(
                      '/trading/items/buy',
                      'POST',
                      JSON.stringify({
                        items: selectedItems(),
                      }),
                      true
                    );

                    setHandlingLimitedBuy(false);

                    if (res.success) {
                      createNotification(
                        'success',
                        `Successfully purchased ${selectedItems().length} items.`
                      );
                      setSelectedItems([]);
                      setRefetchMarket(!refetchMarket());
                    }
                  }}
                >
                  Purchase
                </button>
                <div className="bar" />
              </div>
              <div className="cart-items-wrapper">
                {selectedItems().map((selectedItem) => (
                  <div key={selectedItem.id} className="cart-item">
                    <WithdrawItem
                      price={selectedItem.items[0].price.toFixed(2)}
                      discount={selectedItem.items[0].discount.toFixed(2)}
                      itemId={selectedItem.id}
                      game={selectedItem.items[0].game}
                      items={[selectedItem]}
                      click={() => {
                        const updatedItems = selectedItems().filter(
                          (item) => item.id !== selectedItem.id
                        );
                        setSelectedItems(updatedItems);
                      }}
                    />
                  </div>
                ))}
              </div>
            </>
          ) : (
            <p className="select">Please select an item.</p>
          )}
        </div>
      </div>

      <style jsx>{`
        .coming-soon-overlay {
          position: fixed;
          top: 0;
          left: 0;
          width: 100vw;
          height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 100;
          pointer-events: none;
        }

        .coming-soon-content {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 24px;
          padding: 48px;
          background: rgba(26, 29, 37, 0.95);
          border: 1px solid #2a2d38;
          border-radius: 16px;
          box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
          animation: fadeInScale 0.5s cubic-bezier(0.25, 0.46, 0.45, 0.94);
          z-index: 101;
        }

        @keyframes fadeInScale {
          0% {
            opacity: 0;
            transform: scale(0.9);
          }
          100% {
            opacity: 1;
            transform: scale(1);
          }
        }

        .coming-soon-icon {
          animation: pulse 2s ease-in-out infinite;
        }

        @keyframes pulse {
          0%,
          100% {
            transform: scale(1);
            opacity: 1;
          }
          50% {
            transform: scale(1.05);
            opacity: 0.8;
          }
        }

        .coming-soon-title {
          color: #fff;
          font-family: 'Montserrat', sans-serif;
          font-size: 48px;
          font-weight: 700;
          margin: 0;
          background: linear-gradient(
            90deg,
            var(--primary-color) 0%,
            var(--secondary-color) 100%
          );
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
          text-fill-color: transparent;
          text-align: center;
        }

        .coming-soon-description {
          color: #b8bcc8;
          font-family: 'Montserrat', sans-serif;
          font-size: 16px;
          font-weight: 500;
          margin: 0;
          text-align: center;
          max-width: 400px;
          line-height: 1.6;
        }

        .withdraws-wrapper {
          width: 100%;
          padding: 0 280px 80px 0;
          position: relative;
        }

        .withdraws-wrapper.blurred {
          filter: blur(8px);
          pointer-events: none;
          user-select: none;
          z-index: 1;
        }

        @media (max-width: 768px) {
          .withdraws-wrapper {
            padding: 0;
            display: flex;
            flex-direction: column-reverse;
            min-height: auto;
            overflow-x: hidden;
          }
        }

        .withdraws-container {
          width: 100%;
          max-width: 1175px;
          box-sizing: border-box;
          padding: 30px 20px 120px 20px;
          margin: 0 auto;
          scrollbar-width: none;
        }

        .withdraws-container::-webkit-scrollbar {
          display: none;
        }

        .withdraws-header {
          width: 100%;
          height: 50px;
          border-radius: 10px 10px 0px 0px;
          background: linear-gradient(
            90deg,
            rgba(var(--primary-color-rgb), 0.2) 0%,
            rgba(var(--primary-color-rgb), 0.1) 50%,
            rgba(var(--primary-color-rgb), 0.01) 100%
          );
          display: flex;
          align-items: center;
          font-size: 12px;
          padding: 0 15px;
          gap: 15px;
        }

        h1 {
          color: #fff;
          font-family: 'Montserrat', sans-serif;
          font-size: 22px;
          font-weight: 700;
          margin: unset;
          background: linear-gradient(
            90deg,
            var(--primary-color) 0%,
            var(--secondary-color) 100%
          );
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
          text-fill-color: transparent;
        }

        .bar {
          flex: 1;
          height: 1px;
          min-height: 1px;
          max-height: 1px;
          border-radius: 25px;
          background: #2a2d38;
        }

        .withdraws-header .bar {
          background: linear-gradient(
            90deg,
            var(--primary-color) 0%,
            rgba(var(--primary-color-rgb), 0) 100%
          );
        }

        .withdraw-container {
          width: 100%;
          height: fit-content;
          min-height: 650px;
          background: transparent;
        }

        .tabs {
          display: flex;
          gap: 10px;
          align-items: center;
          padding: 15px;
        }

        .tab {
          padding: 0 16px;
          height: 36px;
          font-family: 'Montserrat', sans-serif;
          font-size: 13px;
          font-weight: 600;
          background: rgba(30, 33, 43, 0.4);
          border: 1px solid #2a2d38;
          border-radius: 6px;
          color: #b8bcc8;
          cursor: pointer;
          transition: all 0.2s ease;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .tab:hover {
          background: rgba(30, 33, 43, 0.6);
          border-color: #34373e;
        }

        .tab.active {
          background: linear-gradient(
            90deg,
            rgba(var(--primary-color-rgb), 0.2) 0%,
            rgba(25, 28, 37, 0.8) 100%
          );
          border: 1px solid var(--primary-color);
          color: var(--secondary-color);
          box-shadow: 0 0 20px rgba(var(--primary-color-rgb), 0.3);
        }

        .support-wrapper {
          margin-left: auto;
          display: flex;
          align-items: center;
          gap: 10px;
          color: #b8bcc8;
          font-family: 'Montserrat', sans-serif;
          font-size: 13px;
          font-weight: 600;
        }

        .support {
          width: 26px;
          height: 26px;
        }

        .methods {
          padding: 0 15px;
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(175px, 1fr));
          grid-gap: 15px;
        }

        .empty {
          width: 100%;
          min-height: 250px;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #737985;
          font-size: 16px;
          font-weight: 600;
        }

        .selected-container {
          min-width: 280px;
          width: 280px;
          height: calc(100vh - 85px);
          background: #191c25;
          border-left: 1px solid #2a2d38;
          display: flex;
          flex-direction: column;
          position: fixed;
          right: 0;
          top: 85px;
          z-index: 10;
          overflow: hidden;
        }

        @media (max-width: 768px) {
          .selected-container {
            position: relative !important;
            width: 100%;
            height: auto;
            min-height: auto;
            max-height: none;
            border-left: none;
            border-top: 1px solid #2a2d38;
            top: auto;
            right: auto;
            margin-bottom: 100px;
          }
        }

        .cart-header {
          padding: 16px 12px 12px 12px;
          border-bottom: 1px solid #2a2d38;
          flex-shrink: 0;
        }

        .cart-items-wrapper {
          flex: 1;
          overflow-y: auto;
          overflow-x: hidden;
          padding: 12px;
          display: flex;
          flex-direction: column;
          gap: 8px;
          scrollbar-width: thin;
          scrollbar-color: #3a3f4f #1a1d24;
        }

        .cart-items-wrapper::-webkit-scrollbar {
          width: 6px;
        }

        .cart-items-wrapper::-webkit-scrollbar-track {
          background: #1a1d24;
        }

        .cart-items-wrapper::-webkit-scrollbar-thumb {
          background: #3a3f4f;
          border-radius: 3px;
        }

        .cart-item {
          width: 100%;
          flex-shrink: 0;
        }

        .cart-footer {
          padding: 12px;
          border-bottom: 1px solid #2a2d38;
          background: #191c25;
          flex-shrink: 0;
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        @media (max-width: 768px) {
          .cart-footer {
            padding: 12px;
          }
        }

        .faded-bar {
          width: 50px;
          height: 1px;
          min-height: 1px;
          border-radius: 15px;
          background: linear-gradient(
            90deg,
            var(--primary-color) 0%,
            rgba(var(--primary-color-rgb), 0) 100%
          );
          margin: 15px 0 25px 0;
        }

        .bar {
          width: 100%;
          height: 1px;
          background: #2a2d38;
          margin-bottom: 4px;
        }

        .cart-title {
          color: #fff;
          font-size: 15px;
          font-weight: 700;
          margin: 0;
          font-family: 'Montserrat', sans-serif;
          padding-left: 10px;
          border-left: 3px solid var(--primary-color);
        }

        .total-text {
          color: #b8bcc8;
          font-size: 13px;
          font-weight: 600;
          margin: 0;
          text-align: center;
          font-family: 'Montserrat', sans-serif;
        }

        .depo-amount {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          color: #fff;
          font-size: 16px;
          font-weight: 700;
          margin: 0;
          font-family: 'Montserrat', sans-serif;
        }

        .select {
          color: #737985;
          font-size: 14px;
          font-weight: 600;
          text-align: center;
          margin: auto;
          font-family: 'Montserrat', sans-serif;
        }

        .dollar {
          display: flex;
          align-items: center;
        }

        .dollar-icon {
          margin-top: -2px;
        }

        .button-green {
          outline: none;
          border: none;
          font-family: 'Montserrat', sans-serif;
          color: white;
          font-weight: 600;
          font-size: 14px;
          cursor: pointer;
          background: #18a92e;
          border-radius: 6px;
          transition: all 0.2s ease;
          width: 100%;
          height: 40px;
        }

        .button-green:hover {
          background: #16991f;
          transform: translateY(-1px);
        }

        .button-green:active {
          transform: translateY(0);
        }

        @media only screen and (max-width: 1000px) {
          .withdraws-container {
            padding-bottom: 90px;
          }
        }
      `}</style>
    </>
  );
}

export default Marketplace;
