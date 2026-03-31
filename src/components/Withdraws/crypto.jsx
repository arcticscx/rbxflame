import { createResource, createSignal, For, Show } from 'solid-js';
import {
  addDropdown,
  api,
  authedAPI,
  createNotification,
} from '../../util/api';
import Loader from '../Loader/loader';
import CryptoTX from '../Transactions/cryptotx';
import { formatNumber } from '../../util/numbers';

function CryptoWithdraw(props) {
  const [robux, setRobux] = createSignal(0);
  const [dollars, setDollars] = createSignal(0);
  const [crypto, setCrypto] = createSignal(0);
  const [rates, setRates] = createSignal({});
  const [address, setAddress] = createSignal('');
  const [price, setPrice] = createSignal(0);

  const [symbol, setSymbol] = createSignal('');
  const [chain, setChain] = createSignal('');
  const [explorers, setExplorers] = createSignal([]);
  const [transactions, setTransactions] = createSignal([]);

  const [currencyDropdown, setCurrencyDropdown] = createSignal(false);
  const [networkDropdown, setNetworkDropdown] = createSignal(false);
  addDropdown(setCurrencyDropdown);
  addDropdown(setNetworkDropdown);

  const [cryptoTypes] = createResource(fetchCryptoInfo);
  const [txsInfo] = createResource(fetchCryptoTransactions);

  async function fetchCryptoInfo() {
    try {
      let res = await api('/trading/crypto/withdraw', 'GET');
      if (!Array.isArray(res.currencies)) return;

      // Use initialCurrency prop if provided, otherwise default to LTC
      let defaultCurrency = props.initialCurrency
        ? res.currencies.find((e) => e.id == props.initialCurrency)
        : res.currencies.find((e) => e.id == 'LTC');

      if (!defaultCurrency) defaultCurrency = res.currencies[0];

      setRates({
        robux: res?.robuxRate?.robux || 1000,
        usd: res?.robuxRate?.usd || 0.5,
      });
      setPrice(defaultCurrency.price);
      setSymbol(defaultCurrency.id);
      setChain(
        defaultCurrency.chains.find((e) => e.id == defaultCurrency.id) ||
          defaultCurrency.chains[0]
      );
      setExplorers(res.explorers);

      return res?.currencies || [];
    } catch (e) {
      console.error(e);
      return;
    }
  }

  async function fetchCryptoTransactions() {
    try {
      let res = await authedAPI('/trading/crypto/withdraw/transactions', 'GET');
      if (!Array.isArray(res.data)) return;

      setTransactions(res.data || []);
      return res;
    } catch (e) {
      console.error(e);
      return;
    }
  }

  function convertAmounts(robux, dollars, crypto) {
    if (!rates()) return;

    if (robux) {
      dollars =
        Math.floor((robux / rates().robux) * rates().usd * 10000) / 10000;
      crypto = Math.floor((dollars / price()) * 1000000000) / 1000000000;
      setRobux(robux);
      setDollars(dollars);
      setCrypto(crypto);
      return;
    }

    if (dollars) {
      robux = Math.round((dollars / rates().usd) * rates().robux * 100) / 100;
      crypto = Math.floor((dollars / price()) * 1000000000) / 1000000000;
      setDollars(dollars);
      setRobux(robux);
      setCrypto(crypto);
      return;
    }

    if (crypto) {
      dollars = Math.floor(crypto * price() * 10000) / 10000;
      robux = Math.round((dollars / rates().usd) * rates().robux * 100) / 100;
      setCrypto(crypto);
      setRobux(robux);
      setDollars(dollars);
      return;
    }
  }

  function availableChains() {
    return cryptoTypes().find((coin) => coin.id === symbol())?.chains || [];
  }

  function getCoin(symbol) {
    return cryptoTypes().find((coin) => coin.id === symbol);
  }

  function changeCrypto(symbol) {
    let coinInfo = getCoin(symbol);

    setSymbol(symbol);
    setChain(coinInfo.chains[0]);
    setPrice(coinInfo.price);
    convertAmounts(robux(), 0, 0);
  }

  function cancelCryptoTX(id) {
    let index = transactions().findIndex((tx) => tx.id === id);
    if (index < 0) return;

    let updatedStatus = {
      ...transactions()[index],
    };
    updatedStatus.status = 'cancelled';

    setTransactions([
      ...transactions().slice(0, index),
      updatedStatus,
      ...transactions().slice(index + 1),
    ]);
  }

  return (
    <>
      <div class="crypto-withdraw-container">
        <Show when={!cryptoTypes.loading} fallback={<Loader />}>
          <>
            <div class="withdraw-header">
              <div class="header-info">
                <img
                  src={`/assets/icons/cryptos/${symbol()}.png`}
                  height="24"
                  width="24"
                  alt=""
                />
                <span class="withdraw-text">
                  Withdrawing <span class="currency-name">{symbol()}</span>
                </span>
              </div>
              <div class="balance-display">
                <img
                  src="/assets/icons/balance-coin2.svg"
                  height="20"
                  width="20"
                  alt=""
                />
                <span class="balance-amount">
                  {robux()?.toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </span>
              </div>
            </div>

            <div class="selection-section">
              <div class="selector-box">
                <div class="selector-label">Currency</div>
                <div
                  class={
                    'selector-dropdown ' + (currencyDropdown() ? 'active' : '')
                  }
                  onClick={(e) => {
                    setCurrencyDropdown(!currencyDropdown());
                    e.stopPropagation();
                  }}
                >
                  <div class="selector-value">
                    <img
                      src={`/assets/icons/cryptos/${symbol()}.png`}
                      height="20"
                      width="20"
                      alt=""
                    />
                    <span>{symbol()}</span>
                  </div>
                  <svg
                    class="dropdown-arrow"
                    xmlns="http://www.w3.org/2000/svg"
                    width="12"
                    height="8"
                    viewBox="0 0 12 8"
                    fill="none"
                  >
                    <path
                      d="M1 1.5L6 6.5L11 1.5"
                      stroke="currentColor"
                      stroke-width="2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    />
                  </svg>

                  <div
                    class="dropdown-menu"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <For each={cryptoTypes()}>
                      {(crypto) => (
                        <div
                          class="dropdown-option"
                          onClick={() => {
                            changeCrypto(crypto?.id);
                            setCurrencyDropdown(false);
                          }}
                        >
                          <img
                            src={`/assets/icons/cryptos/${crypto.id}.png`}
                            height="20"
                            width="20"
                            alt=""
                          />
                          <span>{crypto?.id}</span>
                        </div>
                      )}
                    </For>
                  </div>
                </div>
              </div>

              <div class="selector-box">
                <div class="selector-label">Network</div>
                <div
                  class={
                    'selector-dropdown ' + (networkDropdown() ? 'active' : '')
                  }
                  onClick={(e) => {
                    setNetworkDropdown(!networkDropdown());
                    e.stopPropagation();
                  }}
                >
                  <div class="selector-value">
                    <span>{chain().id}</span>
                  </div>
                  <svg
                    class="dropdown-arrow"
                    xmlns="http://www.w3.org/2000/svg"
                    width="12"
                    height="8"
                    viewBox="0 0 12 8"
                    fill="none"
                  >
                    <path
                      d="M1 1.5L6 6.5L11 1.5"
                      stroke="currentColor"
                      stroke-width="2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    />
                  </svg>

                  <div
                    class="dropdown-menu"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <For each={availableChains()}>
                      {(chain) => (
                        <div
                          class="dropdown-option"
                          onClick={() => {
                            setChain(chain);
                            setNetworkDropdown(false);
                          }}
                        >
                          <span>{chain?.id}</span>
                        </div>
                      )}
                    </For>
                  </div>
                </div>
              </div>
            </div>

            <div class="address-section">
              <div class="address-box">
                <div class="address-label">
                  <img
                    src={`/assets/icons/cryptos/${symbol()}.png`}
                    height="16"
                    width="16"
                    alt=""
                  />
                  <span>Your {symbol()} Address</span>
                </div>
                <input
                  class="address-input"
                  placeholder={`Enter your ${symbol()} address`}
                  value={address()}
                  onInput={(e) => setAddress(e.target.value)}
                />
              </div>

              <div class="amount-box">
                <div class="amount-label">Withdraw Amount</div>
                <div class="amount-display">
                  <img
                    src={`/assets/icons/cryptos/${symbol()}.png`}
                    height="20"
                    width="20"
                    alt=""
                  />
                  <span class="amount-value">{crypto()}</span>
                  <span class="amount-symbol">{symbol()}</span>
                </div>
              </div>

              <div class="converter">
                <div class="converter-label">Amount Calculator</div>
                <div class="converter-inputs">
                  <div class="converter-input">
                    <img
                      src="/assets/icons/balance-coin2.svg"
                      width="20"
                      height="20"
                      alt=""
                    />
                    <input
                      type="number"
                      placeholder="0.00"
                      value={robux()}
                      onInput={(e) =>
                        convertAmounts(e.target.valueAsNumber, 0, 0)
                      }
                    />
                  </div>

                  <div class="converter-divider">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="16"
                      height="16"
                      viewBox="0 0 16 16"
                      fill="none"
                    >
                      <path
                        d="M3 6H13C13.55 6 14 6.45 14 7C14 7.55 13.55 8 13 8H3C2.45 8 2 7.55 2 7C2 6.45 2.45 6 3 6ZM3 10H13C13.55 10 14 10.45 14 11C14 11.55 13.55 12 13 12H3C2.45 12 2 11.55 2 11C2 10.45 2.45 10 3 10Z"
                        fill="#737985"
                      />
                    </svg>
                  </div>

                  <div class="converter-input">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="14"
                      height="14"
                      viewBox="0 0 8 11"
                      fill="none"
                    >
                      <path
                        d="M5.21667 3.86618V3.65588C5.21667 3.3 4.82778 3.12206 4.05 3.12206C3.28333 3.12206 2.9 3.3 2.9 3.65588V3.80147C2.9 4.01716 3.03333 4.15735 3.3 4.22206L5.95 4.85294C7.31667 5.17647 8 5.78039 8 6.66471V7.425C8 7.92108 7.79444 8.36863 7.38333 8.76765C6.98333 9.15588 6.36111 9.42549 5.51667 9.57647V10.5147C5.51667 10.8382 5.36111 11 5.05 11H3.16667C2.84444 11 2.68333 10.8382 2.68333 10.5147V9.625C1.77222 9.4848 1.09444 9.2152 0.65 8.81618C0.216667 8.41716 0 7.95882 0 7.44118V7.11765C0 6.83726 0.15 6.69706 0.45 6.69706H2.21667C2.51667 6.69706 2.66667 6.83726 2.66667 7.11765V7.31176C2.66667 7.67843 3.10556 7.86176 3.98333 7.86176C4.88333 7.86176 5.33333 7.68922 5.33333 7.34412V7.18235C5.33333 6.96667 5.11111 6.8049 4.66667 6.69706L2.1 6.03382C1.6 5.90441 1.16667 5.67255 0.8 5.33824C0.444444 4.99314 0.266667 4.6049 0.266667 4.17353V3.65588C0.266667 3.13824 0.455556 2.67451 0.833333 2.26471C1.22222 1.84412 1.83889 1.55833 2.68333 1.40735V0.485294C2.68333 0.161765 2.84444 0 3.16667 0H5.05C5.36111 0 5.51667 0.161765 5.51667 0.485294V1.42353C6.35 1.57451 6.95 1.8549 7.31667 2.26471C7.69444 2.66373 7.88333 3.12745 7.88333 3.65588V3.86618C7.88333 4.02794 7.84444 4.14118 7.76667 4.20588C7.7 4.27059 7.58333 4.30294 7.41667 4.30294H5.65C5.36111 4.30294 5.21667 4.15735 5.21667 3.86618Z"
                        fill="#ff8c32"
                      />
                    </svg>
                    <input
                      type="number"
                      placeholder="0.00"
                      value={dollars()}
                      onInput={(e) =>
                        convertAmounts(0, e.target.valueAsNumber, 0)
                      }
                    />
                  </div>

                  <div class="converter-divider">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="16"
                      height="16"
                      viewBox="0 0 16 16"
                      fill="none"
                    >
                      <path
                        d="M3 6H13C13.55 6 14 6.45 14 7C14 7.55 13.55 8 13 8H3C2.45 8 2 7.55 2 7C2 6.45 2.45 6 3 6ZM3 10H13C13.55 10 14 10.45 14 11C14 11.55 13.55 12 13 12H3C2.45 12 2 11.55 2 11C2 10.45 2.45 10 3 10Z"
                        fill="#737985"
                      />
                    </svg>
                  </div>

                  <div class="converter-input">
                    <img
                      src={`/assets/icons/cryptos/${symbol()}.png`}
                      height="20"
                      width="20"
                      alt=""
                    />
                    <input
                      type="number"
                      placeholder="0.00"
                      value={crypto()}
                      onInput={(e) =>
                        convertAmounts(0, 0, e.target.valueAsNumber)
                      }
                    />
                  </div>
                </div>
              </div>
            </div>

            <button
              class="withdraw-button"
              onClick={async () => {
                let res = await authedAPI(
                  '/trading/crypto/withdraw',
                  'POST',
                  JSON.stringify({
                    currency: symbol(),
                    chain: chain().id,
                    address: address(),
                    amount: robux(),
                  }),
                  true
                );
                if (res.success) {
                  setTransactions(
                    [res.transaction, ...transactions()].slice(0, 10)
                  );
                  createNotification(
                    'success',
                    `Successfully created a ${chain().coinName} withdrawal.`
                  );
                }
              }}
            >
              Withdraw
            </button>

            <div class="disclaimer">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="16"
                height="16"
                viewBox="0 0 16 16"
                fill="none"
              >
                <path
                  d="M8 0C3.58 0 0 3.58 0 8C0 12.42 3.58 16 8 16C12.42 16 16 12.42 16 8C16 3.58 12.42 0 8 0ZM8.8 12H7.2V7.2H8.8V12ZM8.8 5.6H7.2V4H8.8V5.6Z"
                  fill="#ff8c32"
                />
              </svg>
              <p class="disclaimer-text">
                Minimum withdrawal: ${formatNumber(chain()?.min * price())} + 5%
                Fee - Only send to {symbol()} addresses on {chain().id} network.
              </p>
            </div>

            <Show when={transactions().length > 0}>
              <div class="transactions-section">
                <h3 class="transactions-title">Recent Withdrawals</h3>
                <div class="transactions-list">
                  <For each={transactions()}>
                    {(transaction) => (
                      <CryptoTX
                        {...transaction}
                        explorers={explorers()}
                        cancel={cancelCryptoTX}
                      />
                    )}
                  </For>
                </div>
              </div>
            </Show>
          </>
        </Show>
      </div>

      <style jsx>{`
        .crypto-withdraw-container {
          width: 100%;
          display: flex;
          flex-direction: column;
          gap: 20px;
        }

        .withdraw-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 16px 20px;
          background: #1f2229;
          border: 1px solid #2a2d38;
          border-radius: 8px;
        }

        .header-info {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .withdraw-text {
          color: #b8bcc8;
          font-family: 'Montserrat', sans-serif;
          font-size: 14px;
          font-weight: 500;
        }

        .currency-name {
          color: #ff8c32;
          font-weight: 700;
        }

        .balance-display {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 8px 16px;
          background: rgba(255, 140, 50, 0.1);
          border: 1px solid rgba(255, 140, 50, 0.2);
          border-radius: 6px;
        }

        .balance-amount {
          color: #ffffff;
          font-family: 'Montserrat', sans-serif;
          font-size: 14px;
          font-weight: 700;
        }

        .selection-section {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 16px;
        }

        @media (max-width: 640px) {
          .selection-section {
            grid-template-columns: 1fr;
          }
        }

        .selector-box {
          background: #1f2229;
          border: 1px solid #2a2d38;
          border-radius: 8px;
          padding: 16px;
        }

        .selector-label {
          color: #b8bcc8;
          font-family: 'Montserrat', sans-serif;
          font-size: 12px;
          font-weight: 600;
          text-transform: uppercase;
          margin-bottom: 12px;
        }

        .selector-dropdown {
          position: relative;
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 12px;
          background: #191c25;
          border: 1px solid #2a2d38;
          border-radius: 6px;
          cursor: pointer;
          transition: all 0.2s;
        }

        .selector-dropdown:hover {
          border-color: #34373e;
        }

        .selector-dropdown.active {
          border-color: #ff8c32;
        }

        .selector-value {
          display: flex;
          align-items: center;
          gap: 8px;
          color: #ffffff;
          font-family: 'Montserrat', sans-serif;
          font-size: 14px;
          font-weight: 600;
        }

        .dropdown-arrow {
          color: #737985;
          transition: transform 0.2s;
        }

        .selector-dropdown.active .dropdown-arrow {
          transform: rotate(180deg);
          color: #ff8c32;
        }

        .dropdown-menu {
          display: none;
          position: absolute;
          top: calc(100% + 4px);
          left: 0;
          right: 0;
          background: #191c25;
          border: 1px solid #2a2d38;
          border-radius: 6px;
          overflow: hidden;
          z-index: 100;
          max-height: 200px;
          overflow-y: auto;
        }

        .dropdown-menu::-webkit-scrollbar {
          width: 6px;
        }

        .dropdown-menu::-webkit-scrollbar-track {
          background: #1f2229;
        }

        .dropdown-menu::-webkit-scrollbar-thumb {
          background: #34373e;
          border-radius: 3px;
        }

        .selector-dropdown.active .dropdown-menu {
          display: block;
        }

        .dropdown-option {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 12px;
          color: #b8bcc8;
          font-family: 'Montserrat', sans-serif;
          font-size: 14px;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.2s;
        }

        .dropdown-option:hover {
          background: #1f2229;
          color: #ffffff;
        }

        .address-section {
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .address-box {
          background: #1f2229;
          border: 1px solid #2a2d38;
          border-radius: 8px;
          padding: 16px;
        }

        .address-label {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-bottom: 12px;
          color: #b8bcc8;
          font-family: 'Montserrat', sans-serif;
          font-size: 12px;
          font-weight: 600;
          text-transform: uppercase;
        }

        .address-input {
          width: 100%;
          padding: 12px;
          background: #191c25;
          border: 1px solid #2a2d38;
          border-radius: 6px;
          color: #ffffff;
          font-family: 'Montserrat', monospace;
          font-size: 13px;
          font-weight: 500;
          outline: none;
          transition: border-color 0.2s;
        }

        .address-input::placeholder {
          color: #737985;
        }

        .address-input:focus {
          border-color: #ff8c32;
        }

        .amount-box {
          background: #1f2229;
          border: 1px solid #2a2d38;
          border-radius: 8px;
          padding: 16px;
        }

        .amount-label {
          color: #b8bcc8;
          font-family: 'Montserrat', sans-serif;
          font-size: 12px;
          font-weight: 600;
          text-transform: uppercase;
          margin-bottom: 12px;
        }

        .amount-display {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 12px;
          background: #191c25;
          border: 1px solid #2a2d38;
          border-radius: 6px;
        }

        .amount-value {
          flex: 1;
          color: #ffffff;
          font-family: 'Montserrat', sans-serif;
          font-size: 16px;
          font-weight: 700;
        }

        .amount-symbol {
          color: #737985;
          font-family: 'Montserrat', sans-serif;
          font-size: 14px;
          font-weight: 600;
        }

        .converter {
          background: #1f2229;
          border: 1px solid #2a2d38;
          border-radius: 8px;
          padding: 16px;
        }

        .converter-label {
          color: #b8bcc8;
          font-family: 'Montserrat', sans-serif;
          font-size: 12px;
          font-weight: 600;
          text-transform: uppercase;
          margin-bottom: 12px;
        }

        .converter-inputs {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-wrap: wrap;
        }

        @media (max-width: 640px) {
          .converter-inputs {
            flex-direction: column;
          }
        }

        .converter-input {
          flex: 1;
          min-width: 120px;
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 12px;
          background: #191c25;
          border: 1px solid #2a2d38;
          border-radius: 6px;
        }

        .converter-input input {
          flex: 1;
          background: none;
          border: none;
          outline: none;
          color: #ffffff;
          font-family: 'Montserrat', sans-serif;
          font-size: 14px;
          font-weight: 600;
          min-width: 0;
        }

        .converter-input input::placeholder {
          color: #737985;
        }

        .converter-input input::-webkit-outer-spin-button,
        .converter-input input::-webkit-inner-spin-button {
          -webkit-appearance: none;
          margin: 0;
        }

        .converter-input input[type='number'] {
          -moz-appearance: textfield;
        }

        .converter-divider {
          flex-shrink: 0;
        }

        @media (max-width: 640px) {
          .converter-divider {
            display: none;
          }
        }

        .withdraw-button {
          width: 100%;
          padding: 16px;
          background: #05b427;
          border: none;
          border-radius: 8px;
          color: #ffffff;
          font-family: 'Montserrat', sans-serif;
          font-size: 15px;
          font-weight: 700;
          text-transform: uppercase;
          cursor: pointer;
          transition: all 0.2s;
        }

        .withdraw-button:hover {
          transform: translateY(-1px);
        }

        .withdraw-button:active {
          transform: translateY(0);
        }

        .disclaimer {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          padding: 16px;
          background: rgba(255, 140, 50, 0.05);
          border: 1px solid rgba(255, 140, 50, 0.2);
          border-radius: 8px;
        }

        .disclaimer svg {
          flex-shrink: 0;
          margin-top: 2px;
        }

        .disclaimer-text {
          color: #b8bcc8;
          font-family: 'Montserrat', sans-serif;
          font-size: 13px;
          font-weight: 500;
          line-height: 1.6;
          margin: 0;
        }

        .transactions-section {
          margin-top: 8px;
        }

        .transactions-title {
          color: #ffffff;
          font-family: 'Montserrat', sans-serif;
          font-size: 16px;
          font-weight: 700;
          margin: 0 0 16px 0;
        }

        .transactions-list {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }
      `}</style>
    </>
  );
}

export default CryptoWithdraw;
