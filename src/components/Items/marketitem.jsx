import { For } from 'solid-js';
import { authedAPI, createNotification } from '../../util/api';
import { useUser } from '../../contexts/usercontextprovider';
import { getRarity } from '../../util/rarity.jsx';

function MarketItem(props) {
  const [user] = useUser();

  async function deleteListing(listingId) {
    try {
      const res = await authedAPI(
        `/trading/items/sell/${listingId}`,
        'DELETE',
        null
      );

      if (res.success) {
        createNotification(
          'success',
          'Successfully removed your items from the marketplace!',
          ''
        );
        setTimeout(() => {
          window.location.reload();
        }, 500);
      }
    } catch (error) {
      console.error('Error deleting listing:', error);
    }
  }

  return (
    <>
      <div
        class={'market-item-container ' + (props?.active ? 'active' : '')}
        onClick={props?.click}
      >
        <p className="name">
          {props?.items?.length > 1
            ? props?.items[0]?.name
            : props?.items[0]?.name}
        </p>
        {props?.sellerUsername && (
          <p className="seller">{props.sellerUsername}</p>
        )}

        <div class="items">
          <For each={props.items}>
            {(item) => (
              <div
                class={
                  'item-content ' + getRarity(item?.value || 0, item?.game)
                }
              >
                <img
                  src={item?.img}
                  height={item?.game?.toLowerCase() === 'sab' ? '45' : '50'}
                  alt=""
                  draggable={false}
                />
                {item?.discount > 0 && (
                  <p class="discount red">-{item.discount}% OFF</p>
                )}
              </div>
            )}
          </For>
        </div>

        <div class="horz">
          {!props?.userListing ? (
            <>
              <div className="dollar">
                <img
                  className="dollar-icon"
                  src="/assets/icons/balance-coin.svg"
                  height="20"
                />
              </div>
              {props.items?.[0]?.discount > 0 ? (
                <>
                  <p class="price-original">
                    {props.price?.toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    }) || '0.00'}
                  </p>
                  <p class="price-discounted">
                    {(
                      props.price *
                      (1 - props.items[0].discount / 100)
                    )?.toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </p>
                </>
              ) : (
                <p>
                  {props.price?.toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  }) || '0.00'}
                </p>
              )}
            </>
          ) : (
            <></>
          )}
          &nbsp;
          {user()?.id === props?.sellerId && props?.userListing && (
            <button
              class="button-red delete"
              onClick={() => deleteListing(props?.itemId)}
            >
              Delete
            </button>
          )}
          <span class="per100">#{props.itemId}</span>
        </div>
      </div>

      <style jsx>{`
        .market-item-container {
          min-height: 160px;
          height: 160px;
          min-width: 150px;
          position: relative;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          gap: 8px;
          border-radius: 6px;
          z-index: 0;
          padding: 10px;
          border: 1px solid #3a3f4f;
          background: #1a1d24;
          cursor: pointer;
          transition: all 0.2s;
          user-select: none;
          overflow: hidden;
        }

        .market-item-container:hover {
          transform: translateY(-2px);
        }

        .active {
          border: 1px solid #fbbf24;
          background: rgba(251, 191, 36, 0.15);
        }

        .active .name {
          color: white;
        }

        .item-content.gray {
          border-color: rgba(169, 181, 210, 0.5);
          background: rgba(169, 181, 210, 0.1);
        }

        .item-content.bluey {
          border-color: rgba(0, 119, 219, 0.5);
          background: rgba(0, 119, 219, 0.1);
        }

        .item-content.blue {
          border-color: rgba(65, 118, 255, 0.5);
          background: rgba(65, 118, 255, 0.1);
        }

        .item-content.pink {
          border-color: rgba(220, 95, 222, 0.5);
          background: rgba(220, 95, 222, 0.1);
        }

        .item-content.red {
          border-color: rgba(255, 81, 65, 0.5);
          background: rgba(255, 81, 65, 0.1);
        }

        .item-content.gold {
          border-color: rgba(255, 153, 1, 0.5);
          background: rgba(255, 153, 1, 0.1);
        }

        .item-content.mythic {
          border: 1px solid rgba(138, 43, 226, 0.7);
          background: linear-gradient(
            135deg,
            rgba(138, 43, 226, 0.2),
            rgba(75, 0, 130, 0.15),
            rgba(148, 0, 211, 0.18)
          );
          box-shadow: 0 0 15px rgba(138, 43, 226, 0.4);
        }

        .items {
          width: 100%;
          display: flex;
          justify-content: center;
          align-items: center;
          gap: 4px;
        }

        .item-content {
          display: flex;
          align-items: center;
          justify-content: center;
          position: relative;
          z-index: 0;
          width: 100%;
          height: 70px;
          min-width: 100px;
          max-width: 100px;
          border-radius: 6px;
          padding: 8px;
          border: 1px solid #3a3f4f;
          background: #2a2e3a;
          transition: border-color 0.2s ease;
        }

        .item-content.small {
          width: unset;
          height: 37px;
        }

        .small img {
          height: 28px;
        }

        .name {
          color: #e5e7eb;
          text-align: center;
          font-size: 11px;
          font-weight: 600;
          font-family: 'Montserrat', sans-serif;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          width: 100%;
        }

        .seller {
          color: #6b7280;
          text-align: center;
          font-size: 10px;
          font-weight: 500;
          font-family: 'Montserrat', sans-serif;
          margin-top: -4px;
          opacity: 0.9;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          width: 100%;
        }

        .horz {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 4px;
          color: #e5e7eb;
          font-size: 11px;
          font-weight: 700;
          font-family: 'Montserrat', sans-serif;
          width: 100%;
        }

        .discount {
          position: absolute;
          top: 0;
          right: 0;

          padding: 0 6px;
          height: 20px;
          line-height: 20px;
          margin-right: 2px;
          margin-top: 0px;

          border-radius: 0 8px 0 0;
          background: rgba(232, 89, 89, 0.15);

          color: #e85959;
          font-family: 'Montserrat', sans-serif;
          font-size: 10px;
          font-weight: 700;
          transform: translate(1px, 1px);
        }

        .discount.red {
          background: rgba(232, 89, 89, 0.1);
          color: #e85959;
        }

        .price-original {
          position: relative;
          color: #fff;
          font-weight: 700;
          font-size: 13px;
          margin-right: 6px;
        }

        .price-original::after {
          content: '';
          position: absolute;
          top: 50%;
          left: 0;
          width: 100%;
          height: 2px;
          background: #e85959;
          transform: rotate(-12deg);
          transform-origin: center;
          pointer-events: none;
        }

        .price-discounted {
          color: #e85959;
          margin-left: -8px;
        }

        .button-red {
          outline: none;
          border: 1px solid rgba(232, 89, 89, 0.5);
          font-family: 'Montserrat', sans-serif;
          color: #e85959;
          font-weight: 600;
          font-size: 11px;
          cursor: pointer;
          background: rgba(232, 89, 89, 0.15);
          border-radius: 4px;
          transition: all 0.2s ease;
          padding: 0 8px;
        }

        .button-red:hover {
          background: rgba(232, 89, 89, 0.25);
          border-color: #e85959;
        }

        .delete {
          height: 24px;
          min-width: 60px;
        }

        .dollar {
          display: flex;
          align-items: center;
        }

        .dollar-icon {
          margin-top: -2px;
        }

        .per100 {
          margin-left: auto;
          font-size: 10px;
          font-weight: 600;
          opacity: 0.6;
          text-align: right;
        }
      `}</style>
    </>
  );
}

export default MarketItem;
