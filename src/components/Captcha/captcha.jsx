import { Portal } from 'solid-js/web';

function Captcha(props) {
  return (
    <>
      {props?.active && (
        <Portal mount={document.body}>
          <div className="modal" onClick={() => props?.close()}>
            <div
              className="captcha-container"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="header">
                <p className="title">Verification</p>
                <button className="close" onClick={() => props?.close()}>
                  ✕
                </button>
              </div>
              <div className="captcha-content">
                <div id="captcha-div" />
              </div>
            </div>
          </div>
        </Portal>
      )}

      <style jsx>{`
        .modal {
          position: fixed;
          top: 0;
          left: 0;
          width: 100vw;
          height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          backdrop-filter: blur(5px);
          background: rgba(0, 0, 0, 0.4);
          z-index: 10000;
          animation: fadeIn 0.2s ease;
        }

        .captcha-container {
          max-width: 450px;
          width: 90%;
          background: #191c25;
          border: 1px solid #34373e;
          border-radius: 12px;
          overflow: visible;
          animation: bounceIn 0.4s cubic-bezier(0.25, 0.46, 0.45, 0.94);
          box-shadow: 0 20px 40px rgba(0, 0, 0, 0.5);
        }

        .header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0 24px;
          min-height: 70px;
          background: #191c25;
          border-bottom: 1px solid #2a2d38;
        }

        .title {
          color: #ffffff;
          font-family: 'Montserrat', sans-serif;
          font-size: 18px;
          font-weight: 600;
          margin: 0;
        }

        .close {
          background: none;
          border: none;
          color: #b8bcc8;
          cursor: pointer;
          font-size: 18px;
          width: 28px;
          height: 28px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 6px;
          transition: all 0.2s;
          font-weight: 300;
        }

        .close:hover {
          background-color: rgba(154, 160, 193, 0.1);
          color: #ffffff;
        }

        .captcha-content {
          padding: 32px 24px;
          display: flex;
          justify-content: center;
          align-items: center;
          background: #1f2229;
          min-height: 120px;
        }

        #captcha-div {
          display: flex;
          justify-content: center;
          align-items: center;
          width: 100%;
          max-width: 320px;
          transform: scale(1);
          transform-origin: center center;
        }

        #captcha-div > div {
          max-width: 100% !important;
        }

        #captcha-div iframe {
          max-width: 100% !important;
          height: auto !important;
        }

        @media (max-width: 768px) {
          .captcha-container {
            max-width: 95%;
          }

          #captcha-div {
            transform: scale(0.9);
            max-width: 300px;
          }
        }

        @media (max-width: 480px) {
          .captcha-container {
            width: 95%;
            max-width: 95%;
            border-radius: 8px;
          }

          .header {
            padding: 0 16px;
            min-height: 60px;
          }

          .captcha-content {
            padding: 20px 12px;
            min-height: 100px;
          }

          #captcha-div {
            transform: scale(0.85);
            max-width: 280px;
          }
        }
      `}</style>
    </>
  );
}

export default Captcha;
