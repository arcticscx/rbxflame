import { createResource, createSignal, Show } from 'solid-js';
import { authedAPI } from '../../util/api';
import Loader from '../Loader/loader';

function CryptoDeposit(props) {
  const [robux, setRobux] = createSignal(0);
  const [dollars, setDollars] = createSignal(0);
  const [crypto, setCrypto] = createSignal(0);
  const [confirmations, setConfirmations] = createSignal(0);
  const [rates, setRates] = createSignal({});
  const [name, setName] = createSignal('');
  const [symbol, setSymbol] = createSignal('');
  const [address, { mutate }] = createResource(fetchCryptoDetails);
  const [copied, setCopied] = createSignal(false);
  const [termsAccepted, setTermsAccepted] = createSignal(false);

  async function fetchCryptoDetails() {
    try {
      let res = await authedAPI(
        '/trading/crypto/deposit/wallet',
        'POST',
        JSON.stringify({ currency: props.currency })
      );
      if (!res.address) return mutate(null);
      setRates({
        robux: res?.robuxRate?.robux || 1000,
        usd: res?.robuxRate?.usd || 0.5,
        crypto: res.currency.price || 0,
      });
      setName(res.currency.name);
      setSymbol(res.currency.id);
      setConfirmations(res.currency.confirmations);

      convertAmounts(1, 0, 0);

      return mutate(res.address);
    } catch (e) {
      console.log(e);
      return mutate(null);
    }
  }

  function convertAmounts(robux, dollars, crypto) {
    if (!rates()) return;

    if (robux) {
      dollars =
        Math.floor((robux / rates().robux) * rates().usd * 10000) / 10000;
      crypto = Math.floor((dollars / rates().crypto) * 1000000000) / 1000000000;
      setRobux(robux);
      setDollars(dollars);
      setCrypto(crypto);
      return;
    }

    if (dollars) {
      robux = Math.round((dollars / rates().usd) * rates().robux * 100) / 100;
      crypto = Math.floor((dollars / rates().crypto) * 1000000000) / 1000000000;
      setDollars(dollars);
      setRobux(robux);
      setCrypto(crypto);
      return;
    }

    if (crypto) {
      dollars = Math.floor(crypto * rates().crypto * 10000) / 10000;
      robux = Math.round((dollars / rates().usd) * rates().robux * 100) / 100;
      setCrypto(crypto);
      setRobux(robux);
      setDollars(dollars);
      return;
    }
  }

  function copyAddress() {
    navigator.clipboard.writeText(`${address()}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <>
      <div class="crypto-deposit-container">
        <Show when={!address.loading} fallback={<Loader />}>
          <>
            <Show when={!termsAccepted()}>
              <div class="terms-required-container">
                <div class="terms-icon">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="48"
                    height="48"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#ff8c32"
                    stroke-width="2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  >
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                    <polyline points="14 2 14 8 20 8"></polyline>
                    <line x1="16" y1="13" x2="8" y2="13"></line>
                    <line x1="16" y1="17" x2="8" y2="17"></line>
                    <polyline points="10 9 9 9 8 9"></polyline>
                  </svg>
                </div>
                <h3 class="terms-required-title">Terms Acceptance Required</h3>
                <p class="terms-required-desc">
                  Before depositing, you must read and accept our policies.
                </p>
                <div class="terms-checkbox-container-crypto">
                  <label class="terms-checkbox-label-crypto">
                    <input
                      type="checkbox"
                      checked={termsAccepted()}
                      onChange={(e) => setTermsAccepted(e.target.checked)}
                      class="terms-checkbox-crypto"
                    />
                    <span class="terms-text-crypto">
                      I have read and accept the{' '}
                      <a href="/tos" target="_blank" rel="noopener noreferrer">
                        Terms of Service
                      </a>
                      ,{' '}
                      <a href="/refund" target="_blank" rel="noopener noreferrer">
                        Refund Policy
                      </a>
                      ,{' '}
                      <a href="/aml" target="_blank" rel="noopener noreferrer">
                        AML Policy
                      </a>
                      , and{' '}
                      <a href="/kyc" target="_blank" rel="noopener noreferrer">
                        KYC Policy
                      </a>
                      . I understand that all deposits are final and non-refundable.
                    </span>
                  </label>
                </div>
                <button
                  class="terms-accept-btn"
                  onClick={() => termsAccepted() && setTermsAccepted(true)}
                  disabled={!termsAccepted()}
                >
                  Continue to Deposit
                </button>
              </div>
            </Show>
            <Show when={termsAccepted()}>
            <div class="deposit-header">
              <div class="header-info">
                <img src={props?.img} height="24" width="24" alt="" />
                <span class="deposit-text">
                  Depositing <span class="currency-name">{name()}</span>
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

            <div class="deposit-section">
              <div class="qr-section">
                <div class="qr-wrapper">
                  <img
                    src={`https://api.qrserver.com/v1/create-qr-code/?data=${address()}&size=300x300`}
                    class="qr-code"
                    alt="QR Code"
                  />
                </div>
              </div>

              <div class="info-section">
                <div class="address-box">
                  <div class="address-label">
                    <img src={props?.img} height="16" width="16" alt="" />
                    <span>{symbol()} Address</span>
                  </div>
                  <div class="address-content">
                    <span class="address-text">{address()}</span>
                    <button
                      class={`copy-btn ${copied() ? 'copied' : ''}`}
                      onClick={() => copyAddress()}
                    >
                      {copied() ? (
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          width="14"
                          height="14"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          stroke-width="2"
                          stroke-linecap="round"
                          stroke-linejoin="round"
                        >
                          <polyline points="20 6 9 17 4 12"></polyline>
                        </svg>
                      ) : (
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          width="14"
                          height="16"
                          viewBox="0 0 14 16"
                          fill="currentColor"
                        >
                          <path d="M8.62259 2.2981H1.52163C0.681259 2.2981 0 2.97936 0 3.81974V13.964C0 14.8043 0.681259 15.4856 1.52163 15.4856H8.62259C9.46297 15.4856 10.1442 14.8043 10.1442 13.964V3.81974C10.1442 2.97936 9.46297 2.2981 8.62259 2.2981Z" />
                          <path d="M13.1876 1.79089V11.9351C13.1864 12.3383 13.0257 12.7246 12.7406 13.0097C12.4555 13.2948 12.0692 13.4555 11.666 13.4567H11.1588V3.81974C11.1588 3.14713 10.8916 2.50208 10.416 2.02647C9.94036 1.55087 9.2953 1.28368 8.6227 1.28368H3.13467C3.23932 0.987696 3.43295 0.731325 3.68902 0.549713C3.9451 0.368101 4.25107 0.270139 4.56501 0.269257H11.666C12.0692 0.270461 12.4555 0.431162 12.7406 0.716263C13.0257 1.00136 13.1864 1.3877 13.1876 1.79089Z" />
                        </svg>
                      )}
                    </button>
                  </div>
                </div>

                <div class="amount-box">
                  <div class="amount-label">Send Amount</div>
                  <div class="amount-display">
                    <img src={props?.img} height="20" width="20" alt="" />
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
                      <img src={props?.img} height="20" width="20" alt="" />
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
            </div>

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
                Only send {symbol()} to this address. You will be credited after{' '}
                {confirmations()} network confirmations. Sending any other asset
                will result in permanent loss.
              </p>
            </div>
            </Show>
          </>
        </Show>
      </div>

      <style jsx>{`
        .crypto-deposit-container {
          width: 100%;
          display: flex;
          flex-direction: column;
          gap: 20px;
        }

        .terms-required-container {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 48px 32px;
          background: #1f2229;
          border: 1px solid #2a2d38;
          border-radius: 12px;
          text-align: center;
          gap: 24px;
        }

        .terms-icon {
          margin-bottom: 8px;
        }

        .terms-required-title {
          color: #ffffff;
          font-family: 'Montserrat', sans-serif;
          font-size: 20px;
          font-weight: 700;
          margin: 0;
        }

        .terms-required-desc {
          color: #b8bcc8;
          font-family: 'Montserrat', sans-serif;
          font-size: 14px;
          line-height: 1.6;
          margin: 0;
          max-width: 500px;
        }

        .terms-checkbox-container-crypto {
          width: 100%;
          max-width: 550px;
          margin: 8px auto;
          padding: 20px;
          background: #191c25;
          border: 1px solid #2a2d38;
          border-radius: 8px;
        }

        .terms-checkbox-label-crypto {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          cursor: pointer;
          text-align: left;
        }

        .terms-checkbox-crypto {
          margin-top: 2px;
          width: 18px;
          height: 18px;
          cursor: pointer;
          flex-shrink: 0;
          accent-color: #ff8c32;
        }

        .terms-text-crypto {
          color: #b8bcc8;
          font-family: 'Montserrat', sans-serif;
          font-size: 13px;
          line-height: 1.6;
        }

        .terms-text-crypto a {
          color: #ff8c32;
          text-decoration: none;
          font-weight: 600;
          transition: color 0.2s;
        }

        .terms-text-crypto a:hover {
          color: #ffa355;
          text-decoration: underline;
        }

        .terms-accept-btn {
          padding: 14px 32px;
          background: linear-gradient(90deg, #ff8c32 0%, #ffa355 100%);
          color: #ffffff;
          font-family: 'Montserrat', sans-serif;
          font-size: 14px;
          font-weight: 700;
          border: none;
          border-radius: 8px;
          cursor: pointer;
          transition: all 0.2s;
        }

        .terms-accept-btn:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 4px 12px rgba(255, 140, 50, 0.3);
        }

        .terms-accept-btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .deposit-header {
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

        .deposit-text {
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

        .deposit-section {
          display: grid;
          grid-template-columns: auto 1fr;
          gap: 24px;
        }

        @media (max-width: 768px) {
          .deposit-section {
            grid-template-columns: 1fr;
          }
        }

        .qr-section {
          display: flex;
          align-items: flex-start;
          justify-content: center;
        }

        .qr-wrapper {
          padding: 16px;
          background: #1f2229;
          border: 1px solid #2a2d38;
          border-radius: 8px;
        }

        .qr-code {
          width: 160px;
          height: 160px;
          border-radius: 4px;
        }

        .info-section {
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

        .address-content {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 12px;
          background: #191c25;
          border: 1px solid #2a2d38;
          border-radius: 6px;
        }

        .address-text {
          flex: 1;
          color: #ffffff;
          font-family: 'Montserrat', monospace;
          font-size: 13px;
          font-weight: 500;
          word-break: break-all;
        }

        .copy-btn {
          background: none;
          border: none;
          color: #737985;
          cursor: pointer;
          padding: 8px;
          border-radius: 6px;
          transition: all 0.2s;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .copy-btn:hover {
          background: rgba(154, 160, 193, 0.1);
          color: #ff8c32;
        }

        .copy-btn.copied {
          color: #05b427;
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
      `}</style>
    </>
  );
}

export default CryptoDeposit;
