import { useSearchParams } from '@solidjs/router';
import { getCents } from '../../util/balance';

function JackpotBet(props) {
  const getColorName = (color) => {
    switch (color) {
      case '#FF3838':
        return {
          name: 'red',
          lineColor: '#FF3838',
        };
      case '#38FF4C':
        return {
          name: 'green',
          lineColor: '#38FF4C',
        };
      case '#FFAF38':
        return {
          name: 'yellow',
          lineColor: '#FFAF38',
        };
      case '#3858FF':
        return {
          name: 'blue',
          lineColor: '#3858FF',
        };
      case '#A738FF':
        return {
          name: 'purple',
          lineColor: '#A738FF',
        };
      case '#42DAF5':
        return {
          name: 'cyan',
          lineColor: '#42DAF5',
        };
      case '#FF6EE7':
        return {
          name: 'pink',
          lineColor: '#FF6EE7',
        };
      case '#FF8629':
        return {
          name: 'orange',
          lineColor: '#FF8629',
        };
      default:
        return {
          name: 'default',
          lineColor: '#0077db',
        };
    }
  };

  const [params, setParams] = useSearchParams();
  const { name: lineName } = getColorName(props?.color);

  return (
    <>
      <div className="jp-bet">
        <div className={'top-line ' + lineName}></div>

        <div onClick={() => setParams({ user: props?.user })}>
          <img
            src={`${import.meta.env.VITE_SERVER_URL}/user/${props?.user}/img`}
            height="30"
            className="avatar"
          />
        </div>

        <div className="content">
          {/* Item image and name */}
          <div className="item">
            <img
              src={props.item.image_url}
              height="60"
              width="60"
              alt="Jackpot Item"
              className="item-image"
            />
            <p className="item-name">{props?.item.name}</p>{' '}
          </div>
        </div>

        <div className="cost">
          <img src="/assets/icons/coin.svg" height="16" width="16" alt="" />
          <span>
            {props?.item.value.toLocaleString(undefined, {
              maximumFractionDigits: 0,
              minimumFractionDigits: 0,
            })}
            .<span className="cents">{getCents(props?.item.value)}</span>
          </span>
        </div>
      </div>

      <style jsx>{`
        .jp-bet {
          position: relative;
          width: 150px;
          height: 180px;
          background: #191c25;
          border: 1px solid #2a2d38;
          border-radius: 10px;
          overflow: hidden;
          margin-top: 10px;
          transition: transform 0.2s ease;
        }

        .jp-bet:hover {
          transform: translateY(-3px);
        }

        .avatar {
          position: absolute;
          top: 10px;
          left: 10px;
          width: 30px;
          height: 30px;
          border-radius: 50%;
          background: #1f2229;
          cursor: pointer;
        }

        .content {
          width: 100%;
          height: 100%;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 45px 10px 40px 10px;
          box-sizing: border-box;
        }

        .item {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 10px;
          width: 100%;
        }

        .item-image {
          max-width: 85px;
          max-height: 70px;
          width: auto;
          height: auto;
          object-fit: contain;
          display: block;
        }

        .item-name {
          color: #ffffff;
          font-size: 11px;
          font-weight: 600;
          text-align: center;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          width: 100%;
          max-width: 130px;
          padding: 0 10px;
          box-sizing: border-box;
          margin: 0;
        }

        .cost {
          position: absolute;
          bottom: 0;
          left: 0;
          right: 0;
          height: 32px;
          background: #1f2229;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 3px;
          color: #ffffff;
          font-size: 14px;
          font-weight: 500;
          border-bottom-left-radius: 10px;
          border-bottom-right-radius: 10px;
        }

        .cost span {
          color: #ffffff;
        }

        .cost img {
          width: 16px;
          height: 16px;
        }

        .cents {
          color: #a7a7a7;
        }

        .top-line {
          position: absolute;
          top: 0;
          left: 50%;
          transform: translateX(-50%);
          width: 100px;
          height: 3px;
          border-radius: 0 0 4px 4px;
        }

        .blue {
          background: #3858ff;
        }

        .purple {
          background: #a738ff;
        }

        .red {
          background: #ff3838;
        }

        .yellow {
          background: #ffaf38;
        }

        .green {
          background: #38ff4c;
        }

        .cyan {
          background: #42daf5;
        }

        .pink {
          background: #ff6ee7;
        }

        .orange {
          background: #ff8629;
        }

        .gold {
          background: #fca31e;
        }

        @media screen and (max-width: 768px) {
          .jp-bet {
            width: 140px;
            height: 165px;
            margin-top: 8px;
          }

          .avatar {
            width: 26px;
            height: 26px;
            top: 8px;
            left: 8px;
          }

          .content {
            padding: 40px 8px 38px 8px;
          }

          .item {
            gap: 8px;
          }

          .item-image {
            max-width: 75px;
            max-height: 62px;
          }

          .item-name {
            font-size: 10px;
            max-width: 120px;
            padding: 0 8px;
          }

          .cost {
            height: 30px;
            font-size: 13px;
          }

          .cost img {
            width: 14px;
            height: 14px;
          }

          .top-line {
            width: 90px;
          }
        }

        @media screen and (max-width: 480px) {
          .jp-bet {
            width: 130px;
            height: 155px;
            margin-top: 6px;
          }

          .avatar {
            width: 24px;
            height: 24px;
            top: 7px;
            left: 7px;
          }

          .content {
            padding: 38px 6px 36px 6px;
          }

          .item {
            gap: 7px;
          }

          .item-image {
            max-width: 68px;
            max-height: 56px;
          }

          .item-name {
            font-size: 10px;
            max-width: 110px;
            padding: 0 6px;
          }

          .cost {
            height: 28px;
            font-size: 12px;
          }

          .cost img {
            width: 13px;
            height: 13px;
          }

          .top-line {
            width: 80px;
          }
        }

        @media screen and (max-width: 360px) {
          .jp-bet {
            width: 120px;
            height: 145px;
            margin-top: 4px;
          }

          .avatar {
            width: 22px;
            height: 22px;
            top: 6px;
            left: 6px;
          }

          .content {
            padding: 35px 5px 33px 5px;
          }

          .item {
            gap: 6px;
          }

          .item-image {
            max-width: 62px;
            max-height: 50px;
          }

          .item-name {
            font-size: 9px;
            max-width: 100px;
            padding: 0 5px;
          }

          .cost {
            height: 26px;
            font-size: 11px;
          }

          .cost img {
            width: 12px;
            height: 12px;
          }

          .top-line {
            width: 70px;
          }
        }
      `}</style>
    </>
  );
}

export default JackpotBet;
