import { createSignal, Show } from 'solid-js';
import { authedAPI, createNotification } from '../../util/api';

function CardDeposit(props) {
  const [amount, setAmount] = createSignal(1);
  const [robux, setRobux] = createSignal(0);
  const [isLoading, setIsLoading] = createSignal(false);
  const [termsAccepted, setTermsAccepted] = createSignal(false);
  const [rate, setRate] = createSignal({ robux: 1.470588, usd: 1 });

  const presetAmounts = [5, 10, 20, 50, 100, 200];

  // Calculate robux when amount changes
  const calculateRobux = (usdAmount) => {
    const calculatedRobux = Math.floor((usdAmount / rate().usd) * rate().robux);
    setRobux(calculatedRobux);
  };

  // Set amount and calculate robux
  const setAmountValue = (value) => {
    if (value < 1) value = 1;
    if (value > 500) value = 500;
    setAmount(value);
    calculateRobux(value);
  };

  // Initialize with default amount
  calculateRobux(amount());

  const handleDeposit = async () => {
    if (amount() < 1) {
      createNotification('error', 'Minimum deposit amount is $1.00');
      return;
    }

    if (amount() > 500) {
      createNotification('error', 'Maximum deposit amount is $500.00');
      return;
    }

    if (!termsAccepted()) {
      createNotification('error', 'Please accept the Terms of Service');
      return;
    }

    setIsLoading(true);

    try {
      const response = await authedAPI(
        '/trading/card/deposit/create',
        'POST',
        JSON.stringify({ amount: amount() })
      );

      if (response.checkoutUrl) {
        // Redirect to Shopify checkout
        window.location.href = response.checkoutUrl;
      } else {
        createNotification('error', 'Failed to create checkout session');
      }
    } catch (error) {
      console.error('Card deposit error:', error);
      createNotification('error', error.error || 'Failed to create deposit');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <div class="card-deposit-container">
        <div class="deposit-header">
          <div class="header-info">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#ff8c32"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <rect x="1" y="4" width="22" height="16" rx="2" ry="2"></rect>
              <line x1="1" y1="10" x2="23" y2="10"></line>
            </svg>
            <span class="deposit-text">Card Deposit</span>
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
                minimumFractionDigits: 0,
                maximumFractionDigits: 0,
              })}
            </span>
          </div>
        </div>

        <div class="deposit-content">
          <div class="amount-section">
            <div class="amount-label">Deposit Amount (USD)</div>
            <div class="amount-input-wrapper">
              <span class="dollar-sign">$</span>
              <input
                type="number"
                class="amount-input"
                min="1"
                max="500"
                step="0.01"
                value={amount()}
                onInput={(e) => setAmountValue(parseFloat(e.target.value) || 0)}
                placeholder="10.00"
              />
            </div>
            <div class="amount-limits">Min: $1.00 - Max: $500.00</div>
          </div>

          <div class="preset-amounts">
            <div class="preset-label">Quick Select</div>
            <div class="preset-buttons">
              {presetAmounts.map((preset) => (
                <button
                  class={`preset-btn ${amount() === preset ? 'active' : ''}`}
                  onClick={() => setAmountValue(preset)}
                >
                  ${preset}
                </button>
              ))}
            </div>
          </div>

          <div class="rate-display">
            <div class="rate-item">
              <span class="rate-label">Exchange Rate:</span>
              <span class="rate-value">
                ${rate().usd} = {rate().robux.toFixed(2)} Credits
              </span>
            </div>
            <div class="rate-item total">
              <span class="rate-label">You'll Receive:</span>
              <span class="rate-value highlighted">
                <img
                  src="/assets/icons/balance-coin2.svg"
                  height="16"
                  width="16"
                  alt=""
                />
                {robux().toLocaleString()}
              </span>
            </div>
          </div>

          <div class="terms-section">
            <label class="terms-checkbox-label">
              <input
                type="checkbox"
                checked={termsAccepted()}
                onChange={(e) => setTermsAccepted(e.target.checked)}
                class="terms-checkbox"
              />
              <span class="terms-text">
                I accept the{' '}
                <a href="/tos" target="_blank" rel="noopener noreferrer">
                  Terms of Service
                </a>
                ,{' '}
                <a href="/refund" target="_blank" rel="noopener noreferrer">
                  Refund Policy
                </a>
                ,{' '}
                <a href="/aml" target="_blank" rel="noopener noreferrer">
                  AML
                </a>
                , and{' '}
                <a href="/kyc" target="_blank" rel="noopener noreferrer">
                  KYC Policy
                </a>
              </span>
            </label>
          </div>

          <button
            class="deposit-btn"
            onClick={handleDeposit}
            disabled={isLoading() || !termsAccepted() || amount() < 1}
          >
            <Show when={isLoading()} fallback="Proceed to Checkout">
              Processing...
            </Show>
          </button>

          <div class="info-box">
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
            <div class="info-text">
              <p>
                You'll be redirected to a secure checkout page. Your Credits
                balance will be credited automatically after payment
                confirmation.
              </p>
              <p style="margin-top: 8px;">
                <strong>All card deposits are final and non-refundable.</strong>{' '}
                Chargebacks will result in account termination.
              </p>
            </div>
          </div>
        </div>
      </div>

      <style jsx>{`
        .card-deposit-container {
          width: 100%;
          max-width: 600px;
          margin: 0 auto;
          font-family: 'Montserrat', sans-serif;
        }

        .deposit-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 24px;
          padding-bottom: 16px;
          border-bottom: 1px solid #2a2d38;
        }

        .header-info {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .deposit-text {
          font-size: 18px;
          font-weight: 600;
          color: #b8bcc8;
        }

        .currency-name {
          color: #ff8c32;
        }

        .balance-display {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 8px 16px;
          background: rgba(255, 140, 50, 0.1);
          border-radius: 8px;
        }

        .balance-amount {
          font-size: 16px;
          font-weight: 700;
          color: #fff;
        }

        .deposit-content {
          display: flex;
          flex-direction: column;
          gap: 24px;
        }

        .amount-section {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .amount-label {
          font-size: 14px;
          font-weight: 600;
          color: #ffffff;
        }

        .amount-input-wrapper {
          position: relative;
          display: flex;
          align-items: center;
        }

        .dollar-sign {
          position: absolute;
          left: 20px;
          font-size: 24px;
          font-weight: 700;
          color: #ffffff;
          pointer-events: none;
        }

        .amount-input {
          width: 100%;
          padding: 16px 20px 16px 48px;
          background: #1f2229;
          border: 2px solid #2a2d38;
          border-radius: 8px;
          color: #ffffff;
          font-size: 24px;
          font-weight: 700;
          font-family: 'Montserrat', sans-serif;
          transition: all 0.2s;
        }

        .amount-input:focus {
          outline: none;
          border-color: #3a3d45;
          background: #24272f;
        }

        .amount-input::-webkit-inner-spin-button,
        .amount-input::-webkit-outer-spin-button {
          -webkit-appearance: none;
          margin: 0;
        }

        .amount-limits {
          font-size: 12px;
          color: #737985;
        }

        .preset-amounts {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .preset-label {
          font-size: 14px;
          font-weight: 600;
          color: #ffffff;
        }

        .preset-buttons {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 8px;
        }

        .preset-btn {
          padding: 12px;
          background: #1f2229;
          border: 2px solid #2a2d38;
          border-radius: 8px;
          color: #b8bcc8;
          font-size: 16px;
          font-weight: 600;
          font-family: 'Montserrat', sans-serif;
          cursor: pointer;
          transition: all 0.2s;
        }

        .preset-btn:hover {
          background: #24272f;
          border-color: #34373e;
        }

        .preset-btn.active {
          background: rgba(255, 140, 50, 0.15);
          border-color: #ff8c32;
          color: #ff8c32;
        }

        .rate-display {
          display: flex;
          flex-direction: column;
          gap: 12px;
          padding: 16px;
          background: rgba(31, 34, 41, 0.6);
          border: 1px solid #2a2d38;
          border-radius: 8px;
        }

        .rate-item {
          display: flex;
          justify-content: space-between;
          align-items: center;
          font-size: 14px;
        }

        .rate-item.total {
          padding-top: 12px;
          border-top: 1px solid #2a2d38;
        }

        .rate-label {
          color: #737985;
          font-weight: 500;
        }

        .rate-value {
          color: #b8bcc8;
          font-weight: 600;
        }

        .rate-value.highlighted {
          display: flex;
          align-items: center;
          gap: 6px;
          color: #fff;
          font-size: 16px;
        }

        .terms-section {
          padding: 16px;
          background: rgba(31, 34, 41, 0.4);
          border: 1px solid #2a2d38;
          border-radius: 8px;
        }

        .terms-checkbox-label {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          cursor: pointer;
        }

        .terms-checkbox {
          width: 18px;
          height: 18px;
          min-width: 18px;
          margin-top: 2px;
          cursor: pointer;
          accent-color: #4caf50;
        }

        .terms-text {
          font-size: 13px;
          color: #b8bcc8;
          line-height: 1.5;
        }

        .terms-text a {
          color: #ff8c32;
          text-decoration: none;
          transition: color 0.2s;
        }

        .terms-text a:hover {
          color: #ffa355;
        }

        .deposit-btn {
          width: 100%;
          padding: 16px;
          background: linear-gradient(90deg, #05b427 0%, #06d42f 100%);
          border: none;
          border-radius: 8px;
          color: #ffffff;
          font-size: 16px;
          font-weight: 700;
          font-family: 'Montserrat', sans-serif;
          cursor: pointer;
          transition: all 0.3s;
          display: flex;
          align-items: center;
          justify-content: center;
          min-height: 52px;
        }

        .deposit-btn:hover:not(:disabled) {
          transform: translateY(-2px);
        }

        .deposit-btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .info-box {
          display: flex;
          gap: 12px;
          padding: 16px;
          background: rgba(255, 140, 50, 0.08);
          border: 1px solid rgba(255, 140, 50, 0.2);
          border-radius: 8px;
        }

        .info-box svg {
          min-width: 16px;
          margin-top: 2px;
        }

        .info-text {
          font-size: 12px;
          color: #b8bcc8;
          line-height: 1.6;
        }

        .info-text strong {
          color: #ff8c32;
          font-weight: 600;
        }

        @media (max-width: 768px) {
          .preset-buttons {
            grid-template-columns: repeat(2, 1fr);
          }

          .amount-input {
            font-size: 20px;
          }
        }
      `}</style>
    </>
  );
}

export default CardDeposit;
