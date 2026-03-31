import { For } from 'solid-js';
import { getRarity } from '../../util/rarity.jsx';

function WithdrawItem(props) {
  return (
    <>
      <div
        class={'withdraw-item-container ' + (props.active ? 'active' : '')}
        onClick={props.click}
      >
        <p className="name">
          {props.items.length > 1
            ? `${props.items.length} Item bundle`
            : props.items[0]?.items[0]?.name || 'Unknown Item'}
        </p>

        <div className="items">
          <For each={props.items}>
            {(bundle) => (
              <div
                key={bundle.id}
                className={`item-content ${getRarity(
                  bundle?.items[0].value || 0,
                  props?.game
                )}`}
              >
                <img
                  src={bundle.items[0]?.img}
                  height={
                    bundle.items[0]?.game.toLowerCase() === 'sab' ? '35' : '45'
                  }
                  alt=""
                  draggable={false}
                />
                {bundle.items[0]?.discount > 0 && (
                  <p class="discount red">-{bundle.items[0].discount}%</p>
                )}
              </div>
            )}
          </For>
        </div>

        <div class="horz">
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
            <p>{props?.price || '0.00'}</p>
          )}

          <span class="per100">#{props?.itemId}</span>
        </div>
      </div>

      <style jsx>{`
        .withdraw-item-container {
          min-height: 110px;
          height: 110px;
          min-width: 150px;
          position: relative;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          gap: 6px;
          border-radius: 6px;
          z-index: 0;
          padding: 8px;
          border: 1px solid #3a3f4f;
          background: #1a1d24;
          cursor: pointer;
          transition: all 0.2s;
          user-select: none;
        }

        .withdraw-item-container:hover {
          transform: translateY(-2px);
        }

        .active {
          border: 1px solid #fbbf24;
          background: rgba(251, 191, 36, 0.15);
        }

        .active .name {
          color: white;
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
          height: 50px;
          min-width: 100px;
          max-width: 100px;
          border-radius: 6px;
          padding: 6px;
          border: 1px solid #3a3f4f;
          background: #2a2e3a;
          transition: border-color 0.2s ease;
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

        .per100 {
          opacity: 0.6;
          font-weight: 600;
          font-size: 10px;
          margin-left: auto;
        }

        .dollar {
          display: flex;
          align-items: center;
        }

        .dollar-icon {
          margin-top: -2px;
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
      `}</style>
    </>
  );
}

export default WithdrawItem;
