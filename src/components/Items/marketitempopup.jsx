import { createSignal, onCleanup, For } from 'solid-js';
import MarketItem from './marketitem';

function MarketItemPopup({ listings, onClose, onSelect }) {
  const [selectedListings, setSelectedListings] = createSignal([]);
  let popupContentRef;

  function toggleSelectListing(listing) {
    const currentSelection = selectedListings();
    const index = currentSelection.findIndex((item) => item.id === listing.id);

    if (index === -1) {
      if (currentSelection.length >= 50) {
        return;
      }

      setSelectedListings([...currentSelection, listing]);
    } else {
      setSelectedListings(
        currentSelection.filter((item) => item.id !== listing.id)
      );
    }
  }

  const sortedListings = () => [...listings].sort((a, b) => a.price - b.price);

  function handleClickOutside(event) {
    if (popupContentRef && !popupContentRef.contains(event.target)) {
      onClose();
    }
  }

  document.addEventListener('mousedown', handleClickOutside);

  onCleanup(() => {
    document.removeEventListener('mousedown', handleClickOutside);
  });

  return (
    <div class="popup-container">
      <div class="popup-content" ref={(el) => (popupContentRef = el)}>
        <div class="modal-header">
          <button class="close-button" onClick={onClose}>
            ×
          </button>
        </div>

        <div class="modal-body">
          <h3 class="title">Select Listings</h3>
          <div class="listings">
            <For each={sortedListings()}>
              {(listing) => (
                <MarketItem
                  {...listing}
                  price={(listing?.items[0].price).toFixed(2)}
                  discount={listing?.items[0].discount}
                  itemId={listing.id}
                  game={listing.items[0].game}
                  active={selectedListings().some(
                    (item) => item.id === listing.id
                  )}
                  click={() => toggleSelectListing(listing)}
                />
              )}
            </For>
          </div>
        </div>

        <div class="modal-footer">
          <div class="selected-info">
            <p>SELECTED {selectedListings().length}/5</p>
          </div>
          <button
            class="button-green add"
            onClick={() => onSelect(selectedListings())}
          >
            Add to Cart
          </button>
        </div>
      </div>

      <style jsx>{`
        .popup-container {
          position: fixed;
          top: 0;
          left: 0;
          width: 100vw;
          height: 100vh;
          backdrop-filter: blur(10px);
          background: rgba(0, 0, 0, 0.75);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 999;
        }

        .popup-content {
          max-width: 920px;
          width: 90%;
          max-height: 85vh;
          background: #1a1d24;
          border: 1px solid #2d3139;
          border-radius: 16px;
          color: #fff;
          display: flex;
          flex-direction: column;
          position: relative;
          animation: bounceIn 0.4s cubic-bezier(0.25, 0.46, 0.45, 0.94);
          overflow: hidden;
        }

        @keyframes bounceIn {
          0% {
            transform: scale(0.5);
            opacity: 0;
          }
          60% {
            transform: scale(1.02);
            opacity: 1;
          }
          80% {
            transform: scale(0.98);
          }
          100% {
            transform: scale(1);
            opacity: 1;
          }
        }

        .modal-header {
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 18px 24px;
          border-bottom: 1px solid #2d3139;
          background: #1a1d24;
          position: relative;
        }

        .header-logo {
          height: 60px;
          width: auto;
        }

        .close-button {
          background: none;
          border: none;
          color: #b8bcc8;
          cursor: pointer;
          font-size: 28px;
          width: 32px;
          height: 32px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 4px;
          transition: background-color 0.2s;
          line-height: 1;
          position: absolute;
          right: 20px;
          top: 50%;
          transform: translateY(-50%);
        }

        .close-button:hover {
          background-color: rgba(184, 188, 200, 0.1);
        }

        .modal-body {
          padding: 24px;
          overflow-y: auto;
          flex: 1;
        }

        .title {
          color: #fff;
          font-family: 'Montserrat', sans-serif;
          font-size: 18px;
          font-weight: 700;
          margin: 0 0 20px 0;
          padding-left: 12px;
          border-left: 3px solid var(--primary-color);
        }

        .listings {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
          gap: 12px;
          max-height: 450px;
          overflow-y: auto;
          padding: 4px;
        }

        .listings::-webkit-scrollbar {
          width: 8px;
        }

        .listings::-webkit-scrollbar-track {
          background: #1a1d24;
          border-radius: 4px;
        }

        .listings::-webkit-scrollbar-thumb {
          background: #3a3f4f;
          border-radius: 4px;
        }

        .listings::-webkit-scrollbar-thumb:hover {
          background: #4a4f5f;
        }

        .modal-footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 16px 24px;
          background: #1a1d24;
          border-top: 1px solid #2d3139;
          gap: 16px;
        }

        .selected-info {
          background: rgba(30, 33, 43, 0.6);
          border: 1px solid #2a2d38;
          border-radius: 6px;
          padding: 8px 16px;
          color: #b8bcc8;
          font-size: 12px;
          font-weight: 600;
          font-family: 'Montserrat', sans-serif;
        }

        .selected-info p {
          margin: 0;
        }

        .button-green {
          outline: none;
          border: none;
          font-family: 'Montserrat', sans-serif;
          color: white;
          font-weight: 600;
          font-size: 14px;
          cursor: pointer;
          background: #18a92e;
          border-radius: 6px;
          transition: all 0.2s ease;
          padding: 0 24px;
          height: 44px;
          min-width: 150px;
        }

        .button-green:hover {
          transform: translateY(-2px);
        }

        .button-green:active {
          transform: translateY(0);
        }

        @media (max-width: 768px) {
          .modal-footer {
            flex-direction: column;
            gap: 12px;
          }

          .button-green {
            width: 100%;
          }
        }
      `}</style>
    </div>
  );
}

export default MarketItemPopup;
