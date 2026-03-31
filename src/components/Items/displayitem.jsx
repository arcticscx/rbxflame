import { For } from 'solid-js';
import { authedAPI, createNotification } from '../../util/api';
import { useUser } from '../../contexts/usercontextprovider';
import { getRarity } from '../../util/rarity.jsx';

function DisplayItem(props) {
  const [user] = useUser();

  return (
    <>
      <div
        class={'market-item-container ' + (props?.active ? 'active' : '')}
        onClick={props?.click}
      >
        <p className="name">{props?.name}</p>
        {props?.sellerUsername && (
          <p className="seller">by {props.sellerUsername}</p>
        )}

        <div class="items">
          <div
            className={
              'item-content ' +
              (props?.name == 1 ? 'small ' : '') +
              getRarity(props?.value || 0, props?.game)
            }
          >
            <img
              src={props?.img}
              height={props?.game?.toLowerCase() === 'sab' ? '45' : '50'}
              alt=""
              draggable={false}
            />
          </div>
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
              <p>
                {props.price?.toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                }) || '0.00'}
              </p>
            </>
          ) : (
            <></>
          )}
          <span class="per100">x{props.listingsAmount}</span>
        </div>
      </div>

      <style jsx>{`
        .market-item-container {
          min-height: 170px;
          height: 150px;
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
          color: #9ca3af;
          text-align: center;
          font-size: 9px;
          font-weight: 500;
          font-family: 'Montserrat', sans-serif;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          width: 100%;
          margin-top: -4px;
          opacity: 0.8;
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

        .discount {
          position: absolute;
          top: 0;
          right: 0;

          padding: 0 4px;
          height: 20px;
          line-height: 20px;

          border-radius: 6.25px 0;
          background: linear-gradient(
              0deg,
              rgba(89, 232, 120, 0.35) 0%,
              rgba(89, 232, 120, 0.35) 100%
            ),
            linear-gradient(
              130deg,
              rgba(86, 83, 154, 0.41) 27.25%,
              rgba(70, 67, 124, 0.41) 103.79%
            );

          color: #59e878;
          font-family: "Geogrotesque Wide", sans-serif;
          font-size: 10px;
          font-weight: 700;
        }

        .button-red {
            outline: unset;
            border: unset;

            font-family: "Montserrat", sans-serif;
            color: #e85959;
            font-weight: 500;
            font-size: 14px
            cursor: pointer;

            background: rgba(232, 89, 89, 0.15);
            background-blend-mode: overlay, normal;
            box-shadow: 0 0 31px #8b75ff2e;
            border: 1px solid transparent;
            border-radius: 5px;
            transition: background-color .3s;
             }
              
              .delete {
                width: 80px;
                height: 24px;
                
                position: relative;
                
                font-size: 14px;
              }

        .discount.red {
          background: rgba(232, 89, 89, 0.15);
          color: #e85959;
        }

        
        .dollar {
          display: flex;
          align: center;
        }

        .dollar-icon {
          margin-top: -2px;
        }
      `}</style>
    </>
  );
}

export default DisplayItem;
