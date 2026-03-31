import { useSearchParams } from '@solidjs/router';

function TipMessage(props) {
  const [params, setParams] = useSearchParams();
  const data =
    typeof props.content === 'string'
      ? JSON.parse(props.content)
      : props.content;

  return (
    <>
      <div class="tip-container">
        <div class="tip-content">
          <div class="tip-avatars">
            <img
              src={`${import.meta.env.VITE_SERVER_URL}/user/${data.fromUserId}/img`}
              alt={data.fromUsername}
              class="tip-avatar from-avatar avatar-clickable"
              onClick={() => setParams({ user: data.fromUserId })}
            />
            <div class="tip-arrow">
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="currentColor"
              >
                <path d="M4,11V13H16L10.5,18.5L11.92,19.92L19.84,12L11.92,4.08L10.5,5.5L16,11H4Z" />
              </svg>
            </div>
            <img
              src={`${import.meta.env.VITE_SERVER_URL}/user/${data.toUserId}/img`}
              alt={data.toUsername}
              class="tip-avatar to-avatar avatar-clickable"
              onClick={() => setParams({ user: data.toUserId })}
            />
          </div>
          <div class="tip-details">
            <span class="tip-text">
              <strong class="from-username">{data.fromUsername}</strong>{' '}
              <span class="tipped-word">tipped</span>{' '}
              <strong class="to-username">{data.toUsername}</strong>
            </span>
            <div class="tip-item-info">
              <img
                src={data.itemImage}
                alt={data.itemName}
                class="tip-item-image"
              />
              <div class="tip-item-details">
                <span class="tip-item-name">{data.itemName}</span>
                <span class="tip-item-value">{data.itemValue} value</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <style jsx>{`
        .tip-container {
          margin: 4px 0;
          padding: 12px 14px;
          border-radius: 7px;
          background: linear-gradient(
            135deg,
            rgba(245, 158, 11, 0.12),
            rgba(217, 119, 6, 0.08)
          );
          border: 1px solid #f59e0b;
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

        .tip-content {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .tip-avatars {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-shrink: 0;
        }

        .tip-avatar {
          width: 36px;
          height: 36px;
          border-radius: 50%;
          border: 2px solid rgba(245, 158, 11, 0.4);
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

        .tip-arrow {
          color: #fbbf24;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .tip-details {
          display: flex;
          flex-direction: column;
          gap: 6px;
          flex: 1;
          min-width: 0;
        }

        .tip-text {
          font-family: 'Montserrat', sans-serif;
          font-size: 13px;
          color: #fef3c7;
        }

        .from-username,
        .to-username {
          color: #fffbeb;
          font-weight: 600;
        }

        .tipped-word {
          color: #fbbf24;
          font-weight: 500;
        }

        .tip-item-info {
          display: flex;
          align-items: center;
          gap: 8px;
          background: rgba(0, 0, 0, 0.25);
          padding: 6px 8px;
          border-radius: 5px;
        }

        .tip-item-image {
          width: 32px;
          height: 32px;
          border-radius: 4px;
          object-fit: cover;
          border: 1px solid rgba(245, 158, 11, 0.3);
        }

        .tip-item-details {
          display: flex;
          flex-direction: column;
          gap: 1px;
          min-width: 0;
        }

        .tip-item-name {
          font-family: 'Montserrat', sans-serif;
          font-size: 12px;
          font-weight: 600;
          color: #fffbeb;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .tip-item-value {
          font-family: 'Montserrat', sans-serif;
          font-size: 11px;
          color: #fbbf24;
        }
      `}</style>
    </>
  );
}

export default TipMessage;
