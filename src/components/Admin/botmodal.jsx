import { createSignal } from 'solid-js';
import { authedAPI, createNotification } from '../../util/api';
import Loader from '../Loader/loader';

function BotModal(props) {
  const [privateServerUrl, setPrivateServerUrl] = createSignal(
    props.bot?.privateServerUrl || ''
  );
  const [isDisabling, setIsDisabling] = createSignal(false);
  const [inventory, setInventory] = createSignal([]);
  const [isLoading, setIsLoading] = createSignal(false);

  const updatePrivateServerUrl = async () => {
    try {
      if (!props.bot?.botId || !privateServerUrl()) return;
      await authedAPI(
        `/admin/bots/${props.bot.botId}/updatePrivateServer`,
        'POST',
        JSON.stringify({
          privateServerUrl: privateServerUrl(),
        })
      );
      createNotification('success', 'Private server URL updated successfully.');
      props.close();
    } catch (error) {
      console.error(error);
      createNotification('error', 'Failed to update private server URL.');
    }
  };

  const disableBot = async () => {
    try {
      if (!props.bot?.botId) return;
      setIsDisabling(true);
      await authedAPI(`/admin/bots/${props.bot.botId}/disable`, 'POST', null);
      createNotification('success', 'Bot disabled successfully.');
      props.close();
    } catch (error) {
      console.error(error);
      createNotification('error', 'Failed to disable bot.');
    } finally {
      setIsDisabling(false);
    }
  };

  const fetchInventory = async () => {
    setIsLoading(true);
    try {
      if (!props.bot?.botId) return;
      const response = await authedAPI(
        `/admin/bots/${props.bot.botId}/inventory`,
        'GET',
        null
      );
      setInventory(response);
    } catch (error) {
      console.error(error);
      createNotification('error', 'Failed to fetch inventory.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div class="modal">
      <div class="modal-content">
        <button class="close" onClick={props.close}>
          X
        </button>
        <h2>Bot Details</h2>
        <div class="bot-info">
          <p>
            <strong>Name:</strong> {props.bot?.name}
          </p>
          <p>
            <strong>Bot ID:</strong> {props.bot?.botId}
          </p>
          <p>
            <strong>Game:</strong> {props.bot?.game}
          </p>
        </div>

        <div class="actions">
          <div>
            <label for="privateServerUrl">Private Server URL:</label>
            <input
              id="privateServerUrl"
              type="text"
              value={privateServerUrl()}
              onInput={(e) => setPrivateServerUrl(e.target.value)}
            />
            <button onClick={updatePrivateServerUrl}>
              Update Private Server URL
            </button>
          </div>

          <div>
            <button onClick={disableBot} disabled={isDisabling()}>
              {isDisabling() ? 'Disabling...' : 'Disable Bot'}
            </button>
          </div>

          <div>
            <button onClick={fetchInventory}>View Inventory</button>
          </div>
        </div>

        <Show
          when={isLoading()}
          fallback={
            <div class="inventory">
              <h3>Bot Inventory</h3>
              <For each={inventory()}>
                {(item) => (
                  <div class="inventory-item">
                    <p>
                      <strong>Name:</strong> {item.name}
                    </p>
                    <p>
                      <strong>Quantity:</strong> {item.quantity}
                    </p>
                  </div>
                )}
              </For>
            </div>
          }
        >
          <Loader />
        </Show>
      </div>

      <style jsx>{`
        .modal {
          position: fixed;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          display: flex;
          align-items: center;
          justify-content: center;
          background: rgba(0, 0, 0, 0.75);
          backdrop-filter: blur(10px);
          z-index: 1000;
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
          width: 90%;
          max-width: 600px;
          color: #fff;
          position: relative;
          box-shadow: 0px 8px 32px rgba(0, 0, 0, 0.5);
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

        .close {
          position: absolute;
          top: 16px;
          right: 16px;
          background: transparent;
          border: 1px solid #2a2d38;
          color: #7e8495;
          border-radius: 6px;
          padding: 8px 12px;
          cursor: pointer;
          transition: all 0.2s ease;
          font-weight: 600;
        }

        .close:hover {
          background: #1f2229;
          border-color: #ff8c32;
          color: #ff8c32;
        }

        .bot-info {
          margin-bottom: 24px;
        }

        .actions > div {
          margin-bottom: 16px;
        }

        .inventory {
          margin-top: 24px;
        }

        .inventory-item {
          background: #1f2229;
          border: 1px solid #2a2d38;
          padding: 16px;
          margin-bottom: 12px;
          border-radius: 8px;
        }
      `}</style>
    </div>
  );
}

export default BotModal;
