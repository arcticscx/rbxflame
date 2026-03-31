import { Show } from 'solid-js';
import { getRarity } from '../../util/rarity.jsx';

function LimitedItem(props) {
  const formatValueForMobile = (value) => {
    if (typeof window !== 'undefined' && window.innerWidth <= 768) {
      if (value >= 1000000) {
        return (value / 1000000).toFixed(1) + 'm';
      } else if (value >= 1000) {
        return (value / 1000).toFixed(1) + 'k';
      }
    }
    return value?.toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  return (
    <>
      <div
        class={`item-display-container ${props?.active ? 'active' : ''} ${
          props?.grayscale ? 'grayscale' : ''
        }`}
        onClick={props?.click ? props.click : null}
      >
        <div
          class={'item-content ' + getRarity(props?.value || 0, props?.game)}
        >
          {props?.isOnHold && (
            <img
              src="/assets/icons/held.svg"
              height="10"
              width="10"
              className="held"
            />
          )}

          <img
            src={props.img}
            height={props?.game.toLowerCase() === 'sab' ? '28' : '32'}
            alt=""
            draggable={false}
          />
        </div>

        <Show when={typeof window === 'undefined' || window.innerWidth > 768}>
          <p className="name">{props?.name || 'Unknown Item'}</p>
        </Show>

        <div class="horz">
          <img src="/assets/icons/coin.svg" height="16" alt="" />
          <p>{formatValueForMobile(props?.value) || '0.00'}</p>

          <Show when={props?.botName}>
            <span class="per100">
              {props?.botName}
              {/*  {props.game.toLowerCase() === "sab"
              ? `$${props.pricePer100} / 1k`
              : `$${props.pricePer100} / 100k`}
           */}
            </span>
          </Show>
        </div>
      </div>

      <style jsx>{`
        .item-display-container {
          height: 60px;
          width: 100%;
          position: relative;
          display: flex;
          flex-direction: row;
          align-items: center;
          gap: 12px;
          border-radius: 6px;
          z-index: 0;
          padding: 8px 12px;
          border: 1px solid #3a3f4f;
          background: #1a1d24;
          cursor: pointer;
          transition: all 0.2s;
          user-select: none;
        }

        .item-display-container:hover {
          transform: translateY(-2px);
        }

        .held {
          position: absolute;
          top: 6px;
          right: 6px;
        }

        .active {
          border: 1px solid #22c55e;
          background: rgba(34, 197, 94, 0.1);
        }

        .active .name {
          color: white;
        }

        .per100 {
          opacity: 0.5;
          font-weight: 600;
          font-size: 11px;
          margin-left: auto;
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

        .item-content {
          display: flex;
          align-items: center;
          justify-content: center;
          position: relative;
          z-index: 0;
          width: 44px;
          height: 44px;
          min-width: 44px;
          min-height: 44px;
          border-radius: 6px;
          padding: 6px;
          border: 1px solid #3a3f4f;
          background: #2a2e3a;
          transition: border-color 0.2s ease;
          flex-shrink: 0;
        }

        .name {
          color: #e5e7eb;
          font-size: 14px;
          font-weight: 600;
          font-family: 'Montserrat', sans-serif;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          flex: 1;
        }

        .horz {
          display: flex;
          align-items: center;
          gap: 6px;
          color: #e5e7eb;
          font-size: 13px;
          font-weight: 700;
          font-family: 'Montserrat', sans-serif;
          margin-left: auto;
          flex-shrink: 0;
        }

        .horz p {
          margin: 0;
        }

        .item-display-container.grayscale {
          filter: grayscale(100%);
        }

        @media (max-width: 768px) {
          .item-display-container {
            height: 50px;
            padding: 6px 8px;
            gap: 6px;
          }

          .item-content {
            width: 38px;
            height: 38px;
            min-width: 38px;
            min-height: 38px;
            padding: 4px;
          }

          .item-content img {
            max-height: 28px;
            max-width: 28px;
          }

          .name {
            font-size: 11px;
            min-width: 0;
            max-width: 60px;
          }

          .horz {
            font-size: 10px;
            gap: 2px;
            min-width: fit-content;
          }

          .horz img {
            height: 11px;
            width: 11px;
          }

          .horz p {
            white-space: nowrap;
          }
        }
      `}</style>
    </>
  );
}

export default LimitedItem;
