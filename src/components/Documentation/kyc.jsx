function KYCPolicy(props) {
  return (
    <>
      <div class="tos-container">
        <div class="sections">
          <div>
            <h2 class="title">Know Your Customer (KYC) Policy</h2>
            <p class="title-desc">Last Updated 02/16/2026</p>
          </div>

          <p>
            This policy outlines when and how we may verify user identity on
            RBXFlame.
          </p>

          <div class="section">
            <h2 class="point">1. When Verification May Be Required</h2>
            <p>
              We may ask you to verify your identity at any time, including:
            </p>
            <ul>
              <li>Before processing large withdrawals</li>
              <li>If we detect unusual account activity</li>
              <li>Random security checks</li>
              <li>When required for payment processing</li>
            </ul>
          </div>

          <div class="section">
            <h2 class="point">2. What We Might Request</h2>
            <p>Depending on the situation, we may ask for:</p>
            <ul>
              <li>Photo verification (selfie)</li>
              <li>Email or phone verification</li>
              <li>Government ID (for large withdrawals)</li>
              <li>Additional information as needed</li>
            </ul>
            <p>Documents should be clear and not expired.</p>
          </div>

          <div class="section">
            <h2 class="point">3. Processing</h2>
            <p>
              Verification typically takes 24-72 hours. We'll notify you once
              complete or if we need additional information.
            </p>
          </div>

          <div class="section">
            <h2 class="point">4. If You Don't Verify</h2>
            <p>Not completing verification when requested may result in:</p>
            <ul>
              <li>Withdrawal restrictions</li>
              <li>Account limitations</li>
              <li>Account suspension</li>
            </ul>
          </div>

          <div class="section">
            <h2 class="point">5. Privacy</h2>
            <p>
              Your verification information is stored securely and only accessed
              by authorized staff. We don't share it with third parties except
              as required by law. See our <a href="/privacy">Privacy Policy</a>{' '}
              for more details.
            </p>
          </div>

          <div class="section">
            <h2 class="point">6. Your Responsibilities</h2>
            <p>By using RBXFlame, you agree to:</p>
            <ul>
              <li>Provide truthful information</li>
              <li>Submit genuine documents</li>
              <li>Respond to verification requests promptly</li>
              <li>Not use fake identities or multiple accounts</li>
            </ul>
          </div>

          <div class="section">
            <h2 class="point">7. Updates</h2>
            <p>
              We may update this policy at any time. Continued use means you
              accept any changes.
            </p>
          </div>

          <div class="section">
            <h2 class="point">8. Contact</h2>
            <p>Questions? Contact support@rbxflame.com.</p>
          </div>
        </div>
      </div>

      <style jsx>{`
        .tos-container {
          width: 100%;
          max-width: 1175px;
          height: fit-content;
          box-sizing: border-box;
          padding: 30px 20px;
          margin: 0 auto;
          color: #b8bcc8;
          font-family: 'Montserrat', sans-serif;
          font-size: 14px;
          font-weight: 400;
          line-height: 1.6;
        }

        .title {
          font-family: 'Montserrat', sans-serif;
          font-size: 32px;
          font-weight: 700;
          margin: 0 0 8px 0;
          background: linear-gradient(90deg, #fff 0%, #fff 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }

        .title-desc {
          color: #737985;
          font-family: 'Montserrat', sans-serif;
          font-size: 14px;
          font-weight: 500;
          margin: 0 0 30px 0;
        }

        .point {
          color: #ffffff;
          font-family: 'Montserrat', sans-serif;
          font-size: 18px;
          font-weight: 700;
          margin: 0 0 12px 0;
          padding-left: 12px;
          border-left: 3px solid var(--primary-color);
        }

        .sections {
          display: flex;
          flex-direction: column;
          gap: 32px;
          background: rgba(25, 28, 37, 0.6);
          border: 1px solid #2a2d38;
          border-radius: 12px;
          padding: 32px;
        }

        .sections > p {
          color: #b8bcc8;
          line-height: 1.8;
          margin: 0;
        }

        .section {
          display: flex;
          flex-direction: column;
          gap: 12px;
          padding: 20px;
          background: rgba(30, 33, 43, 0.4);
          border: 1px solid #2a2d38;
          border-radius: 8px;
          transition: all 0.2s ease;
        }

        .section:hover {
          background: rgba(30, 33, 43, 0.6);
          border-color: #34373e;
        }

        .section p {
          color: #b8bcc8;
          line-height: 1.8;
          margin: 0;
        }

        ul {
          margin: 8px 0;
          padding-left: 24px;
        }

        li {
          margin: 6px 0;
          color: #b8bcc8;
        }

        a {
          color: #ff8c32;
          text-decoration: none;
          transition: color 0.2s;
        }

        a:hover {
          color: #ffa355;
        }

        @media (max-width: 768px) {
          .sections {
            padding: 20px;
          }

          .title {
            font-size: 24px;
          }

          .point {
            font-size: 16px;
          }
        }
      `}</style>
    </>
  );
}

export default KYCPolicy;
