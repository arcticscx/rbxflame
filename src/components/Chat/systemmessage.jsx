function SystemMessage(props) {
  return (
    <>
      <div class="system-message-container">
        <div class="message-header">
          <div class="icon-wrapper">
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"
                fill="url(#orangeGradient)"
              />
              <defs>
                <linearGradient
                  id="orangeGradient"
                  x1="0%"
                  y1="0%"
                  x2="100%"
                  y2="0%"
                >
                  <stop
                    offset="0%"
                    style="stop-color:var(--primary-color);stop-opacity:1"
                  />
                  <stop
                    offset="100%"
                    style="stop-color:var(--secondary-color);stop-opacity:1"
                  />
                </linearGradient>
              </defs>
            </svg>
          </div>
          <span class="username">SYSTEM</span>
        </div>
        <div class="message-content">{props?.content}</div>
      </div>

      <style jsx>{`
        .system-message-container {
          width: 100%;
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .message-header {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .icon-wrapper {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 20px;
          height: 20px;
          flex-shrink: 0;
        }

        .username {
          font-family: 'Montserrat', sans-serif;
          font-weight: 700;
          font-size: 14px;
          background: linear-gradient(
            90deg,
            var(--primary-color) 0%,
            var(--secondary-color) 100%
          );
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }

        .message-content {
          font-family: 'Montserrat', sans-serif;
          font-weight: 500;
          font-size: 14px;
          line-height: 1.5;
          color: #ffffff;
          background: rgba(var(--primary-color-rgb), 0.1);
          border-left: 3px solid var(--secondary-color);
          border-radius: 4px;
          padding: 12px 14px;
          word-wrap: break-word;
        }
      `}</style>
    </>
  );
}

export default SystemMessage;
