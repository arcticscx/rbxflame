import { useSearchParams } from '@solidjs/router';

function StreakMessage(props) {
  const [params, setParams] = useSearchParams();
  const data =
    typeof props.content === 'string'
      ? JSON.parse(props.content)
      : props.content;

  const renderWinStreak = () => (
    <div class="streak-container win-streak">
      <div class="streak-content">
        <img
          src={`${import.meta.env.VITE_SERVER_URL}/user/${data.userId}/img`}
          alt={data.username}
          class="user-avatar avatar-clickable"
          onClick={() => setParams({ user: data.userId })}
        />
        <div class="streak-details">
          <span class="username">{data.username}</span>
          <span class="streak-text">
            is on a <strong>{data.streak} win</strong> streak!
          </span>
        </div>
        <div class="streak-icon-right fire-icon">
          <svg width="34" height="34" viewBox="0 0 24 24" fill="currentColor">
            <path d="M17.66 11.2C17.43 10.9 17.15 10.64 16.89 10.38C16.22 9.78 15.46 9.35 14.82 8.72C13.33 7.26 13 4.85 13.95 3C13 3.23 12.17 3.75 11.46 4.32C8.87 6.4 7.85 10.07 9.07 13.22C9.11 13.32 9.15 13.42 9.15 13.55C9.15 13.77 9 13.97 8.8 14.05C8.57 14.15 8.33 14.09 8.14 13.93C8.08 13.88 8.04 13.83 8 13.76C6.87 12.33 6.69 10.28 7.45 8.64C5.78 10 4.87 12.3 5 14.47C5.06 14.97 5.12 15.47 5.29 15.97C5.43 16.57 5.7 17.17 6 17.7C7.08 19.43 8.95 20.67 10.96 20.92C13.1 21.19 15.39 20.8 17.03 19.32C18.86 17.66 19.5 15 18.56 12.72L18.43 12.46C18.22 12 17.66 11.2 17.66 11.2M14.5 17.5C14.22 17.74 13.76 18 13.4 18.1C12.28 18.5 11.16 17.94 10.5 17.28C11.69 17 12.4 16.12 12.61 15.23C12.78 14.43 12.46 13.77 12.33 13C12.21 12.26 12.23 11.63 12.5 10.94C12.69 11.32 12.89 11.7 13.13 12C13.9 13 15.11 13.44 15.37 14.8C15.41 14.94 15.43 15.08 15.43 15.23C15.46 16.05 15.1 16.95 14.5 17.5H14.5Z" />
          </svg>
        </div>
      </div>
    </div>
  );

  const renderStreakBreak = () => (
    <div class="streak-container streak-break">
      <div class="streak-content">
        <div class="dual-avatars">
          <img
            src={`${import.meta.env.VITE_SERVER_URL}/user/${data.winnerId}/img`}
            alt={data.winner}
            class="user-avatar avatar-clickable"
            onClick={() => setParams({ user: data.winnerId })}
          />
          <div class="vs-divider">VS</div>
          <img
            src={`${import.meta.env.VITE_SERVER_URL}/user/${data.loserId}/img`}
            alt={data.loser}
            class="user-avatar avatar-clickable"
            onClick={() => setParams({ user: data.loserId })}
          />
        </div>
        <div class="streak-details">
          <span class="break-text">
            <strong>{data.winner}</strong> has broken{' '}
            <strong>{data.loser}'s</strong>{' '}
            <span class="no-wrap">
              <span class="streak-number-red">{data.streak}</span> win streak
            </span>
          </span>
        </div>
        <div class="streak-icon-right break-icon">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12,2C6.47,2 2,6.47 2,12C2,17.53 6.47,22 12,22A10,10 0 0,0 22,12C22,6.47 17.5,2 12,2M12,20A8,8 0 0,1 4,12A8,8 0 0,1 12,4A8,8 0 0,1 20,12A8,8 0 0,1 12,20M16.18,7.76L15.12,8.82L14.06,7.76L13,8.82L14.06,9.88L13,10.94L14.06,12L15.12,10.94L16.18,12L17.24,10.94L16.18,9.88L17.24,8.82L16.18,7.76M7.82,12L8.88,10.94L9.94,12L11,10.94L9.94,9.88L11,8.82L9.94,7.76L8.88,8.82L7.82,7.76L6.76,8.82L7.82,9.88L6.76,10.94L7.82,12M12,14C9.67,14 7.69,15.46 6.89,17.5H17.11C16.31,15.46 14.33,14 12,14Z" />
          </svg>
        </div>
      </div>
    </div>
  );

  const renderColorStreak = () => (
    <div class={`streak-container color-streak ${data.color}`}>
      <div class="streak-content">
        <img
          src={`/assets/icons/${data.color === 'orange' ? 'orangecoin' : 'bluecoin'}.png`}
          alt={`${data.color} coin`}
          class="color-coin-image"
        />
        <div class="streak-details">
          <span class="color-streak-title">{data.message}</span>
          <span class="color-streak-info">
            <span class="no-wrap">
              {data.color === 'orange' ? 'FIRE' : 'ICE'} has won{' '}
              <span class="streak-number-color">{data.streak}</span>
            </span>{' '}
            times in a row!
          </span>
        </div>
      </div>
    </div>
  );

  const renderLoseStreak = () => (
    <div class="streak-container lose-streak">
      <div class="streak-content">
        <img
          src={`${import.meta.env.VITE_SERVER_URL}/user/${data.userId}/img`}
          alt={data.username}
          class="user-avatar avatar-clickable"
          onClick={() => setParams({ user: data.userId })}
        />
        <div class="streak-details">
          <span class="username">{data.username}</span>
          <span class="streak-text">
            is on a <strong>{data.streak} loss</strong> streak!
          </span>
        </div>
        <div class="streak-icon-right lose-icon">
          <svg width="24" height="24" viewBox="0 0 16 16" fill="currentColor">
            <path d="M8 15A7 7 0 1 1 8 1a7 7 0 0 1 0 14m0 1A8 8 0 1 0 8 0a8 8 0 0 0 0 16" />
            <path d="M4.646 4.646a.5.5 0 0 1 .708 0L8 7.293l2.646-2.647a.5.5 0 0 1 .708.708L8.707 8l2.647 2.646a.5.5 0 0 1-.708.708L8 8.707l-2.646 2.647a.5.5 0 0 1-.708-.708L7.293 8 4.646 5.354a.5.5 0 0 1 0-.708" />
          </svg>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {data.type === 'winstreak' && renderWinStreak()}
      {data.type === 'streakbreak' && renderStreakBreak()}
      {data.type === 'losestreak' && renderLoseStreak()}
      {data.type === 'colorstreak' && renderColorStreak()}

      <style jsx>{`
        .streak-container {
          margin: 4px 0;
          padding: 10px 12px;
          border-radius: 7px;
          background: rgba(23, 25, 35, 0.6);
          border: 1px solid;
          animation: slideInUp 0.3s ease;
        }

        @keyframes slideInUp {
          from {
            opacity: 0;
            transform: translateY(5px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .streak-content {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .user-avatar {
          width: 36px;
          height: 36px;
          border-radius: 50%;
          border: 2px solid;
          border-color: rgba(255, 255, 255, 0.2);
          object-fit: cover;
          flex-shrink: 0;
        }

        .avatar-clickable {
          cursor: pointer;
          transition: transform 0.2s ease;
        }

        .avatar-clickable:hover {
          transform: scale(1.1);
        }

        .streak-details {
          display: flex;
          flex-direction: column;
          gap: 2px;
          flex: 1;
          min-width: 0;
        }

        .streak-icon-right {
          width: 36px;
          height: 36px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 6px;
          background: rgba(0, 0, 0, 0.3);
          flex-shrink: 0;
        }

        .streak-icon-right svg {
          width: 26px;
          height: 26px;
        }

        .username {
          font-family: 'Montserrat', sans-serif;
          font-weight: 700;
          font-size: 15px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          max-width: 150px;
        }

        .streak-text {
          font-family: 'Montserrat', sans-serif;
          font-size: 14px;
          opacity: 0.9;
        }

        .streak-text strong {
          font-weight: 600;
        }

        /* Win Streak */
        .win-streak {
          border-color: #10b981;
          background: linear-gradient(
            135deg,
            rgba(16, 185, 129, 0.1),
            rgba(5, 150, 105, 0.08)
          );
        }

        .win-streak .fire-icon {
          background: rgba(16, 185, 129, 0.15);
          color: #6ee7b7;
        }

        .win-streak .streak-label,
        .win-streak .username {
          color: #10b981;
        }

        .win-streak .streak-text {
          color: #6ee7b7;
        }

        /* Lose Streak */
        .lose-streak {
          border-color: #ef4444;
          background: linear-gradient(
            135deg,
            rgba(239, 68, 68, 0.12),
            rgba(220, 38, 38, 0.1)
          );
        }

        .lose-streak .lose-icon {
          background: rgba(239, 68, 68, 0.15);
          color: #fca5a5;
        }

        .lose-streak .username {
          color: #ef4444;
        }

        .lose-streak .streak-text {
          color: #fca5a5;
        }

        /* Streak Break */
        .streak-break {
          border-color: #a855f7;
          background: linear-gradient(
            135deg,
            rgba(168, 85, 247, 0.12),
            rgba(147, 51, 234, 0.08)
          );
          padding: 12px 14px;
        }

        .streak-break .break-icon {
          background: rgba(168, 85, 247, 0.15);
          color: #fff;
        }

        .streak-break .break-text {
          color: #e9d5ff;
          font-size: 13px;
          line-height: 1.4;
        }

        .streak-break .break-text strong {
          color: #faf5ff;
          font-weight: 600;
          max-width: 120px;
          display: inline-block;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          vertical-align: bottom;
        }

        .streak-break .white-text {
          color: #fef2f2;
        }

        .streak-break .no-wrap {
          white-space: nowrap;
        }

        .streak-break .streak-number-red {
          color: #c084fc;
          font-weight: 600;
        }

        .dual-avatars {
          display: flex;
          align-items: center;
          gap: 6px;
          flex-shrink: 0;
        }

        .dual-avatars .user-avatar {
          width: 32px;
          height: 32px;
          border-color: rgba(255, 255, 255, 0.2);
        }

        .vs-divider {
          font-size: 8px;
          font-weight: 700;
          color: rgba(255, 255, 255, 0.5);
          letter-spacing: 0.5px;
          padding: 0 1px;
        }

        /* Color Streak */
        .color-streak.orange {
          border-color: #f97316;
          background: linear-gradient(
            135deg,
            rgba(249, 115, 22, 0.12),
            rgba(234, 88, 12, 0.08)
          );
        }

        .color-streak.blue {
          border-color: #3b82f6;
          background: linear-gradient(
            135deg,
            rgba(59, 130, 246, 0.12),
            rgba(37, 99, 235, 0.08)
          );
        }

        .color-coin-image {
          width: 42px;
          height: 42px;
          object-fit: contain;
          flex-shrink: 0;
        }

        .color-streak-title {
          font-family: 'Montserrat', sans-serif;
          font-weight: 700;
          font-size: 15px;
        }

        .color-streak.orange .color-streak-title {
          color: #f97316;
        }

        .color-streak.blue .color-streak-title {
          color: #3b82f6;
        }

        .color-streak-info {
          font-family: 'Montserrat', sans-serif;
          font-size: 13px;
          opacity: 0.9;
        }

        .color-streak.orange .color-streak-info {
          color: #fed7aa;
        }

        .color-streak.blue .color-streak-info {
          color: #bfdbfe;
        }

        .streak-number-color {
          font-weight: 600;
        }

        .color-streak.orange .streak-number-color {
          color: #fb923c;
        }

        .color-streak.blue .streak-number-color {
          color: #60a5fa;
        }

        .coin-icon {
          width: 28px;
          height: 28px;
          object-fit: contain;
        }

        .color-streak .streak-icon-right {
          background: rgba(0, 0, 0, 0.3);
        }

        .no-wrap {
          white-space: nowrap;
        }

        .color-streak.orange .color-icon {
          background: transparent;
          color: #f97316;
        }

        .color-streak.blue .color-icon {
          background: transparent;
          color: #3b82f6;
        }

        .color-streak.orange .streak-label,
        .color-streak.orange .color-name,
        .color-streak.orange .streak-number {
          color: #f97316;
        }

        .color-streak.blue .streak-label,
        .color-streak.blue .color-name,
        .color-streak.blue .streak-number {
          color: #3b82f6;
        }

        .streak-number {
          font-family: 'Montserrat', sans-serif;
          font-weight: 600;
          font-size: 13px;
        }

        .streak-number.huge {
          font-size: 20px;
          line-height: 1;
        }
      `}</style>
    </>
  );
}

export default StreakMessage;
