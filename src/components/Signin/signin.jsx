import { createSignal, onCleanup } from 'solid-js';
import { A, useSearchParams } from '@solidjs/router';
import {
  api,
  authedAPI,
  createNotification,
  fetchUser,
  getJWT,
} from '../../util/api';
import { useUser } from '../../contexts/usercontextprovider';
import Toggle from '../Toggle/toggle';
import Captcha from '../Captcha/captcha';

function SignIn(props) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [agree, setAgree] = createSignal(false);
  const [mode, setMode] = createSignal(1);
  const [user, { mutateUser }] = useUser();
  const [username, setUsername] = createSignal('');
  const [generatedCode, setGeneratedCode] = createSignal(null);
  const [codeToken, setCodeToken] = createSignal(null);
  const [isLoggingIn, setIsLoggingIn] = createSignal(false);
  const [token, setToken] = createSignal(null);
  const [showCaptcha, setShowCaptcha] = createSignal(false);
  const [userInfo, setUserInfo] = createSignal(null);
  const [showConfirmation, setShowConfirmation] = createSignal(false);

  async function handleLoginData(data, stayOpenOnFail) {
    if (!data || data.error) {
      createNotification('error', 'Login failed. Please try again.');
      setIsLoggingIn(false);
      return;
    }

    if (data.token) {
      const d = new Date(Date.now() + data.expiresIn * 1000);
      document.cookie = `jwt=${data.token}; path=/; expires=${d.toUTCString()};`;

      if (props?.ws() && props?.ws()?.connected) {
        props?.ws().emit('auth', getJWT());
      }

      let user = await fetchUser();
      mutateUser(user);

      // Flag for first-time users — backend confirms this
      if (data.firstLogin) {
        localStorage.setItem('pendingGamePick', 'true');
        props.onFirstLogin?.();
      }

      // AFFILIATES
      let code = localStorage.getItem('aff');
      if (code) {
        let res = await authedAPI(
          '/user/affiliate',
          'POST',
          JSON.stringify({
            code: code,
          }),
          true
        );

        if (res.success) {
          createNotification(
            'success',
            `Successfully redeemed affiliate code ${code}.`
          );
        }
        localStorage.removeItem('aff');
      }

      close(false);
    }

    return true;
  }

  async function generateCode() {
    try {
      if (username()) {
        // First, check if the user exists and get their info
        const response = await api(
          '/auth/login/checkuser',
          'POST',
          JSON.stringify({
            username: username(),
          }),
          false
        );

        if (response.error) {
          if (response.error === 'USER_NOT_FOUND') {
            createNotification(
              'error',
              response.message ||
                'Roblox user not found. Please check the username.'
            );
          } else {
            createNotification(
              'error',
              response.message || 'An error occurred. Please try again.'
            );
          }
          setIsLoggingIn(false);
          return;
        }

        // Store user info and show confirmation
        setUserInfo({
          username: response.username,
          displayName: response.displayName,
          avatar: response.avatar,
          userId: response.userId,
        });
        setShowConfirmation(true);
        setIsLoggingIn(false);
      } else {
        createNotification('error', `Please enter a valid username!`);
      }
    } catch (error) {
      console.error('Error checking user:', error);
      createNotification('error', 'An error occurred. Please try again.');
      setIsLoggingIn(false);
    }
  }

  async function confirmAccount() {
    setShowConfirmation(false);
    setIsLoggingIn(true);

    try {
      // Now generate the code after confirmation
      const response = await api(
        '/auth/login/generate',
        'POST',
        JSON.stringify({
          userId: userInfo().userId,
        }),
        false
      );

      if (response.error) {
        createNotification(
          'error',
          response.message || 'An error occurred. Please try again.'
        );
        setIsLoggingIn(false);
        return;
      }

      setGeneratedCode(response.code);
      setCodeToken(response.token);
      setIsLoggingIn(false);
    } catch (error) {
      console.error('Error generating code:', error);
      createNotification('error', 'An error occurred. Please try again.');
      setIsLoggingIn(false);
    }
  }

  async function verifyCode() {
    try {
      const verificationResult = await api(
        '/auth/login/verify',
        'POST',
        JSON.stringify({
          username: username(),
          code: generatedCode(),
          token: codeToken(),
        }),
        true
      );

      if (verificationResult.success) {
        handleLoginData(verificationResult);
        createNotification('success', `Successfully logged in!`);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoggingIn(false);
    }
  }

  function copyCodeToClipboard() {
    if (generatedCode()) {
      navigator.clipboard.writeText(generatedCode());
      createNotification('success', `Code copied to clipboard!`);
    }
  }

  function cancelLogin() {
    setShowConfirmation(false);
    setGeneratedCode(null);
    setCodeToken(null);
    setUserInfo(null);
    setIsLoggingIn(false);
  }

  function close() {
    setSearchParams({ modal: null });
  }

  return (
    <>
      <Captcha active={showCaptcha()} close={() => setShowCaptcha(false)} />

      <div class="modal" onClick={() => close()}>
        <div class="modal-box" onClick={(e) => e.stopPropagation()}>
          <div class="modal-header">
            <h3 class="modal-title">Sign In</h3>
            <button class="close-button" onClick={() => close()}>
              ×
            </button>
          </div>
          <div class="modal-body">
            {showConfirmation() ? (
              <>
                <p class="description">Is this your account?</p>
                <div class="account-confirmation">
                  <img
                    src={userInfo()?.avatar}
                    alt="Avatar"
                    class="user-avatar"
                    width="100"
                    height="100"
                    loading="eager"
                    fetchpriority="high"
                    decoding="async"
                  />
                  <div class="user-details">
                    <p class="user-username">{userInfo()?.username}</p>
                    <p class="user-displayname">(@{userInfo()?.displayName})</p>
                  </div>
                </div>
                <div class="confirmation-buttons">
                  <button class="button-green" onClick={confirmAccount}>
                    Yes
                  </button>
                  <button class="button-red" onClick={cancelLogin}>
                    No
                  </button>
                </div>
              </>
            ) : generatedCode() ? (
              <>
                <p class="description">
                  Your verification code is ready. Click to copy:
                </p>
                <div class="code-display" onClick={copyCodeToClipboard}>
                  <code class="verification-code">{generatedCode()}</code>
                  <span class="copy-hint">Click to copy</span>
                </div>
                <button
                  class="button-green standalone"
                  onClick={() => verifyCode()}
                >
                  Complete Login
                </button>
                <p class="footer-text">
                  Paste this code in your Roblox profile description, then click
                  "Complete Login".
                </p>
              </>
            ) : (
              <>
                <p class="description">
                  Enter your Roblox username to get started
                </p>
                <input
                  type="text"
                  placeholder="Enter your Roblox username..."
                  class="username-input"
                  value={username()}
                  onInput={(e) => setUsername(e.target.value)}
                />
                <div class="tos-container">
                  <Toggle active={agree()} toggle={() => setAgree(!agree())} />
                  <p class="tos-text">
                    I agree to the{' '}
                    <A href="/tos" class="tos-link">
                      Terms of Service
                    </A>
                  </p>
                </div>
                <button
                  class="button-green"
                  onClick={async () => {
                    if (!agree()) {
                      return createNotification(
                        'error',
                        'Please accept the Terms of Service!'
                      );
                    }
                    if (isLoggingIn()) return;

                    setIsLoggingIn(true);

                    try {
                      await generateCode();
                    } catch (error) {
                      createNotification(
                        'error',
                        'Failed to generate code. Please try again.'
                      );
                    }
                  }}
                >
                  {isLoggingIn() ? 'Generating...' : 'Continue'}
                </button>
                <p class="footer-text">
                  By using RBXFlame you confirm that you are at least 18 years
                  of age.
                </p>
              </>
            )}
          </div>
        </div>

        <style jsx>{`
          .modal {
            position: fixed;
            top: 0;
            left: 0;
            width: 100vw;
            height: 100vh;
            background: rgba(0, 0, 0, 0.4);
            backdrop-filter: blur(4px);
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 1000;
            padding: 20px;
          }

          .modal-box {
            background: #191c25;
            border: 1px solid #34373e;
            border-radius: 8px;
            width: 100%;
            max-width: 480px;
            animation: bounceIn 0.3s ease-out;
            box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
          }

          @keyframes bounceIn {
            0% {
              transform: scale(0.5);
              opacity: 0;
            }
            50% {
              transform: scale(1.02);
            }
            70% {
              transform: scale(0.98);
            }
            100% {
              transform: scale(1);
              opacity: 1;
            }
          }

          .modal-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 24px 24px 20px;
            border-bottom: 1px solid #34373e;
          }

          .modal-title {
            font-size: 20px;
            font-weight: 700;
            color: #fff;
            margin: 0;
          }

          .close-button {
            background: transparent;
            border: none;
            color: #b8bcc8;
            font-size: 24px;
            cursor: pointer;
            padding: 0;
            width: 32px;
            height: 32px;
            display: flex;
            align-items: center;
            justify-content: center;
            border-radius: 4px;
            transition: all 0.2s;
          }

          .close-button:hover {
            background: #22252d;
            color: #fff;
          }

          .modal-body {
            padding: 24px;
            display: flex;
            flex-direction: column;
            gap: 16px;
          }

          .description {
            color: #b8bcc8;
            font-size: 14px;
            line-height: 1.6;
            margin: 0 0 8px 0;
            text-align: center;
          }

          .username-input {
            width: 100%;
            padding: 12px 16px;
            background: #22252d;
            border: 1px solid #34373e;
            border-radius: 6px;
            color: #fff;
            font-size: 14px;
            outline: none;
            transition: all 0.2s;
          }

          .username-input:focus {
            background: #272a33;
          }

          .username-input::placeholder {
            color: #6b7280;
          }

          .code-display {
            background: #0f1116;
            border: 1px solid #34373e;
            border-radius: 6px;
            padding: 20px;
            text-align: center;
            cursor: pointer;
            transition: all 0.2s;
            position: relative;
          }

          .code-display:hover {
            background: #13151c;
          }

          .verification-code {
            font-size: 16px;
            font-weight: 600;
            color: #ffffff;
            letter-spacing: 2px;
            display: block;
            margin-bottom: 10px;
          }

          .copy-hint {
            font-size: 12px;
            color: #6b7280;
          }

          .tos-container {
            display: flex;
            align-items: center;
            gap: 12px;
            padding: 12px 0;
          }

          .tos-text {
            color: #b8bcc8;
            font-size: 13px;
            margin: 0;
            line-height: 1.5;
          }

          .tos-link {
            color: #22c55e;
            text-decoration: none;
            transition: color 0.2s;
          }

          .tos-link:hover {
            color: #16a34a;
            text-decoration: underline;
          }

          .button-green {
            width: 100%;
            padding: 12px 24px;
            background: #05b427;
            border: none;
            border-radius: 6px;
            color: #fff;
            font-size: 14px;
            font-weight: 600;
            cursor: pointer;
            transition: all 0.2s;
          }

          .button-green:hover {
            background: #05b427;
            transform: translateY(-1px);
          }

          .button-green:active {
            transform: translateY(0);
          }

          .button-green:disabled {
            opacity: 0.5;
            cursor: not-allowed;
          }

          .button-green.standalone {
            margin-top: 8px;
          }

          .footer-text {
            color: #6b7280;
            font-size: 12px;
            text-align: center;
            margin: 12px 0 0 0;
            line-height: 1.5;
          }

          .account-confirmation {
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 16px;
            padding: 20px;
            background: #22252d;
            border-radius: 8px;
            border: 1px solid #34373e;
          }

          .user-avatar {
            width: 100px;
            height: 100px;
            border-radius: 50%;
            border: 3px solid #05b427;
            object-fit: cover;
          }

          .user-details {
            text-align: center;
          }

          .user-username {
            font-size: 18px;
            font-weight: 600;
            color: #fff;
            margin: 0 0 4px 0;
          }

          .user-displayname {
            font-size: 14px;
            color: #b8bcc8;
            margin: 0;
          }

          .confirmation-buttons {
            display: flex;
            gap: 12px;
            width: 100%;
            margin-top: 8px;
          }

          .confirmation-buttons button {
            flex: 1;
            margin-top: 0;
          }

          .button-red {
            width: 100%;
            padding: 12px 24px;
            background: #dc2626;
            border: none;
            border-radius: 6px;
            color: #fff;
            font-size: 14px;
            font-weight: 600;
            cursor: pointer;
            transition: all 0.2s;
          }

          .button-red:hover {
            background: #b91c1c;
            transform: translateY(-1px);
          }

          .button-red:active {
            transform: translateY(0);
          }

          @media (max-width: 640px) {
            .modal {
              padding: 12px;
            }

            .modal-box {
              max-width: 100%;
            }

            .modal-header {
              padding: 20px 16px 16px;
            }

            .modal-body {
              padding: 20px 16px;
            }

            .modal-title {
              font-size: 18px;
            }
          }

          .captcha-container {
            max-width: 450px;
            color: white;
            width: 100%;
            background: #2c2952;
            box-shadow: 0px 2px 5px rgba(0, 0, 0, 0.1);
            border-radius: 15px;
            display: flex;
            flex-direction: column;
            align-items: center;
            font-weight: 700;
            padding: 25px 0;
            gap: 25px;
            transition: max-height 0.3s;
            position: relative;
            overflow: hidden;
          }

          iframe {
            display: block;
            margin: unset;
            padding: unset;
            border: none;
          }
        `}</style>
      </div>
    </>
  );
}

export default SignIn;
