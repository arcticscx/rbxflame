import {
  createResource,
  createSignal,
  createEffect,
  For,
  Show,
} from 'solid-js';
import { getCents } from '../../util/balance';
import { authedAPI } from '../../util/api';
import BotItem from '../Items/botitem';
import Loader from '../Loader/loader';

function InventoryBot(props) {
  const [items, { mutate }] = createResource(
    () => props?.refetch?.toString(),
    fetchInventory
  );
  const [selectedItems, setSelectedItems] = createSignal([]);
  const [searchQuery, setSearchQuery] = createSignal('');
  const [selectedTypes, setSelectedTypes] = createSignal([]);
  const [selectedAmount, setSelectedAmount] = createSignal(null);

  createEffect(() => {
    selectedItems();
  });

  function toggleItemSelection(item) {
    setSelectedItems((prevSelectedItems) => {
      const isItemAlreadySelected = prevSelectedItems.some(
        (selectedItem) => selectedItem.itemId === item.itemId
      );

      if (isItemAlreadySelected) {
        const updatedItems = prevSelectedItems.filter(
          (selectedItem) => selectedItem.itemId !== item.itemId
        );
        return updatedItems;
      } else {
        if (prevSelectedItems.length < 20) {
          const updatedItems = [...prevSelectedItems, item];
          return updatedItems;
        } else {
          return prevSelectedItems;
        }
      }
    });
  }

  function isActive(item) {
    const currentSelectedItems = selectedItems();
    return currentSelectedItems.some(
      (selectedItem) => selectedItem.itemId === item.itemId
    );
  }

  function selectedCount(items) {
    if (!items) {
      return 0;
    }
    return items.length;
  }

  function calculateTotalValue(items) {
    return items().reduce((total, item) => total + item.value, 0);
  }

  async function fetchInventory() {
    try {
      let res = await authedAPI(
        `/admin/bots/${props?.botId}/inventory`,
        'POST',
        null
      );
      if (!res.inventory || !Array.isArray(res.inventory)) return mutate(null);
      return mutate(res.inventory);
    } catch (e) {
      console.log(e);
      return mutate([]);
    }
  }

  fetchInventory();
  console.log(items);

  const filteredItems = () => {
    const query = searchQuery().toLowerCase();
    return items()
      ?.filter((item) => item.name.toLowerCase().includes(query))
      .sort((a, b) => b.value - a.value);
  };

  const isLoading = () =>
    items.loading || items() === null || !items() || !items;

  const itemTypes = ['All', 'Knife', 'Guns', 'Vehicles'];
  const amounts = [5, 10, 15];

  const toggleSelection = (item) => {
    setSelectedTypes((prevSelectedItems) => {
      if (prevSelectedItems.includes(item)) {
        return prevSelectedItems.filter((i) => i !== item);
      } else {
        return [...prevSelectedItems, item];
      }
    });
  };

  return (
    <>
      <div class="modal fadein" onClick={() => props.close()}>
        <div class="coinflip-create" onClick={(e) => e.stopPropagation()}>
          <div class="header">
            <button
              class="exit Button__Secondary"
              onClick={() => props.close()}
            >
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

            <p class="title">{props?.botName}'s Inventory</p>
          </div>

          <div class="body">
            <div class={'body__search'}>
              <input
                type="text"
                placeholder="Search items..."
                value={searchQuery()}
                onInput={(e) => setSearchQuery(e.target.value)}
                className="search-bar"
              />
            </div>
            <div class="items">
              <Show when={!isLoading()} fallback={<Loader />}>
                <For each={filteredItems()}>
                  {(item, index) => (
                    <BotItem
                      value={item?.value}
                      isOnHold={item?.isOnHold}
                      img={item?.image_url}
                      name={item?.name}
                      game={item?.game}
                      quantity={item?.quantity}
                      active={isActive(item)}
                    />
                  )}
                </For>
              </Show>
            </div>
            {/*<For each={[]}>{(i, index) => null}</For>*/}
          </div>

          <div class="footer">
            <div className={'footer__block'}></div>
            <div className="footer__block">
              <div className="cost">
                <img src="/assets/icons/coin.svg" height="16" alt="" />
                <p>
                  {Math.floor(
                    calculateTotalValue(selectedItems)
                  )?.toLocaleString(undefined, {
                    minimumFractionDigits: 0,
                    maximumFractionDigits: 0,
                  })}
                  <span className="gray">
                    .{getCents(calculateTotalValue(selectedItems))}
                  </span>
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <style jsx>{`
                  .modal {
                      position: fixed;
                      top: 0;
                      left: 0;
  
                      width: 100vw;
                      height: 100vh;
  
                      background: rgba(0, 0, 0, 0.75);
                      backdrop-filter: blur(10px);
  
                      display: flex;
                      align-items: center;
                      justify-content: center;
  
                      z-index: 1000;
                      animation: fadeIn 0.2s ease;
                  }

                  @keyframes fadeIn {
                      from { opacity: 0; }
                      to { opacity: 1; }
                  }
  
                  .coinflip-create {
                      max-width: 1025px;
                      width: 100%;
                      height: fit-content;
                      min-height: 340px;
                      max-height: 650px;
                      background: #191c25;
                      border: 1px solid #2a2d38;
                      box-shadow: 0px 8px 32px rgba(0, 0, 0, 0.5);
  
                      display: flex;
                      flex-direction: column;
                      border-radius: 12px;
                      overflow: hidden;
                      animation: bounceIn 0.3s ease;
                  }

                  @keyframes bounceIn {
                      0% { transform: scale(0.9); opacity: 0; }
                      50% { transform: scale(1.02); }
                      100% { transform: scale(1); opacity: 1; }
                  }
  
                  .body {
                      flex: 1;
                      overflow: auto;
                  }
  
                  .header, .footer {
                      width: 100%;
                      min-height: 70px;
  
                      display: flex;
                      align-items: center;
                      gap: 16px;
  
                      padding: 0 24px;
  
                      background: #1f2229;
                      border-bottom: 1px solid #2a2d38;
                  }
  
                  .header {
                      background: #1f2229;
                  }
  
                  .footer {
                      display: flex;
                      align-items: center;
                      justify-content: space-between;
                      min-height: 60px;
                  }
  
                  @media (max-width: 768px) {
                      .footer {
                          flex-direction: column;
                          min-height: auto;
                          padding: 12px 0;
                      }
                  }
                  
                  .footer__block {
                      display: flex;
                      align-items: center;
                      justify-content: center;
                      flex-wrap: wrap;
                      gap: 16px;
                  }
  
                  .info {
                      height: 32px;
                      padding: 0 16px;
                      margin-left: 0;
  
                      border-radius: 6px;
                      background: #191c25;
                      border: 1px solid #2a2d38;
                      line-height: 30px;
  
                      color: #FFFF;
                      font-size: 12px;
                      font-weight: 600;
                  }
  
                  .cost {
                      height: 30px;
                      padding: 0 12px;
                  }
  
                  .selected-robux {
                      width: 100%;
                      height: 25px;
                  }
  
                  .robux-input {
                      background: unset;
                      border: unset;
                      outline: unset;
                      width: 30px;
  
                      font-family: "Montserrat", sans-serif;
                      color: #FFF;
                      font-size: 12px;
                      font-weight: 700;
                  }
  
                  .done {
                      height: 30px;
                      width: 95px;
                  }
  
                  .bar {
                      height: 13px;
                      width: 1px;
                      background: #534F96;
                      margin: 0 10px;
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
  
                  .title {
                      color: #FFF;
                      font-size: 20px;
                      font-weight: 600;
  
                      display: flex;
                      align-items: center;
                      gap: 6px;
                  }
  
                  .items {
                      display: flex;
                      flex-wrap: wrap;
                      grid-gap: 25px;
                      flex: 1;
                      overflow-y: scroll;
                      overflow-x: auto;
                      padding: 5px;
                      scrollbar-color: transparent transparent;
                      margin-left: 25px;
                      justify-content: center;
                  }
  
  
                  .items::-webkit-scrollbar {
                      width: 0; /* Hide scrollbar in WebKit browsers (e.g., Chrome, Safari) */
                  }
  
                  .min {
                      margin-left: auto;
                      display: flex;
                      gap: 8px;
                      align-items: center;
                      font-weight: 700;
                      font-size: 10px;
                      color: #ADA3EF;
  
                      border-radius: 3px;
                      background: rgba(90, 84, 153, 0.35);
                      padding: 10px 12px;
                  }
  
                  .price {
                      font-size: 12px;
                      margin-top: -2px;
                  }
  
                  .color {
                      display: flex;
                      background: unset;
                      outline: unset;
                      border: unset;
                      align-items: center;
                      cursor: pointer;
                      padding: unset;
                  }
  
                  .coin {
                      z-index: 1;
                  }
  
                  .coinname {
                      padding: 0 0 0 25px;
                      line-height: 30px;
  
                      font-size: 14px;
                      font-weight: 600;
                      font-family: "Montserrat";
  
                      color: rgba(255, 255, 255, 0.35);
                      position: relative;
                      z-index: 0;
  
                      width: 85px;
                      height: 30px;
                      margin-left: -35px;
  
                      transition: all .3s;
                  }
  
                  .coinname:before {
                      position: absolute;
                      top: 1px;
                      left: 1px;
                      content: '';
                      height: calc(100% - 2px);
                      width: calc(100% - 2px);
                      z-index: -1;
                  }
  
                  .blue.active .coinname {
                      color: #0077DB;
                  }
  
                  .blue img {
                      opacity: 0.25;
                  }
  
                  .blue.active img {
                      opacity: 1;
                  }
  
                  .red.active .coinname {
                      color: #FF4343;
                  }
  
                  .red img {
                      opacity: 0.25;
                  }
  
                  .red.active img {
                      opacity: 1;
                  }
  
                  .coin {
                      background: unset;
                  }
  
                  .robux-slider-container {
                      margin-top: auto;
                      border-radius: 3px;
                      background: linear-gradient(0deg, rgba(255, 190, 24, 0.25) 0%, rgba(255, 190, 24, 0.25) 100%), linear-gradient(230deg, #1A0E33 0%, #423C7A 100%);
                      width: 100%;
                      height: 25px;
                      padding: 0 6px;
  
                      display: flex;
                      align-items: center;
                  }
  
                  .robux-container {
                      height: 170px;
  
                      border-radius: 7px;
                      border: 1px solid rgba(82, 76, 147, 0.35);
                      background: linear-gradient(230deg, rgba(26, 14, 51, 0.26) 0%, rgba(66, 60, 122, 0.26) 100%);
  
                      display: flex;
                      flex-direction: column;
                      align-items: center;
                      gap: 6px;
  
                      padding: 15px;
                  }
  
                  .coin-container {
                      display: flex;
                      align-items: center;
                      justify-content: center;
                  }
  
                  .spiral {
                      position: absolute;
                  }
  
                  .range {
                      -webkit-appearance: none;
                      appearance: none;
                      outline: unset;
  
                      border-radius: 25px;
                      background: rgba(252, 163, 30, 0.26);
                      max-width: 190px;
                      height: 5px;
  
                      width: 100%;
                  }
  
                  .range::-webkit-slider-thumb {
                      -webkit-appearance: none;
                      appearance: none;
                      width: 11px;
                      height: 11px;
                      background: white;
                      cursor: pointer;
                      border-radius: 50%;
                  }
  
                  .range::-moz-range-thumb {
                      -webkit-appearance: none;
                      appearance: none;
                      width: 15px;
                      height: 15px;
                      background: white;
                      cursor: pointer;
                      border-radius: 50%;
                  }
  
                  .button-blue {
                      outline: unset;
                      border: unset;
  
                      font-family: "Montserrat", sans-serif;
                      color: white;
                      font-weight: 500;
                      font-size: 13px
                      cursor: pointer;
  
                      background: linear-gradient(#1A60E7, #1A60E7) padding-box, linear-gradient(to bottom, #4098FF, #2C79EE) border-box;
                      background-blend-mode: overlay, normal;
                      box-shadow: 0 0 31px #8b75ff2e;
                      border: 1px solid transparent;
                      border-radius: 5px;
                      transition: background-color .3s;
                  }
  
                  .remove {
                      width: 150px;
                      height: 40px;
                      position: relative;
                      font-size: 14px;
                      background: linear-gradient(#ff2e69, #ff2e69) padding-box, linear-gradient(to bottom, #ff2e51, #ff2e51) border-box;
                  }
  
                  .tax {
                      width: 150px;
                      height: 40px;
                      position: relative;
                      font-size: 14px;
                      background: linear-gradient(#2C79EE, #2C79EE) padding-box, linear-gradient(to bottom, #2C79EE, #2C79EE) border-box;
                  }
                  
                  .body__search {
                      display: flex;
                      justify-content: space-between;
                      padding: 12px;
                      gap: 12px;
                  }
  
                  .search-bar {
                      font-size: 16px;
                      border: none;
                      border-radius: 8px;
                      padding-left: 10px;
                      height: 40px;
                      width: 600px;
                      max-width: 300px;
                      font-size: 14px;
                      color: #FFF;
                      background: #262c52;
                      font-family: "Montserrat", sans-serif;
                      display: flex;
                  }
  
                  .sort-by-game {
                      min-height: 35px;
                      min-width: 130px;
                      max-width: 300px;
                      border: none;
                      border-radius: 4px;
                      background-color: #373d6e;
                      color: #FFF;
                      font-size: 14px;
                      cursor: pointer;
                      font-family: "Montserrat", sans-serif;
                      text-align: center;
                  }
  
  
                  .buttons-container {
    display: flex;
    justify-content: center;
    align-items: center; 
    margin-bottom: 10px;
    margin-left: 25px;
    width: 100%:
  }
  
  
  .max-amount-selection {
    display: flex;
    margin-top: -1%;
    margin-left: 35%;
    width: 100%;
  }
  
  .selection {
    margin: 5px;
    margin-top: 20px;
    padding: 10px 10px;
    height: auto;
    width: auto;
    border: none;
    border-radius: 10px;
    background-color: white;
    cursor: pointer;
    transition: background-color 0.3s, border-color 0.3s;
    background: #373d6e;
    color: #6d78a2;
    font-family: "Montserrat";
  }
  
  .selection:hover {
    background-color: #2c315c;
  }
  
  .selection.selected {
    background-color: rgba(89, 232, 120, 0.25);
    border: 1px solid rgba(89, 232, 120, 1)
    color: white;
  }
  
  .selected-items {
    list-style-type: none;
    padding: 0;
  }
  
  .items-allowed {
      margin-top: 15px;
      margin-right: 10px;
      margin-left: 50px;
      color: #6d78a2;
      font-size: 14px;
  }
  
  .allowed {
      margin-top: 30px;
      margin-right: 10px;
      margin-left: 50px;
      color: #6d78a2;
      font-size: 14px;
  }
  
  .divider {
      display: inline-block;
      width: 2px;
      height: 44px;
      background-color: #1b2140;
      vertical-align: middle;
  }
  
                  ::placeholder {
                      color: #FFF;
                  }
  
              `}</style>
    </>
  );
}

export default InventoryBot;
