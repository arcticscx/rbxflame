function AMLPolicy(props) {
  return (
    <>
      <div class="tos-container">
        <div class="sections">
          <div>
            <h2 class="title">Anti-Money Laundering Policy</h2>
            <p class="title-desc">Last Updated 02/16/2026</p>
          </div>

          <p>
            RBXFlame is committed to operating a legitimate platform and
            preventing misuse. This policy outlines our basic anti-fraud
            measures.
          </p>

          <div class="section">
            <h2 class="point">1. Verification Rights</h2>
            <p>
              We may request verification from any user at any time, which may
              include:
            </p>
            <ul>
              <li>Photo verification</li>
              <li>Email or phone verification</li>
              <li>Additional information if needed</li>
            </ul>
            <p>
              Failure to provide requested verification may result in account
              restrictions.
            </p>
          </div>

          <div class="section">
            <h2 class="point">2. Transaction Monitoring</h2>
            <p>We monitor transactions for unusual activity such as:</p>
            <ul>
              <li>Abnormally large or frequent transactions</li>
              <li>Patterns that suggest account abuse</li>
              <li>Use of multiple accounts</li>
            </ul>
          </div>

          <div class="section">
            <h2 class="point">3. Prohibited Activities</h2>
            <p>You may not use RBXFlame to:</p>
            <ul>
              <li>Launder money or convert proceeds from illegal activities</li>
              <li>Use multiple accounts to bypass limits or hide activity</li>
              <li>Provide false information</li>
              <li>Facilitate transactions for others</li>
            </ul>
          </div>

          <div class="section">
            <h2 class="point">4. Account Actions</h2>
            <p>If we detect suspicious activity, we may:</p>
            <ul>
              <li>Temporarily freeze your account</li>
              <li>Request additional verification</li>
              <li>Limit or disable withdrawals</li>
              <li>Permanently ban repeat offenders</li>
            </ul>
          </div>

          <div class="section">
            <h2 class="point">5. Your Responsibilities</h2>
            <p>By using RBXFlame, you agree to:</p>
            <ul>
              <li>Provide truthful information</li>
              <li>Use only one account</li>
              <li>Not use the platform for illegal purposes</li>
              <li>Respond to verification requests</li>
            </ul>
          </div>

          <div class="section">
            <h2 class="point">6. Updates</h2>
            <p>
              We may update this policy at any time. Continued use of the
              platform means you accept any changes.
            </p>
          </div>

          <div class="section">
            <h2 class="point">7. Contact</h2>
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

export default AMLPolicy;
