import {
  createSignal,
  createEffect,
  createMemo,
  onCleanup,
  onMount,
  For,
  Show,
} from 'solid-js';
import { authedAPI, createNotification } from '../../util/api';
import Loader from '../Loader/loader';
import MarketItem from '../Items/marketitem';
import MarketItemPopup from '../Items/marketitempopup';
import { useUser } from '../../contexts/usercontextprovider';
import { useGame } from '../../contexts/gamecontext';
import DisplayItem from '../Items/displayitem';

function LimitedsWithdraw(props) {
  const [user] = useUser();
  const [game] = useGame();
  const [userListings, setUserListings] = createSignal([]);
  const [allListings, setAllListings] = createSignal([]);
  const [recentSales, setRecentSales] = createSignal([]);
  const [loadingSales, setLoadingSales] = createSignal(true);
  const [searchQuery, setSearchQuery] = createSignal('');
  const [sortOrder, setSortOrder] = createSignal('desc');
  const [isLoadingUserListings, setIsLoadingUserListings] = createSignal(true);
  const [isLoadingAllListings, setIsLoadingAllListings] = createSignal(true);
  const [showPopup, setShowPopup] = createSignal(false);
  const [popupListings, setPopupListings] = createSignal([]);

  let recentSalesRef;

  async function fetchUserListings(userId) {
    const currentGame = game();
    if (!currentGame) return;
    try {
      const response = await authedAPI(
        `/trading/items/userlistings/${userId}?game=${currentGame}`,
        'GET',
        null
      );
      if (response?.error) {
        createNotification(
          'error',
          response.error === 'SLOW_DOWN'
            ? 'Too many requests, please wait a moment'
            : 'Failed to fetch your listings'
        );
        setUserListings([]);
      } else if (response && response.length > 0) {
        setUserListings(response);
      } else {
        setUserListings([]);
      }
    } catch (error) {
      console.error("Error fetching user's listings:", error);
      createNotification('error', 'Failed to fetch your listings');
      setUserListings([]);
    } finally {
      setIsLoadingUserListings(false);
    }
  }

  async function fetchAllListings() {
    const currentGame = game();
    if (!currentGame) return;
    try {
      const response = await authedAPI(
        `/trading/items?game=${currentGame}`,
        'GET',
        null
      );
      if (response?.error) {
        createNotification(
          'error',
          response.error === 'SLOW_DOWN'
            ? 'Too many requests, please wait a moment'
            : 'Failed to fetch marketplace listings'
        );
        setAllListings([]);
      } else {
        setAllListings(Array.isArray(response) ? response : []);
      }
    } catch (error) {
      console.error('Error fetching all listings:', error);
      createNotification('error', 'Failed to fetch marketplace listings');
      setAllListings([]);
    } finally {
      setIsLoadingAllListings(false);
    }
  }

  async function fetchRecentSales() {
    const currentGame = game();
    if (!currentGame) return;
    try {
      const response = await authedAPI(
        `/trading/items/recent-sales?game=${currentGame}`,
        'GET'
      );
      if (response?.error) {
        createNotification(
          'error',
          response.error === 'SLOW_DOWN'
            ? 'Too many requests, please wait a moment'
            : 'Failed to fetch recent sales'
        );
        setRecentSales([]);
      } else if (Array.isArray(response)) {
        setRecentSales(response);
      } else {
        setRecentSales([]);
      }
    } catch (err) {
      console.error('Failed to fetch recent sales', err);
      createNotification('error', 'Failed to fetch recent sales');
      setRecentSales([]);
    } finally {
      setLoadingSales(false);
    }
  }

  // Single effect that fetches data on mount and when game changes
  createEffect(() => {
    const currentGame = game();
    if (!currentGame) return;

    // Set loading states
    setIsLoadingAllListings(true);
    setIsLoadingUserListings(true);
    setLoadingSales(true);

    // Clear selections on game change
    if (props.setSelectedItems) {
      props.setSelectedItems([]);
    }

    // Fetch data - rate limit is 2 req/sec, recent-sales has no rate limit
    if (user() && user().id) {
      fetchUserListings(user().id);
    }
    fetchAllListings();
    fetchRecentSales();
  });

  function isActive(bundle) {
    const selectedItems = Array.isArray(props.selectedItems())
      ? props.selectedItems()
      : [];
    return selectedItems.some((item) => item.id === bundle.id);
  }

  function toggleItemSelection(bundle) {
    const index = props
      .selectedItems()
      .findIndex((item) => item.id === bundle.id);
    if (index === -1) {
      if (props.selectedItems().length >= 5) {
        createNotification(
          'error',
          'You can only add a maximum of 5 items to your cart.'
        );
        return;
      }
      props.setSelectedItems([...props.selectedItems(), bundle]);
    } else {
      const updatedItems = [...props.selectedItems()];
      updatedItems.splice(index, 1);
      props.setSelectedItems(updatedItems);
    }
  }

  function toggleSortOrder() {
    const newOrder = sortOrder() === 'asc' ? 'desc' : 'asc';
    setSortOrder(newOrder);
  }

  function openPopupWithListings(listings) {
    setPopupListings(listings);
    setShowPopup(true);
  }

  function handleAddToCart(selectedListings) {
    if (!selectedListings || selectedListings.length === 0) {
      createNotification('error', 'Please select an item to add to cart.');
      setShowPopup(false);
      return;
    }

    const newSelectedListings = selectedListings.filter(
      (listing) => !props.selectedItems().some((item) => item.id === listing.id)
    );

    const currentCartSize = props.selectedItems().length;
    const availableSpace = 5 - currentCartSize;

    if (availableSpace <= 0) {
      createNotification(
        'error',
        'Your cart is full. Maximum 5 items allowed.'
      );
      setShowPopup(false);
      return;
    }

    if (newSelectedListings.length > availableSpace) {
      createNotification(
        'error',
        `You can only add ${availableSpace} more item(s). Cart limit is 5 items.`
      );
      setShowPopup(false);
      return;
    }

    if (newSelectedListings.length > 0) {
      props.setSelectedItems([
        ...props.selectedItems(),
        ...newSelectedListings,
      ]);
      createNotification(
        'success',
        `Successfully added ${newSelectedListings.length} item(s) to the cart!`
      );
    } else {
      createNotification(
        'error',
        'All selected items are already in your cart!'
      );
    }

    setShowPopup(false);
  }

  function groupItemsByName(items) {
    const groupedItems = {};
    items.forEach((bundle) => {
      const itemName = bundle.items[0].name.toLowerCase();
      if (!groupedItems[itemName]) {
        groupedItems[itemName] = [];
      }
      groupedItems[itemName].push(bundle);
    });
    return Object.values(groupedItems);
  }

  const filteredAndSortedItems = createMemo(() => {
    const items = Array.isArray(allListings()) ? allListings() : [];
    const query = searchQuery().toLowerCase();

    const filteredItems = items.filter((bundle) =>
      bundle.items.some(
        (item) =>
          item.name.toLowerCase().includes(query) ||
          item.listingId.toString() === query ||
          '#' + item.listingId.toString() === query
      )
    );

    const groupedItems = groupItemsByName(filteredItems);

    const sortedGroupedItems = groupedItems.map((group) =>
      group.sort((a, b) => a.items[0].price - b.items[0].price)
    );

    sortedGroupedItems.sort(
      (a, b) => a[0].items[0].price - b[0].items[0].price
    );

    if (sortOrder() === 'desc') {
      sortedGroupedItems.reverse();
    }

    return sortedGroupedItems;
  });

  function filteredUserItems(items) {
    return items
      .filter((bundle) =>
        bundle.items.some(
          (item) =>
            item.name.toLowerCase().includes(searchQuery().toLowerCase()) ||
            item.listingId.toString() === searchQuery() ||
            '#' + item.listingId.toString() === searchQuery()
        )
      )
      .sort((a, b) => {
        const priceA = a.items[0]?.price || 0;
        const priceB = b.items[0]?.price || 0;

        if (sortOrder() === 'asc') {
          return priceA - priceB;
        } else {
          return priceB - priceA;
        }
      });
  }

  return (
    <>
      <div class="marketplace-container">
        <Show when={!loadingSales()}>
          <div class="recent-sales-section">
            <h2 class="recent-sales-title">Recently Sold</h2>
            <div class="recent-sales-cards" ref={recentSalesRef}>
              <For each={recentSales()}>
                {(sale) => (
                  <div class="recent-sale-card">
                    <div class="recent-sale-card-inner">
                      <div class="recent-sale-price">
                        <img
                          src="/assets/icons/balance-coin.svg"
                          class="balance-icon"
                          height="20"
                          alt="Coins Image"
                        />
                        {sale.price.toFixed(2)}
                      </div>
                      <img src={sale.item.image_url} alt={sale.item.name} />
                      <div class="recent-sale-name">{sale.item.name}</div>
                    </div>
                  </div>
                )}
              </For>
            </div>
          </div>
        </Show>
        <div class="marketplace-header">
          <div class="sorting">
            <div class="search-container">
              <input
                type="text"
                placeholder="Search for an item..."
                class="search-bar"
                value={searchQuery()}
                onInput={(e) => setSearchQuery(e.target.value)}
              />
              <button onClick={toggleSortOrder} class="sort-by">
                {sortOrder() === 'asc' ? 'Low to High' : 'High to Low'}
              </button>
              {/*
              <button onClick={toggleSelectedGame} class="sort-by-game">
                Game:{" "}
                {selectedGame() === "all"
                  ? "All Games"
                  : selectedGame().toUpperCase()}
              </button>
            */}
            </div>
          </div>
        </div>

        <Show when={user() && user().id && userListings()}>
          <div class="items-section">
            <Show
              when={userListings().length !== 0 && !isLoadingUserListings()}
            >
              <h2 class="white">My Listings</h2>
            </Show>
            <div class="items">
              <Show when={isLoadingUserListings() && userListings().length > 0}>
                <Loader />
              </Show>
              <Show when={!isLoadingUserListings()}>
                <For each={filteredUserItems(userListings())}>
                  {(bundle) => (
                    <MarketItem
                      key={bundle.id}
                      price={(bundle?.items[0].price).toFixed(2)}
                      discount={bundle?.items[0].price}
                      items={bundle.items}
                      sellerId={bundle.sellerId}
                      itemId={bundle.id}
                      game={bundle?.items[0].game.toUpperCase()}
                      userListing={true}
                    />
                  )}
                </For>
              </Show>
            </div>
          </div>
        </Show>

        <div class="market-container">
          <Show when={showPopup()}>
            <MarketItemPopup
              listings={popupListings()}
              onClose={() => setShowPopup(false)}
              onSelect={handleAddToCart}
            />
          </Show>
        </div>

        <div class="items-section">
          <h2 class="white">Marketplace</h2>

          <div class="items">
            <Show when={isLoadingAllListings()}>
              <Loader />
            </Show>
            <Show when={!isLoadingAllListings()}>
              <For each={filteredAndSortedItems(allListings())}>
                {(group) => (
                  <div
                    class="market-item-group"
                    onClick={(e) => {
                      e.stopPropagation();
                      openPopupWithListings(group);
                    }}
                  >
                    <DisplayItem
                      key={group[0].id}
                      price={group[0].items[0].price.toFixed(2)}
                      listingsAmount={
                        allListings().filter(
                          (item) =>
                            item.items[0].name === group[0].items[0].name
                        ).length
                      }
                      name={group[0].items[0].name}
                      value={group[0].items[0].value}
                      img={group[0].items[0].img}
                      itemId={group[0].items[0].itemId}
                      game={group[0].items[0].game.toUpperCase()}
                      userListing={false}
                    />
                  </div>
                )}
              </For>
            </Show>
          </div>
        </div>

        <style jsx>{`
          .marketplace-container {
            width: 100%;
            min-height: calc(100vh - 185px);
            display: flex;
            flex-direction: column;
            align-items: center;
            padding-bottom: 100px;
          }

          .market-container {
            position: absolute;
            width: 100%;
            display: flex;
          }

          .sorting {
            width: 100%;
          }

          .nolist {
            font-size: 14px;
            color: #9aa0c1;
          }

          .marketplace-header {
            width: 100%;
            color: #fff;
            font-family: 'Montserrat', sans-serif;
            font-size: 18px;
            font-weight: 700;
            display: flex;
            align-items: center;
            gap: 12px;
          }

          .white {
            color: #fff;
            font-family: 'Montserrat', sans-serif;
            font-weight: 700;
            font-size: 18px;
            margin: 0 0 16px 0;
            padding-left: 12px;
            border-left: 3px solid var(--primary-color);
          }

          .bar {
            width: 100%;
            height: 1px;
            min-height: 1px;
            background: #2a2d38;
          }

          .search-container {
            display: flex;
            align-items: stretch;
            background: rgba(30, 33, 43, 0.4);
            border: 1px solid #2a2d38;
            padding: 10px;
            border-radius: 8px;
            margin-top: 30px;
            width: 100%;
            max-width: 900px;
            gap: 12px;
          }

          @media (max-width: 768px) {
            .search-container {
              flex-direction: column;
            }
          }

          .search-bar {
            font-size: 16px;
            border: 1px solid #3a3f4f;
            border-radius: 6px;
            padding-left: 12px;
            height: 40px;
            min-height: 40px;
            font-size: 14px;
            color: #fff;
            background: #1a1d24;
            font-family: 'Montserrat', sans-serif;
            flex: 1;
            transition: border-color 0.2s ease;
          }

          .search-bar:focus {
            outline: none;
            border-color: #4a4f5f;
          }

          .sort-by {
            min-height: 40px;
            min-width: 200px;
            max-width: 300px;
            border: 1px solid #3a3f4f;
            border-radius: 6px;
            background: #1a1d24;
            color: #e5e7eb;
            font-size: 14px;
            cursor: pointer;
            font-family: 'Montserrat', sans-serif;
            font-weight: 600;
            text-align: center;
            transition: all 0.2s ease;
          }

          .sort-by:hover {
            background: #23252f;
          }

          .sort-by-game {
            min-height: 35px;
            min-width: 130px;
            max-width: 300px;
            border: none;
            border-radius: 4px;
            background-color: #262c52;
            color: #fff;
            font-size: 14px;
            cursor: pointer;
            font-family: 'Montserrat', sans-serif;
            text-align: center;
          }

          .items-section {
            margin-top: 20px;
            width: 100%;
          }

          .items {
            display: grid;
            grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
            gap: 20px;
            padding: 0;
            justify-content: stretch;
          }

          .market-item-group {
            width: 100%;
            height: 100%;
          }

          .items::-webkit-scrollbar {
            display: none;
          }

          .recent-sales-section {
            width: 100%;
            display: flex;
            flex-direction: column;
            align-items: flex-start;
            margin-bottom: 20px;
          }

          .recent-sales-title {
            color: #fff;
            font-family: 'Montserrat', sans-serif;
            font-weight: 700;
            font-size: 18px;
            margin: 0 0 16px 0;
            padding-left: 12px;
            border-left: 3px solid var(--primary-color);
          }

          .recent-sales-cards {
            display: flex;
            overflow-x: auto;
            overflow-y: hidden;
            gap: 12px;
            padding: 4px 4px 12px 4px;
            scrollbar-width: thin;
            scrollbar-color: #3a3f4f #1a1d24;
            width: 100%;
            scroll-behavior: smooth;
          }

          .recent-sales-cards::-webkit-scrollbar {
            height: 8px;
          }

          .recent-sales-cards::-webkit-scrollbar-track {
            background: #1a1d24;
            border-radius: 4px;
          }

          .recent-sales-cards::-webkit-scrollbar-thumb {
            background: #3a3f4f;
            border-radius: 4px;
            transition: background 0.2s;
          }

          .recent-sales-cards::-webkit-scrollbar-thumb:hover {
            background: #4a4f5f;
          }

          .recent-sale-card {
            background: #1a1d24;
            border: 1px solid #3a3f4f;
            border-radius: 6px;
            padding: 12px;
            min-width: 180px;
            max-width: 180px;
            display: flex;
            flex-direction: column;
            position: relative;
            font-family: 'Montserrat', sans-serif;
            color: white;
            transition: all 0.2s ease;
          }

          .recent-sale-card:hover {
            transform: translateY(-2px);
          }
          .recent-sale-card-inner {
            width: 100%;
            display: flex;
            flex-direction: column;
            align-items: center;
          }

          .recent-sale-card-inner > img:not(.balance-icon) {
            width: 60px;
            height: 60px;
            object-fit: contain;
            margin-top: 18px;
            margin-bottom: 4px;
          }

          .recent-sale-price {
            position: absolute;
            top: 6px;
            left: 8px;
            font-weight: 600;
            font-size: 13px;
            color: white;
            display: flex;
            align-items: center;
            gap: 4px;
          }

          .recent-sale-name {
            font-size: 13px;
            text-align: center;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            width: 100%;
          }

          .balance-icon {
            height: 20px;
            width: 20px;
            object-fit: contain;
            display: inline-block;
          }
        `}</style>
      </div>
    </>
  );
}

export default LimitedsWithdraw;
