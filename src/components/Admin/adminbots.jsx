import { createResource, createSignal, For, Show } from 'solid-js';
import { authedAPI, createNotification } from '../../util/api';
import Loader from '../Loader/loader';
import { useSearchParams } from '@solidjs/router';
import BotModal from './botmodal';
import Pagination from '../Pagination/pagination';
import { addPage } from '../../util/pagination';

function AdminBots(props) {
  let loadedPages = new Set();
  const [total, setTotal] = createSignal(1);
  const [page, setPage] = createSignal(1);
  const [isLoading, setIsLoading] = createSignal(true);
  const [showAddBot, setShowAddBot] = createSignal(false);
  const [botName, setBotName] = createSignal('');
  const [robloxId, setRobloxId] = createSignal('');
  const [game, setGame] = createSignal('');
  const [imageUrl, setImageUrl] = createSignal('');
  const [privateServerUrl, setPrivateServerUrl] = createSignal('');
  const [params, setParams] = useSearchParams();
  const [bots, setBots] = createSignal([], { equals: false });
  const [botsResource, { mutate: mutateBots, refetch: refetchBots }] =
    createResource(() => params?.search || '', fetchBots);
  const [bot, { mutate: mutateBot, refetch: refetchBot }] = createResource(
    () => params.id,
    fetchBot
  );

  async function fetchBots(search) {
    try {
      setPage(+params?.page || 1);
      let response = await authedAPI(
        `/admin/bots?page=${page()}${search ? `&search=${search}` : ''}`,
        'GET',
        null
      );
      if (response && response.success) {
        setTotal(response.totalPages);
        setBots(response.tradeBots);
      } else {
        setBots([]);
        setTotal(0);
      }
      setIsLoading(false);
      return mutateBots(response);
    } catch (e) {
      console.log(e);
      setBots([]);
      setTotal(0);
      setIsLoading(false);
      return mutateBots(null);
    }
  }

  async function loadPage() {
    if (isLoading()) return;
    setIsLoading(true);
    setParams({ page: page() });

    let moreData = await authedAPI(
      `/admin/bots?page=${page()}${
        params?.search ? `&search=${params?.search}` : ''
      }`,
      'GET',
      null
    );
    if (moreData && moreData.success) {
      addPage(moreData.data, page(), setBots);
      setTotal(moreData.totalPages);
      loadedPages.add(page());
    } else {
      setBots([]);
      setTotal(0);
    }
    setIsLoading(false);
  }

  async function fetchBot(id) {
    try {
      if (!id) {
        return mutateBot(null);
      }
      let response = await authedAPI(`/admin/bots/${id}`, 'GET', null);
      return mutateBot(response);
    } catch (e) {
      console.log(e);
      return mutateBot(null);
    }
  }

  function closeBotModal() {
    setParams({ id: null });
    mutateBot(null);
  }

  async function handleUpdatePrivateServer(botId, url) {
    try {
      let response = await authedAPI(
        `/admin/bots/${botId}/privateServer`,
        'POST',
        JSON.stringify({ privateServerUrl: url }),
        true
      );
      if (response.success) {
        createNotification(
          'success',
          'Private server URL updated successfully.'
        );
        refetchBots();
      }
    } catch (error) {
      createNotification('error', 'Failed to update private server URL.');
    }
  }

  async function handleToggleStatus(botId, currentStatus) {
    const action = currentStatus === 'enabled' ? 'disable' : 'enable';
    try {
      const response = await authedAPI(
        `/admin/bots/${botId}/${action}`,
        'POST',
        null,
        true
      );
      if (response.success) {
        createNotification('success', `Bot ${action}d successfully.`);
        refetchBots();
      }
    } catch (error) {
      createNotification('error', `Failed to ${action} bot.`);
    }
  }

  async function handleUpdateGame(botId, newGame) {
    try {
      let response = await authedAPI(
        `/admin/bots/${botId}/update-game`,
        'POST',
        JSON.stringify({ game: newGame }),
        true
      );
      if (response.success) {
        createNotification('success', 'Game updated successfully.');
        refetchBots();
      }
    } catch (error) {
      createNotification('error', 'Failed to update game.');
    }
  }

  async function handleAddBot() {
    try {
      if (
        !botName().trim() ||
        !robloxId().trim() ||
        !game().trim() ||
        !imageUrl().trim()
      )
        return;

      const res = await authedAPI(
        '/admin/bots/add',
        'POST',
        JSON.stringify({
          name: botName(),
          robloxId: robloxId(),
          game: game(),
          image_url: imageUrl(),
          privateServerUrl: privateServerUrl(),
        }),
        true
      );

      if (res.success) {
        createNotification('success', 'Bot added successfully.');
        setShowAddBot(false);
        setBotName('');
        setRobloxId('');
        setGame('');
        setImageUrl('');
        setPrivateServerUrl('');
        refetchBots();
      } else {
        createNotification('error', res.message || 'Failed to add bot.');
      }
    } catch (e) {
      createNotification('error', e?.message || 'Failed to add bot.');
    }
  }

  return (
    <>
      {params.id && (
        <BotModal bot={bot()} loading={bot.loading} close={closeBotModal} />
      )}

      <Show when={showAddBot()}>
        <div class="modal-backdrop">
          <div class="modal">
            <h2>Add New Bot</h2>
            <input
              placeholder="Bot Name"
              value={botName()}
              onInput={(e) => setBotName(e.target.value)}
            />
            <input
              placeholder="Roblox ID"
              value={robloxId()}
              onInput={(e) => setRobloxId(e.target.value)}
            />
            <input
              placeholder="Game"
              value={game()}
              onInput={(e) => setGame(e.target.value)}
            />
            <input
              placeholder="Image URL"
              value={imageUrl()}
              onInput={(e) => setImageUrl(e.target.value)}
            />
            <input
              placeholder="Private Server URL"
              value={privateServerUrl()}
              onInput={(e) => setPrivateServerUrl(e.target.value)}
            />
            <div class="modal-buttons">
              <button class="button-blue" onClick={handleAddBot}>
                ADD BOT
              </button>
              <button class="button-red" onClick={() => setShowAddBot(false)}>
                CANCEL
              </button>
            </div>
          </div>
        </div>
      </Show>

      <div className="content">
        <div className="bots-wrapper">
          <div className="table-header">
            <div className="table-column">
              <p>NAME</p>
            </div>

            <div className="table-column">
              <p>BOT ID</p>
            </div>

            <div className="table-column">
              <p>ACTIONS</p>
              <button
                className="button-blue"
                onClick={() => setShowAddBot(true)}
              >
                ADD BOT
              </button>
            </div>
          </div>

          <Show when={!botsResource.loading} fallback={<Loader />}>
            <div className="bots">
              <For each={bots()}>
                {(bot) => (
                  <div className="table-data">
                    <div className="table-column">
                      <img src={bot.image_url} height="30" />
                      <p class="white">{bot.name || 'Unnamed Bot'}</p>
                    </div>
                    <div className="table-column">
                      &nbsp;
                      <p class="blue">{bot.robloxId}</p>
                    </div>
                    <div className="table-column">
                      <button
                        class="update"
                        onClick={() =>
                          handleUpdatePrivateServer(
                            bot.botId,
                            prompt(
                              'Enter new private server URL:',

                              bot.privateServerUrl
                            )
                          )
                        }
                      >
                        Update URL
                      </button>
                      <button
                        class="update"
                        onClick={() =>
                          handleUpdateGame(
                            bot.botId,
                            prompt('Enter new game name:', bot.game)
                          )
                        }
                      >
                        Update Game
                      </button>
                      <button
                        class={bot.status === 'enabled' ? 'disable' : 'enable'}
                        onClick={() =>
                          handleToggleStatus(bot.botId, bot.status)
                        }
                      >
                        {bot.status === 'enabled' ? 'Disable' : 'Enable'}
                      </button>
                    </div>
                  </div>
                )}
              </For>
            </div>
          </Show>

          <Pagination
            isLoading={isLoading()}
            loadedPages={loadedPages}
            loadPage={loadPage}
            page={page()}
            total={total()}
            setPage={setPage}
            setParams={setParams}
          />
        </div>

        <div className="filters">
          <div className="search-wrapper">
            <input
              class="search"
              placeholder="SEARCH FOR BOTS"
              value={params.search || ''}
              onInput={(e) => setParams({ search: e.target.value })}
            />
            <button
              class="search-button"
              onClick={() => setParams({ search: params.search })}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="19"
                height="19"
                viewBox="0 0 19 19"
                fill="none"
              >
                <path
                  d="M16.2987 17.8313L16.2988 17.8314C16.5039 18.0371 16.7798 18.15 17.0732 18.15C17.3511 18.15 17.6162 18.0476 17.818 17.8601C18.2484 17.4602 18.2624 16.7948 17.8478 16.3785L17.7415 16.4843L17.8478 16.3785L13.7547 12.2684C14.7979 11.0227 15.3686 9.47437 15.3686 7.86374C15.3686 3.99137 12.1072 0.85 8.10932 0.85C4.11147 0.85 0.85 3.99137 0.85 7.86374C0.85 11.7361 4.11147 14.8775 8.10932 14.8775C9.56844 14.8775 10.9619 14.4644 12.163 13.6786L16.2987 17.8313ZM8.10932 2.94054C10.929 2.94054 13.214 5.15409 13.214 7.86374C13.214 10.5734 10.929 12.7869 8.10932 12.7869C5.28964 12.7869 3.00461 10.5734 3.00461 7.86374C3.00461 5.15409 5.28964 2.94054 8.10932 2.94054Z"
                  fill="#7e8495"
                  stroke="#7e8495"
                  stroke-width="0.3"
                />
              </svg>
            </button>
          </div>
        </div>
      </div>

      <style jsx>{`
        .bots {
          display: flex;
          flex-direction: column;
          gap: 8px;
          margin-bottom: 24px;
        }

        .table-header,
        .table-data {
          display: flex;
          justify-content: space-between;
        }

        .table-header {
          margin: 0 0 16px 0;
        }

        .table-data {
          height: 60px;
          background: #1f2229;
          border: 1px solid #2a2d38;
          padding: 0 24px;

          display: flex;
          align-items: center;

          color: #c0c3cc;
          font-size: 14px;
          font-weight: 600;
          border-radius: 8px;
          transition: all 0.2s ease;
        }

        .table-data:hover {
          background: #23262e;
          border-color: #34373e;
        }

        .table-column {
          display: flex;
          align-items: center;
          gap: 10px;
          flex: 1 1 0;
        }

        .table-column:nth-of-type(4n) {
          justify-content: flex-end;
        }

        .table-header p {
          background: #1f2229;
          border: 1px solid #2a2d38;
          height: 32px;
          line-height: 30px;
          padding: 0 16px;
          border-radius: 6px;

          color: #7e8495;
          font-size: 12px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }

        .update,
        .disable,
        .enable,
        .view {
          background: unset;
          outline: unset;
          border: unset;

          display: flex;
          align-items: center;
          gap: 6px;

          font-family: 'Montserrat', sans-serif;
          font-size: 13px;
          font-weight: 600;

          cursor: pointer;
          transition: all 0.2s ease;
        }

        .update {
          color: #7e8495;
        }

        .update:hover {
          color: #ff8c32;
        }

        .disable {
          color: #e74c3c;
        }

        .disable:hover {
          color: #ec6555;
        }

        .enable {
          color: #05b427;
        }

        .enable:hover {
          color: #06c82b;
        }

        .view {
          color: #7e8495;
        }

        .view:hover {
          color: #ff8c32;
        }

        .content {
          display: flex;
          gap: 40px;
        }

        .filters {
          width: 100%;
          max-width: 320px;

          display: flex;
          flex-direction: column;
        }

        .search-wrapper {
          width: 100%;
          height: 52px;

          display: flex;

          border-radius: 8px;
          background: #1f2229;
          border: 1px solid #2a2d38;
          overflow: hidden;
          transition: all 0.2s ease;
        }

        .search-wrapper:focus-within {
          border-color: #ff8c32;
        }

        .search {
          width: 100%;
          height: 100%;

          background: unset;
          border: unset;
          outline: unset;

          color: white;
          font-family: 'Montserrat', sans-serif;
          font-size: 14px;
          font-weight: 600;

          padding: 0 16px;
        }

        .search::placeholder {
          color: #7e8495;
          font-family: 'Montserrat', sans-serif;
          font-size: 14px;
          font-weight: 500;
        }

        .search-button {
          height: 100%;
          min-width: 52px;

          outline: unset;
          border: unset;
          border-left: 1px solid #2a2d38;

          background: #191c25;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .search-button:hover {
          background: #1f2229;
        }

        .search-button svg path {
          transition: fill 0.2s ease;
        }

        .search-button:hover svg path {
          fill: #ff8c32;
        }

        .bots-wrapper {
          width: 100%;
        }

        .modal-backdrop {
          position: fixed;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          background: rgba(0, 0, 0, 0.75);
          backdrop-filter: blur(10px);
          z-index: 1000;
          display: flex;
          justify-content: center;
          align-items: center;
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

        .modal {
          background: #191c25;
          border: 1px solid #2a2d38;
          padding: 32px;
          border-radius: 12px;
          width: 450px;
          display: flex;
          flex-direction: column;
          gap: 20px;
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

        .modal h2 {
          color: white;
          margin-bottom: 8px;
          font-size: 20px;
          font-weight: 600;
        }

        .modal input {
          background: #1f2229;
          color: white;
          border: 1px solid #2a2d38;
          padding: 12px 16px;
          border-radius: 6px;
          font-family: 'Montserrat', sans-serif;
          font-size: 14px;
          transition: all 0.2s ease;
          outline: none;
        }

        .modal input:focus {
          border-color: #ff8c32;
        }

        .modal input::placeholder {
          color: #7e8495;
        }

        .modal-buttons {
          display: flex;
          justify-content: space-between;
          gap: 12px;
          margin-top: 12px;
        }

        .button-blue {
          background: #ff8c32;
          color: white;
          border: none;
          padding: 10px 20px;
          font-weight: 600;
          cursor: pointer;
          border-radius: 6px;
          font-family: 'Montserrat', sans-serif;
          transition: all 0.2s ease;
          flex: 1;
        }

        .button-blue:hover {
          background: #ff9d4d;
        }

        .button-red {
          background: #e74c3c;
          color: white;
          border: none;
          padding: 10px 20px;
          font-weight: 600;
          cursor: pointer;
          border-radius: 6px;
          font-family: 'Montserrat', sans-serif;
          transition: all 0.2s ease;
          flex: 1;
        }

        .button-red:hover {
          background: #ec6555;
        }
      `}</style>
    </>
  );
}

export default AdminBots;
