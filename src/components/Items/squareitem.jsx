import { Show } from 'solid-js';
import { getRarity } from '../../util/rarity.jsx';

function SquareItem(props) {
  return (
    <>
      <div
        class={`square-item-container ${props?.active ? 'active' : ''}`}
        onClick={() => props?.click?.()}
      >
        <div
          class={
            'item-content ' + getRarity(props?.value || 0, props?.game || 'sab')
          }
        >
          <img
            src={props.img}
            height={props?.game?.toLowerCase() === 'sab' ? '45' : '50'}
            alt=""
            draggable={false}
          />
        </div>

        <p className="name">{props?.name || 'Unknown Item'}</p>

        <div class="horz">
          <img src="/assets/icons/coin.svg" height="12" alt="" />
          <p>
            {props?.value?.toLocaleString(undefined, {
              minimumFractionDigits: 0,
              maximumFractionDigits: 0,
            }) || '0'}
          </p>
        </div>
      </div>

      <style jsx>{`
        .square-item-container {
          width: 110px;
          min-width: 110px;
          max-width: 110px;
          height: 130px;
          position: relative;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: space-between;
          gap: 4px;
          border-radius: 6px;
          z-index: 0;
          padding: 8px;
          border: 1px solid #3a3f4f;
          background: #1a1d24;
          cursor: pointer;
          transition: all 0.2s;
          user-select: none;
          flex-shrink: 0;
        }

        .square-item-container:hover {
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

        .item-content {
          display: flex;
          align-items: center;
          justify-content: center;
          position: relative;
          z-index: 0;
          width: 100%;
          height: 60px;
          border-radius: 6px;
          padding: 6px;
          border: 1px solid #3a3f4f;
          background: #2a2e3a;
          transition: border-color 0.2s ease;
        }

        .name {
          color: #e5e7eb;
          font-size: 11px;
          font-weight: 600;
          font-family: 'Montserrat', sans-serif;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          width: 100%;
          text-align: center;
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

        .square-item-container.grayscale {
          filter: grayscale(100%);
        }
      `}</style>
    </>
  );
}

export default SquareItem;
