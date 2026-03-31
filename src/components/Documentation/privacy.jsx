function PrivacyPolicy(props) {
  return (
    <>
      <div class="tos-container">
        <div class="sections">
          <div>
            <h2 class="title">Privacy Policy</h2>
            <p class="title-desc">Last Updated 12/03/2025</p>
          </div>

          <p>
            This Privacy Policy ("Policy") describes how RBXFlame ("we," "us,"
            or "our") collects, uses, and protects your personal information
            when you use our website, services, and any related applications
            (collectively, the "Service"). By using the Service, you consent to
            the practices described in this Policy.
          </p>

          <div class="section">
            <h2 class="point">1. Information We Collect</h2>
            <p>
              We may collect personal information you provide directly, such as
              your email address, username, and account credentials. We may also
              collect information automatically, including IP addresses, device
              information, and usage data.
            </p>
          </div>

          <div class="section">
            <h2 class="point">2. Use of Information</h2>
            <p>
              We use the information we collect to provide, maintain, and
              improve the Service, communicate with you, and ensure security and
              compliance. We may also use your information for analytics and
              research purposes.
            </p>
          </div>

          <div class="section">
            <h2 class="point">3. Sharing of Information</h2>
            <p>
              We do not sell your personal information. We may share information
              with service providers or legal authorities when required by law
              or to protect our rights and the safety of our users.
            </p>
          </div>

          <div class="section">
            <h2 class="point">4. Data Security</h2>
            <p>
              We implement reasonable technical and organizational measures to
              protect your information from unauthorized access, disclosure, or
              destruction. However, no method of transmission or storage is
              completely secure.
            </p>
          </div>

          <div class="section">
            <h2 class="point">5. User Rights</h2>
            <p>
              You have the right to access, correct, or delete your personal
              information. You may also opt out of certain data collection or
              communications by contacting us at support@rbxflame.com.
            </p>
          </div>

          <div class="section">
            <h2 class="point">6. Cookies and Tracking</h2>
            <p>
              The Service may use cookies, web beacons, and similar technologies
              to improve functionality and user experience. You can manage your
              cookie preferences through your browser settings.
            </p>
          </div>

          <div class="section">
            <h2 class="point">7. Third-Party Services</h2>
            <p>
              Our Service may include links or integrations with third-party
              services. We are not responsible for the privacy practices or
              content of third-party services.
            </p>
          </div>

          <div class="section">
            <h2 class="point">8. Children’s Privacy</h2>
            <p>
              The Service is intended for users aged 18 and above. We do not
              knowingly collect personal information from children under 18.
            </p>
          </div>

          <div class="section">
            <h2 class="point">9. Changes to This Policy</h2>
            <p>
              We may update this Privacy Policy at any time. Updated policies
              will be posted on the Service with a revised "Last Updated" date.
              Your continued use of the Service constitutes acceptance of the
              updated Policy.
            </p>
          </div>

          <div class="section">
            <h2 class="point">10. Contact Us</h2>
            <p>
              If you have questions about this Privacy Policy or your personal
              information, please contact us at support@rbxflame.com.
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

export default PrivacyPolicy;
