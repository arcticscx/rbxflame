import { createSignal, createEffect, Show, For } from 'solid-js';
import { authedAPI } from '../../util/api'; // Replace with your actual API utility
import Loader from '../Loader/loader';

function ChatHistoryModal(props) {
  const [messages, setMessages] = createSignal([]);
  const [loading, setLoading] = createSignal(true);
  const [error, setError] = createSignal(null);
  const [search, setSearch] = createSignal('');
  const [page, setPage] = createSignal(1);
  const [pageSize, setPageSize] = createSignal(25);
  const [totalCount, setTotalCount] = createSignal(0);
  const [totalPages, setTotalPages] = createSignal(1);

  createEffect(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await authedAPI(
        `/admin/users/chatmessages/${
          props.userId
        }?search=${search()}&page=${page()}&pageSize=${pageSize()}`,
        'GET'
      );
      if (response && response.messages && Array.isArray(response.messages)) {
        setMessages(response.messages);
        setTotalCount(response.totalCount);
        setTotalPages(Math.ceil(response.totalCount / pageSize()));
      } else {
        setMessages([]);
        setTotalCount(0);
        setTotalPages(1);
      }
    } catch (e) {
      setError('Failed to load chat history');
      console.error(e);
    } finally {
      setLoading(false);
    }
  });

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1); // Reset to the first page on new search
    fetchMessages();
  };

  const fetchMessages = async () => {
    setLoading(true);
    try {
      const response = await authedAPI(
        `/admin/users/chatmessages/${
          props.userId
        }?search=${search()}&page=${page()}&pageSize=${pageSize()}`,
        'GET'
      );
      if (response && response.messages && Array.isArray(response.messages)) {
        setMessages(response.messages);
        setTotalCount(response.totalCount);
        setTotalPages(Math.ceil(response.totalCount / pageSize()));
      } else {
        setMessages([]);
        setTotalCount(0);
        setTotalPages(1);
      }
    } catch (e) {
      setError('Failed to load chat history');
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div class="chat-history-modal" onClick={() => props.close()}>
      <div class="modal-content" onClick={(e) => e.stopPropagation()}>
        <div class="header">
          <h2>{props.username}'s Chat History</h2>
          <button class="close-button" onClick={() => props.close()}>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="12"
              height="12"
              viewBox="0 0 12 12"
              fill="none"
            >
              <path
                d="M6 5.293l4.707-4.707a1 1 0 0 1 1.414 1.414L7.414 6 12.121 10.707a1 1 0 0 1-1.414 1.414L6 7.414 1.293 12.121a1 1 0 0 1-1.414-1.414L4.586 6 .879 1.293A1 1 0 0 1 2.293-.121L6 4.293 6 5.293z"
                fill="#a5a5a5"
              />
            </svg>
          </button>
        </div>
        <div class="content">
          <form onSubmit={handleSearch} class="search-form">
            <input
              type="text"
              placeholder="Search messages"
              value={search()}
              onInput={(e) => setSearch(e.target.value)}
            />
            <button type="submit">Search</button>
          </form>
          <Show
            when={loading()}
            fallback={
              <Show
                when={error()}
                fallback={
                  <Show
                    when={messages().length > 0}
                    fallback={<p class="no-messages">No messages found.</p>}
                  >
                    <For each={messages()}>
                      {(message) => (
                        <div class="message-item" key={message.id}>
                          <code>
                            <strong>
                              ({new Date(message.createdAt).toLocaleString()})
                            </strong>{' '}
                            <b class="message-item-text">{message.content}</b>
                          </code>
                        </div>
                      )}
                    </For>
                  </Show>
                }
              >
                <p>{error()}</p>
              </Show>
            }
          >
            <Loader />
          </Show>
        </div>
        <div class="pagination">
          <button disabled={page() <= 1} onClick={() => setPage((p) => p - 1)}>
            Previous
          </button>
          <span class="page-info">
            Page {page()} of {totalPages()}
          </span>
          <button
            disabled={page() >= totalPages()}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </button>
        </div>
      </div>
      <style jsx>{`
        .chat-history-modal {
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
          font-family: 'Montserrat', sans-serif;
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
          color: #fff;
          padding: 32px;
          border-radius: 12px;
          width: 85%;
          max-width: 900px;
          box-shadow: 0px 8px 32px rgba(0, 0, 0, 0.5);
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
        }
        .close-button {
          background: transparent;
          border: none;
          cursor: pointer;
          padding: 0;
        }
        .close-button svg {
          fill: #a5a5a5;
        }
        .content {
          max-height: 500px;
          overflow-y: auto;
          transition: max-height 0.3s ease;
        }
        .search-form {
          margin-bottom: 20px;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        .search-form input {
          width: 88%;
          padding: 8px;
          border: 1px solid #ccc;
          border-radius: 4px;
          font-family: 'Montserrat', sans-serif;
        }
        .search-form button {
          padding: 10px 20px;
          border: none;
          border-radius: 6px;
          background: #ff8c32;
          color: white;
          cursor: pointer;
          font-family: 'Montserrat', sans-serif;
          font-weight: 600;
          transition: all 0.2s ease;
        }
        .search-form button:hover {
          background: #ff9d4d;
        }
        .no-messages {
          text-align: center;
          color: #a5a5a5;
        }
        .message-item {
          margin-bottom: 15px;
          transition: background-color 0.3s ease;
        }
        .message-item:hover {
          background-color: #2c2f45;
        }
        .pagination {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-top: 20px;
        }
        .pagination button {
          padding: 10px 20px;
          border: none;
          border-radius: 6px;
          background: #ff8c32;
          color: white;
          cursor: pointer;
          font-family: 'Montserrat', sans-serif;
          font-weight: 600;
          transition: all 0.2s ease;
        }
        .pagination button:hover {
          background: #ff9d4d;
        }
        .pagination button:disabled {
          background: #ccc;
          cursor: not-allowed;
        }
        .page-info {
          color: #fff;
          font-size: 16px;
        }
        code {
          background-color: #40444b;
          color: #dcdcdc;
          padding: 2px 4px;
          border-radius: 4px;
          font-family: 'Fira Code', 'Courier New', monospace;
          font-size: 14px;
        }
      `}</style>
    </div>
  );
}

export default ChatHistoryModal;
