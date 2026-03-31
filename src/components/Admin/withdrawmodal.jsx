import { createSignal, createEffect, Show, For } from 'solid-js';
import { authedAPI, createNotification } from '../../util/api';

function WithdrawalModal(props) {
  const [tickets, setTickets] = createSignal([]);
  const [selectedTicket, setSelectedTicket] = createSignal(null);

  createEffect(async () => {
    try {
      const response = await authedAPI(
        `/admin/users/${props?.userId}/withdrawal-tickets`,
        'GET',
        null
      );
      setTickets(response?.tickets || []);
    } catch (e) {
      console.error(e);
    }
  });

  async function fetchWithdrawals() {
    const response = await authedAPI(
      `/admin/users/${props?.userId}/withdrawal-tickets`,
      'GET',
      null
    );
    setTickets(response?.tickets || []);
  }

  function getStatusColor(status) {
    switch (status) {
      case 'pending':
        return '#ffa500';
      case 'processing':
        return '#00bfff';
      case 'completed':
        return '#00ff00';
      case 'cancelled':
        return '#ff0000';
      default:
        return '#7e8495';
    }
  }

  return (
    <div class="withdrawal-modal" onClick={() => props.close()}>
      <div class="modal-content" onClick={(e) => e.stopPropagation()}>
        <div class="header">
          <h2>Manage Withdrawals</h2>
          <button class="exit Button__Secondary" onClick={() => props.close()}>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="10"
              height="8"
              viewBox="0 0 10 8"
              fill="none"
            >
              <path
                d="M3.9497 0.447999L5.21006 1.936L6.45216 0.447999C6.68353 0.149333 6.95752 0 7.27413 0H9.6122C9.79486 0 9.90445 0.0533333 9.94099 0.16C9.9897 0.256 9.95925 0.362666 9.84966 0.48L6.79921 3.968L9.88619 7.52C9.99578 7.63733 10.0262 7.74933 9.97752 7.856C9.94099 7.952 9.83139 8 9.64873 8H6.96361C6.68353 8 6.40954 7.85067 6.14163 7.552L4.863 6.048L3.58438 7.552C3.31647 7.85067 3.04857 8 2.78067 8H0.351272C0.180788 8 0.071191 7.952 0.0224814 7.856C-0.0262283 7.74933 0.00421525 7.63733 0.113812 7.52L3.27385 3.936L0.296473 0.48C0.186876 0.362666 0.150344 0.256 0.186876 0.16C0.235586 0.0533333 0.351272 0 0.533933 0H3.10946C3.42607 0 3.70615 0.149333 3.9497 0.447999Z"
                fill="#FFF"
              />
            </svg>
          </button>
        </div>
        <div class="content">
          {/* Withdrawal Tickets */}
          <Show when={tickets().length > 0}>
            <div class="section">
              <h3>Withdrawal Tickets</h3>
              <For each={tickets()}>
                {(ticket) => (
                  <div class="ticket-card">
                    <div class="ticket-header">
                      <div class="ticket-id">
                        <span class="label">Ticket #</span>
                        <span class="value">{ticket.ticketId}</span>
                        <span
                          class="game-badge"
                          style={{
                            'background-color':
                              ticket.game === 'SD' ? '#ff8c32' : '#4CAF50',
                            'margin-left': '8px',
                          }}
                        >
                          {ticket.game || 'SAB'}
                        </span>
                      </div>
                      <div
                        class="ticket-status"
                        style={{ color: getStatusColor(ticket.status) }}
                      >
                        {ticket.status.toUpperCase()}
                      </div>
                    </div>

                    <div class="ticket-info">
                      <div class="info-row">
                        <span class="info-label">Total Value:</span>
                        <span class="info-value">
                          {Number(ticket.totalValue).toLocaleString()} coins
                        </span>
                      </div>
                      <div class="info-row">
                        <span class="info-label">Items:</span>
                        <span class="info-value">{ticket.itemCount} items</span>
                      </div>
                      <div class="info-row">
                        <span class="info-label">Created:</span>
                        <span class="info-value">
                          {new Date(ticket.createdAt).toLocaleString()}
                        </span>
                      </div>
                      <Show when={ticket.processedAt}>
                        <div class="info-row">
                          <span class="info-label">Processed:</span>
                          <span class="info-value">
                            {new Date(ticket.processedAt).toLocaleString()}
                          </span>
                        </div>
                      </Show>
                      <Show when={ticket.discordChannelId}>
                        <div class="info-row">
                          <span class="info-label">Discord Channel:</span>
                          <span class="info-value">
                            {ticket.discordChannelId}
                          </span>
                        </div>
                      </Show>
                    </div>

                    <Show when={selectedTicket() === ticket.id}>
                      <div class="ticket-details">
                        <h4>Items:</h4>
                        <div class="items-grid">
                          <For each={ticket.items}>
                            {(item) => (
                              <div class="item-card">
                                <Show when={item.imageUrl}>
                                  <img
                                    src={item.imageUrl}
                                    alt={item.itemName}
                                    class="item-image"
                                  />
                                </Show>
                                <div class="item-info">
                                  <div class="item-name">{item.itemName}</div>
                                  <div class="item-game">{item.game}</div>
                                  <div class="item-value">
                                    {Number(item.value).toLocaleString()} coins
                                  </div>
                                </div>
                              </div>
                            )}
                          </For>
                        </div>

                        <Show
                          when={
                            ticket.holderBotAssignments &&
                            ticket.holderBotAssignments.length > 0
                          }
                        >
                          <h4>Holder Bot Assignments:</h4>
                          <For each={ticket.holderBotAssignments}>
                            {(assignment) => (
                              <div class="holder-assignment">
                                <strong>{assignment.holderBotName}</strong> (
                                {assignment.holderBotId})
                                <div class="assigned-items">
                                  <For
                                    each={
                                      typeof assignment.itemsUsed === 'string'
                                        ? JSON.parse(assignment.itemsUsed)
                                        : assignment.itemsUsed
                                    }
                                  >
                                    {(item) => (
                                      <div class="assigned-item">
                                        • {item.name} x{item.quantity}
                                      </div>
                                    )}
                                  </For>
                                </div>
                              </div>
                            )}
                          </For>
                        </Show>
                      </div>
                    </Show>

                    <button
                      class="view-details-btn"
                      onClick={() =>
                        setSelectedTicket(
                          selectedTicket() === ticket.id ? null : ticket.id
                        )
                      }
                    >
                      {selectedTicket() === ticket.id
                        ? 'Hide Details'
                        : 'View Details'}
                    </button>
                  </div>
                )}
              </For>
            </div>
          </Show>

          <Show when={tickets().length === 0}>
            <p class="no-data">No withdrawals found.</p>
          </Show>
        </div>
      </div>
      <style jsx>{`
        .withdrawal-modal {
          position: fixed;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          background: rgba(0, 0, 0, 0.75);
          backdrop-filter: blur(10px);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1000;
          font-family: 'Montserrat';
          animation: fadeIn 0.2s ease;
        }
        @keyframes fadeIn {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }
        .modal-content {
          background: #191c25;
          border: 1px solid #2a2d38;
          padding: 32px;
          border-radius: 12px;
          width: 85%;
          max-width: 700px;
          box-shadow: 0px 8px 32px rgba(0, 0, 0, 0.5);
          color: #fff;
          overflow: hidden;
          position: relative;
          animation: bounceIn 0.3s ease;
        }
        @keyframes bounceIn {
          0% {
            transform: scale(0.9);
            opacity: 0;
          }
          50% {
            transform: scale(1.02);
          }
          100% {
            transform: scale(1);
            opacity: 1;
          }
        }
        .header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 20px;
          font-family: 'Montserrat';
        }

        .exit {
          width: 32px;
          height: 32px;
          background: transparent;
          border: 1px solid #2a2d38;
          border-radius: 6px;
          color: #7e8495;

          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: all 0.2s ease;
        }
        .exit:hover {
          background: #1f2229;
          border-color: #ff8c32;
          color: #ff8c32;
        }
        .exit svg path {
          fill: currentColor;
        }

        .content {
          max-height: 400px;
          overflow-y: auto;
        }
        .withdrawal-item {
          margin-bottom: 20px;
        }
        .withdrawal-details,
        .edit-form {
          display: flex;
          flex-direction: column;
        }
        .form-group {
          margin-bottom: 15px;
        }
        .form-group label {
          display: block;
          margin-bottom: 5px;
        }
        .form-group input,
        .form-group select {
          width: 100%;
          padding: 8px;
          border: 1px solid #ccc;
          border-radius: 4px;
          font-family: 'Montserrat';
        }
        .edit-button,
        .save-button,
        .cancel-button {
          padding: 10px 20px;
          border: none;
          border-radius: 6px;
          cursor: pointer;
          margin-right: 12px;
          font-family: 'Montserrat';
          font-size: 13px;
          font-weight: 600;
          margin-top: 12px;
          transition: all 0.2s ease;
        }
        .edit-button {
          background-color: #ff8c32;
          color: white;
        }
        .edit-button:hover {
          background-color: #ff9d4d;
        }
        .save-button {
          background-color: #05b427;
          color: white;
        }
        .save-button:hover {
          background-color: #06c82b;
        }
        .cancel-button {
          background-color: #e74c3c;
          color: white;
        }
        .cancel-button:hover {
          background-color: #ec6555;
        }
        .items-list {
          margin-top: 15px;
        }
        .items-list h3 {
          margin-bottom: 10px;
        }
        .items-list ul {
          list-style: none;
          padding: 0;
        }
        .items-list li {
          padding: 5px 0;
        }

        .section {
          margin-bottom: 30px;
        }

        .section h3 {
          font-size: 18px;
          margin-bottom: 15px;
          color: #fff;
          font-weight: 600;
        }

        .ticket-card {
          background: #1f2229;
          border: 1px solid #2a2d38;
          border-radius: 8px;
          padding: 20px;
          margin-bottom: 15px;
          transition: all 0.2s ease;
        }

        .ticket-card:hover {
          border-color: #34373e;
          background: #23262e;
        }

        .ticket-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 15px;
          padding-bottom: 15px;
          border-bottom: 1px solid #2a2d38;
        }

        .ticket-id {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .ticket-id .label {
          color: #7e8495;
          font-size: 14px;
        }

        .ticket-id .value {
          color: #fff;
          font-size: 18px;
          font-weight: 700;
        }

        .game-badge {
          padding: 4px 10px;
          border-radius: 4px;
          font-size: 11px;
          font-weight: 700;
          color: #fff;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }

        .ticket-status {
          font-size: 14px;
          font-weight: 700;
          padding: 6px 12px;
          border-radius: 6px;
          background: rgba(255, 255, 255, 0.05);
        }

        .ticket-info {
          display: flex;
          flex-direction: column;
          gap: 10px;
          margin-bottom: 15px;
        }

        .info-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .info-label {
          color: #7e8495;
          font-size: 13px;
        }

        .info-value {
          color: #fff;
          font-size: 13px;
          font-weight: 600;
        }

        .ticket-details {
          margin-top: 20px;
          padding-top: 20px;
          border-top: 1px solid #2a2d38;
        }

        .ticket-details h4 {
          color: #fff;
          font-size: 15px;
          margin-bottom: 12px;
        }

        .items-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
          gap: 12px;
          margin-bottom: 20px;
        }

        .item-card {
          background: #191c25;
          border: 1px solid #2a2d38;
          border-radius: 6px;
          padding: 12px;
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .item-image {
          width: 100%;
          height: 100px;
          object-fit: contain;
          background: #0f1117;
          border-radius: 4px;
        }

        .item-info {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .item-name {
          color: #fff;
          font-size: 13px;
          font-weight: 600;
        }

        .item-game {
          color: #7e8495;
          font-size: 11px;
          text-transform: uppercase;
        }

        .item-value {
          color: #ff8c32;
          font-size: 12px;
          font-weight: 600;
        }

        .holder-assignment {
          background: #191c25;
          border: 1px solid #2a2d38;
          border-radius: 6px;
          padding: 12px;
          margin-bottom: 10px;
        }

        .holder-assignment strong {
          color: #fff;
          font-size: 14px;
        }

        .assigned-items {
          margin-top: 8px;
          padding-left: 10px;
        }

        .assigned-item {
          color: #7e8495;
          font-size: 12px;
          margin: 4px 0;
        }

        .view-details-btn {
          width: 100%;
          padding: 10px 20px;
          border: 1px solid #2a2d38;
          background: #191c25;
          color: #ff8c32;
          border-radius: 6px;
          cursor: pointer;
          font-family: 'Montserrat';
          font-size: 13px;
          font-weight: 600;
          transition: all 0.2s ease;
        }

        .view-details-btn:hover {
          background: #1f2229;
          border-color: #ff8c32;
        }

        .no-data {
          text-align: center;
          color: #7e8495;
          padding: 40px 20px;
          font-size: 14px;
        }
      `}</style>
    </div>
  );
}

export default WithdrawalModal;
