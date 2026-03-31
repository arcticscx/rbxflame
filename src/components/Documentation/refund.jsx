function RefundPolicy(props) {
  return (
    <>
      <div class="tos-container">
        <div class="sections">
          <div>
            <h2 class="title">Refund and Return Policy</h2>
            <p class="title-desc">Last Updated 02/16/2026</p>
          </div>

          <p>
            This Refund and Return Policy ("Policy") describes the refund and
            return procedures for RBXFlame ("we," "us," or "our"). By using our
            Service and making any deposits or purchases, you acknowledge and
            agree to this Policy.
          </p>

          <div class="section">
            <h2 class="point">1. No Refunds Policy</h2>
            <p>
              All deposits made to RBXFlame are final and non-refundable. Once
              you deposit funds or virtual items into your account, you cannot
              request a refund or chargeback for any reason, including but not
              limited to:
            </p>
            <ul>
              <li>Change of mind or buyer's remorse</li>
              <li>Dissatisfaction with service features</li>
              <li>Loss of items due to gambling activities</li>
              <li>Account suspension or termination</li>
              <li>Technical issues or service interruptions</li>
            </ul>
          </div>

          <div class="section">
            <h2 class="point">2. Virtual Currency and Items</h2>
            <p>
              All virtual currency, items, and digital assets deposited or
              purchased through RBXFlame have no real-world monetary value
              outside of the platform. These assets cannot be exchanged for cash
              or any real-world goods or services.
            </p>
            <p>
              By depositing, you acknowledge that you are purchasing virtual
              entertainment services and digital goods for personal use within
              the platform only.
            </p>
          </div>

          <div class="section">
            <h2 class="point">3. Chargebacks and Disputes</h2>
            <p>
              Initiating a chargeback or payment dispute after making a deposit
              is strictly prohibited and constitutes a violation of our Terms of
              Service. Any user who initiates a chargeback will:
            </p>
            <ul>
              <li>Have their account immediately suspended or terminated</li>
              <li>Forfeit all account balances and virtual items</li>
              <li>Be permanently banned from the platform</li>
              <li>Be subject to legal action to recover damages and fees</li>
            </ul>
            <p>
              We work with payment processors to identify and prevent fraudulent
              chargebacks. Multiple chargebacks may result in reports to fraud
              prevention agencies.
            </p>
          </div>

          <div class="section">
            <h2 class="point">4. Payment Processing Errors</h2>
            <p>
              If you believe you have been charged incorrectly due to a
              technical error or payment processing mistake, you must contact
              our support team at support@rbxflame.com within 48 hours of the
              transaction.
            </p>
            <p>
              We will investigate legitimate payment errors and may issue
              credits or corrections at our sole discretion. This does not
              constitute a refund policy and applies only to verifiable
              technical errors.
            </p>
          </div>

          <div class="section">
            <h2 class="point">5. Terms and Conditions Violation</h2>
            <p>
              If your account is suspended or terminated due to violation of our
              Terms of Service, you forfeit all rights to any deposits, virtual
              currency, items, or account balances. No refunds or compensation
              will be provided.
            </p>
          </div>

          <div class="section">
            <h2 class="point">6. Service Termination</h2>
            <p>
              In the event that RBXFlame permanently discontinues its services,
              we are not obligated to provide refunds for deposits or virtual
              items. We reserve the right to terminate the Service at any time
              without prior notice.
            </p>
          </div>

          <div class="section">
            <h2 class="point">7. Risk Acknowledgment</h2>
            <p>By using RBXFlame, you acknowledge and accept that:</p>
            <ul>
              <li>
                Virtual currency and items have no guaranteed value and can be
                lost through gameplay
              </li>
              <li>
                The platform involves games of chance where losses are expected
              </li>
              <li>
                Deposits are made voluntarily with full understanding of these
                risks
              </li>
              <li>
                You are using only disposable income you can afford to lose
              </li>
            </ul>
          </div>

          <div class="section">
            <h2 class="point">8. Withdrawal Policy</h2>
            <p>
              Users may withdraw virtual items according to our Withdrawal
              Policy. Withdrawals are subject to additional terms, conditions,
              and potential fees. The ability to withdraw does not constitute a
              refund of deposits.
            </p>
          </div>

          <div class="section">
            <h2 class="point">9. Exceptions</h2>
            <p>
              RBXFlame reserves the right to issue refunds, credits, or
              compensation in exceptional circumstances at our sole discretion.
              Such exceptions do not create any obligation or precedent for
              future refunds.
            </p>
          </div>

          <div class="section">
            <h2 class="point">10. Changes to This Policy</h2>
            <p>
              We may update this Refund Policy at any time. Updated policies
              will be posted with a revised "Last Updated" date. Your continued
              use of the Service after changes constitutes acceptance of the
              updated Policy.
            </p>
          </div>

          <div class="section">
            <h2 class="point">11. Contact Us</h2>
            <p>
              If you have questions about this Refund Policy, please contact us
              at support@rbxflame.com. Please note that contacting support does
              not guarantee a refund and all deposits remain non-refundable
              unless otherwise determined at our sole discretion.
            </p>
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

export default RefundPolicy;
