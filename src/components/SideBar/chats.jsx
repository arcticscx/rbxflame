import { useSearchParams } from '@solidjs/router';

function Chats(props) {
  const [searchParams, setSearchParams] = useSearchParams();

  function openRulesModal() {
    setSearchParams({ modal: 'rules' });
  }

  return (
    <>
      <div class="chat-view">
        <div class="Chats view-chat-button">
          <div class="online">
            <div class="dot" />
            {props?.online?.total || 0} online
          </div>
          <div class="rules-icon" onClick={openRulesModal}>
            <svg
              width="20"
              height="20"
              viewBox="0 0 640 640"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M480 576H192C139 576 96 533 96 480V160C96 107 139 64 192 64H496C522.5 64 544 85.5 544 112V400C544 420.9 530.6 438.7 512 445.3V512C529.7 512 544 526.3 544 544C544 561.7 529.7 576 512 576H480ZM192 448C174.3 448 160 462.3 160 480C160 497.7 174.3 512 192 512H448V448H192ZM224 216C224 229.3 234.7 240 248 240H424C437.3 240 448 229.3 448 216C448 202.7 437.3 192 424 192H248C234.7 192 224 202.7 224 216ZM248 288C234.7 288 224 298.7 224 312C224 325.3 234.7 336 248 336H424C437.3 336 448 325.3 448 312C448 298.7 437.3 288 424 288H248Z"
                fill="#797A7F"
              />
            </svg>
          </div>
        </div>
      </div>

      <style jsx>{`
        .chat-view {
          width: calc(100% + 30px);
          height: 60px;
          font-weight: 700;
          font-size: 14px;
          color: #fff;
          position: relative;
          border-bottom: solid 1px #34373e;
          margin: 0 -15px;
          margin-top: -10px;
        }

        .view-chat-button {
          background: transparent;
          display: flex;
          align-items: center;
          justify-content: space-between;
          height: 100%;
          width: 100%;
          padding: 0 15px;
        }

        .Chats {
          width: 100%;
          height: 100%;
          display: flex;
          align-items: center;
          justify-content: space-between;
          position: relative;
        }

        .rules-icon {
          cursor: pointer;
          padding: 4px;
          border-radius: 2px;
          transition: background-color 0.2s;
          display: flex;
          align-items: center;
          justify-content: center;
          margin-left: auto;
        }

        .rules-icon svg:hover {
          color: #fff !important;
        }

        .rules-icon svg {
          transition: fill 0.2s;
        }

        .rules-icon:hover svg {
          fill: #ffffff;
        }

        .online {
          padding: 3px 5px;
          background: transparent;
          border-radius: 3px;
          font-weight: 500;
          font-size: 14px;
          color: #6c6f78;
          position: relative;
          z-index: 0;
          display: flex;
          align-items: center;
          gap: 8px;
          flex: 1;
        }

        .dot {
          position: relative;
          margin-left: 10px;
          top: 5px;
          transform: translateX(-50%) translateY(-50%);
          width: 8px;
          height: 8px;
        }

        .dot:before {
          content: '';
          position: relative;
          display: block;
          width: 200%;
          height: 200%;
          box-sizing: border-box;
          margin-left: -50%;
          margin-top: -50%;
          border-radius: 45px;
          background-color: #00d828;
          animation: pulse-ring 1.25s cubic-bezier(0.215, 0.61, 0.355, 1)
            infinite;
        }

        .dot:after {
          content: '';
          position: absolute;
          left: 0;
          top: 0;
          display: block;
          width: 100%;
          height: 100%;
          background-color: #00d828;
          border-radius: 15px;
          box-shadow: 0 0 8px rgba(0, 0, 0, 0.3);
          animation: pulse-dot 1.25s
            cubic-bezier(0.455, 0.03, 0.515, 0.955) -0.4s infinite;
        }

        @keyframes pulse-ring {
          0% {
            transform: scale(0.33);
            opacity: 1;
          }
          80%,
          100% {
            transform: scale(1);
            opacity: 0;
          }
        }

        @keyframes pulse-dot {
          0% {
            transform: scale(0.8);
          }
          50% {
            transform: scale(1);
          }
          100% {
            transform: scale(0.8);
          }
        }
      `}</style>
    </>
  );
}

export default Chats;
