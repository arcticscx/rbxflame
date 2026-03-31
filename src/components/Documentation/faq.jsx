function FAQ(props) {
  return (
    <>
      <div class="faq-container">
        <div class="sections">
          <div>
            <h2 class="title">Frequently Asked Questions</h2>
            <p class="title-desc">Last Updated 12/03/2025</p>
          </div>

          <div class="section">
            <h2 class="point">1. What is RBXFlame?</h2>
            <p>
              RBXFlame is a platform where Roblox users can deposit and manage
              their in-game items. The site provides a secure environment to
              temporarily hold items and track them, with the ability to
              withdraw them back to verified Roblox accounts at any time.
            </p>
          </div>

          <div class="section">
            <h2 class="point">2. Who can use RBXFlame?</h2>
            <p>
              You must be at least 18 years old or the age of majority in your
              jurisdiction to use RBXFlame. By using the Service, you confirm
              that you meet this requirement.
            </p>
          </div>

          <div class="section">
            <h2 class="point">3. How do I create an account or sign in?</h2>
            <p>
              Users sign up or log in by entering their Roblox username on the
              platform. You will then receive a unique verification code, which
              must be placed in your Roblox profile blurb. Once verified, your
              account will be linked to RBXFlame.
            </p>
          </div>

          <div class="section">
            <h2 class="point">4. How do deposits and transactions work?</h2>
            <p>
              Users may deposit or interact with virtual items and digital
              assets through the platform. RBXFlame is not responsible for lost
              or delayed items due to technical issues or user errors.
            </p>
          </div>

          <div class="section">
            <h2 class="point">5. Are my personal details safe?</h2>
            <p>
              Yes. We follow reasonable technical and organizational measures to
              protect your personal information. For details, see our Privacy
              Policy.
            </p>
          </div>

          <div class="section">
            <h2 class="point">6. Can I withdraw items?</h2>
            <p>
              Users can withdraw virtual items to their Roblox accounts once
              they meet the platform’s requirements. Withdrawals are only
              processed to the verified Roblox account.
            </p>
          </div>

          <div class="section">
            <h2 class="point">
              7. What if I lose access to my Roblox account?
            </h2>
            <p>
              If you lose access to your Roblox account, you will also lose
              access to RBXFlame. It is essential to keep your Roblox account
              secure, as we cannot transfer items to unverified or different
              accounts.
            </p>
          </div>

          <div class="section">
            <h2 class="point">8. Who do I contact for support?</h2>
            <p>
              For questions or issues regarding your account or transactions,
              contact our support team at support@rbxflame.com.
            </p>
          </div>
        </div>
      </div>

      <style jsx>{`
        .faq-container {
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
          color: #ffffff;
          font-family: 'Montserrat', sans-serif;
          font-size: 32px;
          font-weight: 700;
          margin: 0 0 8px 0;
          background: #fff;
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

export default FAQ;
