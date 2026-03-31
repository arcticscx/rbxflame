import React from 'react';
import { useGame } from '../contexts/gamecontext';

export default function Maintenance() {
  const [game, setGame, getTheme] = useGame();

  return (
    <div className="maintenance-page">
      <div className="content-container">
        <div className="logo-container">
          <img src={getTheme().logo} alt={getTheme().name} className="logo" />
        </div>

        <div className="maintenance-card">
          <div className="icon-wrapper">
            <svg
              width="64"
              height="64"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M12 2L2 7V12C2 17.55 5.84 22.74 12 24C18.16 22.74 22 17.55 22 12V7L12 2Z"
                stroke="currentColor"
                stroke-width="1.5"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
              <path
                d="M12 8V13"
                stroke="currentColor"
                stroke-width="1.5"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
              <circle cx="12" cy="16" r="1" fill="currentColor" />
            </svg>
          </div>

          <h1 className="maintenance-title">Under Maintenance</h1>
          <p className="maintenance-subtitle">
            We're currently performing scheduled maintenance to improve your
            experience.
          </p>

          <div className="info-box">
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <circle
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                stroke-width="1.5"
              />
              <path
                d="M12 8V12L14.5 14.5"
                stroke="currentColor"
                stroke-width="1.5"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
            <span>
              We'll be back online shortly. Thank you for your patience.
            </span>
          </div>
        </div>
      </div>

      <style jsx>{`
        .maintenance-page {
          position: fixed;
          inset: 0;
          background: #0f1117;
          display: flex;
          flex-direction: column;
          justify-content: center;
          align-items: center;
          z-index: 9999;
          padding: 20px;
          font-family: 'Montserrat', sans-serif;
        }

        .content-container {
          max-width: 600px;
          width: 100%;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 32px;
        }

        .logo-container {
          display: flex;
          justify-content: center;
          align-items: center;
          width: 100%;
        }

        .logo {
          height: 60px;
          width: auto;
          object-fit: contain;
          display: block;
          margin: 0 auto;
          transform: translateX(8px);
        }

        .maintenance-card {
          width: 100%;
          background: #191c25;
          border: 1px solid #2a2d38;
          border-radius: 12px;
          padding: 48px 32px;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 24px;
          text-align: center;
          box-shadow: 0 4px 24px rgba(0, 0, 0, 0.4);
        }

        .icon-wrapper {
          width: 80px;
          height: 80px;
          background: rgba(var(--primary-color-rgb), 0.1);
          border: 2px solid rgba(var(--primary-color-rgb), 0.3);
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          color: var(--primary-color);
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

        .maintenance-title {
          color: #ffffff;
          font-size: 28px;
          font-weight: 700;
          margin: 0;
          letter-spacing: -0.5px;
        }

        .maintenance-subtitle {
          color: #b8bcc8;
          font-size: 16px;
          font-weight: 500;
          line-height: 1.6;
          margin: 0;
          max-width: 450px;
        }

        .info-box {
          width: 100%;
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 16px 20px;
          background: #1f2229;
          border: 1px solid #2a2d38;
          border-left: 3px solid var(--primary-color);
          border-radius: 8px;
          color: #b8bcc8;
          font-size: 14px;
          font-weight: 500;
        }

        .info-box svg {
          flex-shrink: 0;
          color: var(--primary-color);
        }

        .info-box span {
          text-align: left;
        }

        @media only screen and (max-width: 600px) {
          .maintenance-card {
            padding: 32px 24px;
          }

          .maintenance-title {
            font-size: 24px;
          }

          .maintenance-subtitle {
            font-size: 14px;
          }

          .info-box {
            flex-direction: column;
            text-align: center;
          }

          .info-box span {
            text-align: center;
          }

          .logo {
            height: 50px;
          }
        }
      `}</style>
    </div>
  );
}
