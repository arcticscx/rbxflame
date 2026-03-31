import { A } from '@solidjs/router';

function Footer(props) {
  const currentYear = new Date().getFullYear();

  return (
    <footer
      class="footer"
      classList={{
        'sidebar-visible': props.sidebarVisible,
        'hide-on-mobile': props.hideOnMobile,
      }}
    >
      <div class="footer-content">
        <div class="footer-left">
          <span class="copyright">
            © {currentYear} RBXFlame.com, All rights reserved.
          </span>
        </div>
        <div class="footer-right">
          <div class="footer-links">
            <A href="/fairness">
              <span class="footer-link">Fairness</span>
            </A>
            <span class="footer-separator">/</span>
            <A href="/tos">
              <span class="footer-link">Terms</span>
            </A>
            <span class="footer-separator">/</span>
            <A href="/refund">
              <span class="footer-link">Refund</span>
            </A>
            <span class="footer-separator">/</span>
            <A href="/privacy">
              <span class="footer-link">Privacy</span>
            </A>
            <span class="footer-separator">/</span>
            <A href="/aml">
              <span class="footer-link">AML</span>
            </A>
            <span class="footer-separator">/</span>
            <A href="/kyc">
              <span class="footer-link">KYC</span>
            </A>
            <span class="footer-separator">/</span>
            <A href="/faq">
              <span class="footer-link">Help</span>
            </A>
          </div>
          <div class="social-icons">
            <a
              href="https://twitter.com"
              target="_blank"
              rel="noopener noreferrer"
              class="social-icon"
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="currentColor"
              >
                <path d="M23.953 4.57a10 10 0 01-2.825.775 4.958 4.958 0 002.163-2.723c-.951.555-2.005.959-3.127 1.184a4.92 4.92 0 00-8.384 4.482C7.69 8.095 4.067 6.13 1.64 3.162a4.822 4.822 0 00-.666 2.475c0 1.71.87 3.213 2.188 4.096a4.904 4.904 0 01-2.228-.616v.06a4.923 4.923 0 003.946 4.827 4.996 4.996 0 01-2.212.085 4.936 4.936 0 004.604 3.417 9.867 9.867 0 01-6.102 2.105c-.39 0-.779-.023-1.17-.067a13.995 13.995 0 007.557 2.209c9.053 0 13.998-7.496 13.998-13.985 0-.21 0-.42-.015-.63A9.935 9.935 0 0024 4.59z" />
              </svg>
            </a>
            <a
              href="https://discord.gg/rbxflame"
              target="_blank"
              rel="noopener noreferrer"
              class="social-icon"
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="currentColor"
              >
                <path d="M20.317 4.3698a19.7913 19.7913 0 00-4.8851-1.5152.0741.0741 0 00-.0785.0371c-.211.3753-.4447.8648-.6083 1.2495-1.8447-.2762-3.68-.2762-5.4868 0-.1636-.3933-.4058-.8742-.6177-1.2495a.077.077 0 00-.0785-.037 19.7363 19.7363 0 00-4.8852 1.515.0699.0699 0 00-.0321.0277C.5334 9.0458-.319 13.5799.0992 18.0578a.0824.0824 0 00.0312.0561c2.0528 1.5076 4.0413 2.4228 5.9929 3.0294a.0777.0777 0 00.0842-.0276c.4616-.6304.8731-1.2952 1.226-1.9942a.076.076 0 00-.0416-.1057c-.6528-.2476-1.2743-.5495-1.8722-.8923a.077.077 0 01-.0076-.1277c.1258-.0943.2517-.1923.3718-.2914a.0743.0743 0 01.0776-.0105c3.9278 1.7933 8.18 1.7933 12.0614 0a.0739.0739 0 01.0785.0095c.1202.099.246.1981.3728.2924a.077.077 0 01-.0066.1276 12.2986 12.2986 0 01-1.873.8914.0766.0766 0 00-.0407.1067c.3604.698.7719 1.3628 1.225 1.9932a.076.076 0 00.0842.0286c1.961-.6067 3.9495-1.5219 6.0023-3.0294a.077.077 0 00.0313-.0552c.5004-5.177-.8382-9.6739-3.5485-13.6604a.061.061 0 00-.0312-.0286zM8.02 15.3312c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.157-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419-.0190 1.3332-.9555 2.4189-2.1569 2.4189zm7.9748 0c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.157-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419-.0190 1.3332-.9460 2.4189-2.1569 2.4189Z" />
              </svg>
            </a>
          </div>
        </div>
      </div>

      <style jsx>{`
        .footer {
          width: 100%;
          max-width: 100vw;
          background-color: #1a1c22;
          border-top: 1px solid #34373e;
          padding: 16px 32px;
          position: fixed;
          bottom: 0;
          left: 0;
          right: 0;
          z-index: 100;
          transition:
            width 0.3s ease,
            left 0.3s ease;
          box-sizing: border-box;
        }

        .footer.sidebar-visible {
          width: calc(100% - 350px);
          left: 350px;
        }

        @media (max-width: 1440px) {
          .footer.sidebar-visible {
            width: calc(100% - 300px);
            left: 300px;
          }
        }

        @media (max-width: 1250px) {
          .footer,
          .footer.sidebar-visible {
            width: 100%;
            max-width: 100vw;
            left: 0;
            right: 0;
            position: fixed;
            bottom: 69px;
            padding: 10px 24px;
            margin: 0;
            box-sizing: border-box;
          }
        }

        @media (max-width: 900px) {
          .footer,
          .footer.sidebar-visible {
            width: 100%;
            max-width: 100vw;
            left: 0;
            right: 0;
            position: fixed;
            bottom: 69px;
            padding: 10px 24px;
            margin: 0;
            box-sizing: border-box;
          }

          .footer-content {
            flex-direction: column;
            gap: 10px;
            text-align: center;
          }

          .footer-left {
            order: 2;
          }

          .footer-right {
            order: 1;
            flex-direction: column;
            gap: 10px;
          }
        }

        .footer-content {
          max-width: 1200px;
          width: 100%;
          margin: 0 auto;
          display: flex;
          justify-content: space-between;
          align-items: center;
          box-sizing: border-box;
        }

        .footer-left {
          display: flex;
          align-items: center;
        }

        .copyright {
          color: #6b7280;
          font-size: 13px;
          font-weight: 400;
        }

        .footer-right {
          display: flex;
          align-items: center;
          gap: 16px;
        }

        .footer-links {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .footer-link {
          color: #6b7280 !important;
          font-size: 13px;
          font-weight: 400;
          text-decoration: none;
          transition: color 0.2s ease;
        }

        .footer-link:hover {
          color: #ffffff;
        }

        .footer-separator {
          color: #6b7280;
          font-size: 13px;
          margin: 0 4px;
        }

        .social-icons {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .social-icon {
          color: #6b7280;
          transition: color 0.2s ease;
          display: flex;
          align-items: center;
          justify-content: center;
          width: 16px;
          height: 16px;
        }

        .social-icon:hover {
          color: #ffffff;
        }

        @media (max-width: 768px) {
          .footer.hide-on-mobile {
            display: none;
          }

          .footer,
          .footer.sidebar-visible {
            width: 100%;
            max-width: 100vw;
            left: 0;
            right: 0;
            position: fixed;
            bottom: 69px;
            padding: 6px 16px;
            margin: 0;
            box-sizing: border-box;
            z-index: -1;
            pointer-events: none;
          }

          .footer-content {
            flex-direction: column;
            gap: 6px;
            text-align: center;
            width: 100%;
            max-width: 100%;
            box-sizing: border-box;
            margin: 0;
            padding: 0;
          }

          .footer-left {
            order: 2;
            width: 100%;
            padding-bottom: 0;
          }

          .footer-right {
            order: 1;
            width: 100%;
            flex-direction: column;
            gap: 6px;
          }

          .footer-links {
            flex-wrap: wrap;
            justify-content: center;
            gap: 2px 4px;
            width: 100%;
          }

          .footer-link {
            font-size: 12px;
          }

          .footer-separator {
            font-size: 12px;
          }

          .social-icons {
            justify-content: center;
            gap: 10px;
          }

          .social-icon {
            width: 14px;
            height: 14px;
          }

          .social-icon svg {
            width: 14px;
            height: 14px;
          }

          .copyright {
            font-size: 10px;
            line-height: 1.3;
            max-width: 100%;
            word-wrap: break-word;
          }
        }

        @media (max-width: 1000px) {
          .footer {
            margin-bottom: 0;
          }
        }

        @media (max-width: 480px) {
          .footer,
          .footer.sidebar-visible {
            width: 100%;
            max-width: 100vw;
            left: 0;
            right: 0;
            position: fixed;
            bottom: 69px;
            padding: 10px 24px;
            margin: 0;
            box-sizing: border-box;
          }

          .footer-links {
            gap: 4px 6px;
            max-width: 100%;
          }

          .footer-link,
          .footer-separator {
            font-size: 13px;
          }

          .copyright {
            font-size: 10px;
          }
        }
      `}</style>
    </footer>
  );
}

export default Footer;
