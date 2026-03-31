import {
  Routes,
  Route,
  useSearchParams,
  useLocation,
  useNavigate,
} from '@solidjs/router';
import {
  createEffect,
  createSignal,
  ErrorBoundary,
  lazy,
  Suspense,
} from 'solid-js';
import { useUser } from './contexts/usercontextprovider';
import Sidebar from './components/SideBar/sidebar';
import { authedAPI, closeDropdowns, createNotification } from './util/api';
import Navbar from './components/NavBar/navbar';
import { Toaster } from 'solid-toast';
import Loader from './components/Loader/loader';
import LoadingScreen from './components/Loader/loadingscreen';
import { Redirect } from './util/redirect';
import { useWebsocket } from './contexts/socketprovider';
import { ADMIN_ROLES, STAFF_ROLES } from './resources/users';
import AffiliateCode from './components/AffiliateCode/affiliatecode';
import UserModal from './components/UserPopup/userpopup';
import Footer from './components/Footer/footer';
import RulesModal from './components/SideBar/rules';
import ItemModal from './components/Coinflips/itemmodal';
import Maintenance from './pages/maintenance';
import PickGameModal from './components/PickGameModal/PickGameModal';

const Admin = lazy(() => import('./pages/admin'));
const AdminDashboard = lazy(() => import('./components/Admin/dashboard'));
const AdminUsers = lazy(() => import('./components/Admin/users'));
const AdminFilter = lazy(() => import('./components/Admin/filter'));
const AdminCashier = lazy(() => import('./components/Admin/cashier'));
const AdminStatsbook = lazy(() => import('./components/Admin/statsbook'));
const AdminSettings = lazy(() => import('./components/Admin/settings'));
const AdminDepositBots = lazy(() => import('./components/Admin/depositbots'));
const AdminWithdrawalBots = lazy(
  () => import('./components/Admin/withdrawalbots')
);
const AdminDepositManagement = lazy(
  () => import('./components/Admin/depositmanagement')
);
const AdminAuthorizedUsers = lazy(
  () => import('./components/Admin/authorizedusers')
);
const AdminHolderBots = lazy(() => import('./components/Admin/holderbots'));
const AdminWithdrawals = lazy(() => import('./components/Admin/withdrawals'));
const AdminInventoryAudit = lazy(
  () => import('./components/Admin/inventoryaudit')
);
const AnnouncementBanner = lazy(
  () => import('./components/AnnouncementBanner/announcement')
);

const TOS = lazy(() => import('./components/Documentation/tos'));
const FAQ = lazy(() => import('./components/Documentation/faq'));
const Privacy = lazy(() => import('./components/Documentation/privacy'));
const Provably = lazy(() => import('./components/Documentation/provably'));
const RefundPolicy = lazy(() => import('./components/Documentation/refund'));
const AMLPolicy = lazy(() => import('./components/Documentation/aml'));
const KYCPolicy = lazy(() => import('./components/Documentation/kyc'));

const SignIn = lazy(() => import('./components/Signin/signin'));

const Profile = lazy(() => import('./pages/profile'));
const Transactions = lazy(() => import('./components/Profile/transactions'));
const History = lazy(() => import('./components/Profile/history'));
const Settings = lazy(() => import('./components/Profile/settings'));
const Marketplace = lazy(() => import('./pages/marketplace'));

const Leaderboard = lazy(() => import('./pages/leaderboard'));
/* const Affiliates = lazy(() => import('./pages/affiliates')); */

/* const Trades = lazy(() => import('./pages/trades')); */

const Coinflips = lazy(() => import('./pages/coinflips'));

const Jackpot = lazy(() => import('./pages/jackpot'));
const Races = lazy(() => import('./pages/races'));
const AdminRaceManager = lazy(() => import('./components/Admin/racemanager'));

function App() {
  let pageContent;

  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [user, { hasFetched, setBalance, setGems, setXP, getUser }] = useUser();
  const [ws] = useWebsocket();
  const [chat, setChat] = createSignal(false);
  const [sidebarVisible, setSidebarVisible] = createSignal(true);
  const [isAuthenticated, setIsAuthenticated] = createSignal(
    sessionStorage.getItem('adminAuthenticated') === 'true'
  );
  const [announcementEnabled, setAnnouncementEnabled] = createSignal(0);
  const [announcement, setAnnouncement] = createSignal([]);
  const [showGamePicker, setShowGamePicker] = createSignal(false);
  const [maintenance, setMaintenance] = createSignal(
    localStorage.getItem('maintenanceMode') === 'true'
  );

  // Show game picker when backend confirmed it's the user's first-ever login
  // (also handles page-refresh edge case where pendingGamePick survived)
  createEffect(() => {
    if (user() && localStorage.getItem('pendingGamePick') === 'true') {
      setShowGamePicker(true);
    }
  });

  // Ensure page starts at top on mount/refresh
  createEffect(() => {
    window.scrollTo(0, 0);
    if (pageContent) {
      pageContent.scrollTo(0, 0);
    }
  });

  createEffect(() => {
    if (location.pathname && pageContent) {
      pageContent.scrollTo({ top: 0 });
    }
  });

  createEffect(() => {
    if (ws() && ws().connected) {
      ws().on('balance', (type, amount, delay) => {
        if (type === 'set') {
          setTimeout(() => setBalance(amount), +delay || 0);
        }

        if (type === 'add') {
          setTimeout(() => setBalance(user()?.balance + amount), +delay || 0);
        }

        if (type === 'remove') {
          setTimeout(() => setBalance(user()?.balance - amount), +delay || 0);
        }
      });

      ws().on('gems', (type, amount, delay) => {
        if (type === 'set') {
          setTimeout(() => setGems(amount), +delay || 0);
        }

        if (type === 'add') {
          setTimeout(
            () => setGems((user()?.sd_gems || 0) + amount),
            +delay || 0
          );
        }

        if (type === 'remove') {
          setTimeout(() => setGems(user()?.sd_gems - amount), +delay || 0);
        }
      });

      ws().on('xp', (xp) => {
        setXP(xp);
      });

      ws().on('announcement:set', (annc) => {
        const anncSetting = localStorage.getItem('announcement');

        const isAnnouncementEnabled =
          anncSetting === 'true' || anncSetting === null;

        if (isAnnouncementEnabled) {
          setAnnouncementEnabled(annc.enabled);
          setAnnouncement(annc);
        } else {
          setAnnouncementEnabled(false);
        }
      });

      ws().on('announcement:update', (annc) => {
        localStorage.setItem('announcement', 'true');
        setAnnouncementEnabled(annc.enabled);
        setAnnouncement(annc);
      });

      ws().on('coinflip:winnings', (userId, winnings, delay) => {
        if (user()?.id === userId) {
          setTimeout(() => setBalance(user()?.balance + winnings), +delay);
        }
      });

      ws().on('coinflip:own:started', (flip) => {
        if (!user()) return;
        let isCreator = flip[flip.ownerSide]?.id === user()?.id;
        let creatorWon = flip.winnerSide === flip.ownerSide;

        if ((isCreator && !creatorWon) || (!isCreator && creatorWon)) return;
      });
    }
  });

  createEffect(async () => {
    try {
      if (!hasFetched()) return;

      if (!user() && searchParams.a) {
        setSearchParams({ a: null, modal: 'login' });
        localStorage.setItem('aff', searchParams.a);
        return;
      }

      if (user() && searchParams.a) {
        const code = searchParams.a;
        setSearchParams({ a: null });

        let res = await authedAPI(
          '/user/affiliate',
          'POST',
          JSON.stringify({
            code,
          }),
          true
        );

        if (res.success) {
          createNotification(
            'success',
            `Successfully redeemed affiliate code ${code}.`
          );
        }
      }
    } catch (e) {
      console.error(e);
      setSearchParams({ a: null });
    }
  });

  const ADMIN_PASSWORD = import.meta.env.VITE_ADMIN_PASSWORD;

  const handleAccessAdmin = () => {
    const enteredPassword = window.prompt('Enter Admin Password:');
    if (enteredPassword === ADMIN_PASSWORD) {
      setIsAuthenticated(true);
      sessionStorage.setItem('adminAuthenticated', 'true');
      navigate('/admin');
    } else {
      alert('Incorrect password');
    }
  };

  createEffect(() => {
    if (location.pathname.startsWith('/admin') && !isAuthenticated()) {
      handleAccessAdmin();
    }
  });

  createEffect(() => {
    if (ws()) {
      ws().on('maintenance:set', (data) => {
        const isMaintenanceMode = !!data.maintenanceMode;
        setMaintenance(isMaintenanceMode);
        localStorage.setItem('maintenanceMode', isMaintenanceMode.toString());
      });
    }
  });

  return (
    <>
      {maintenance() && !(user() && STAFF_ROLES.includes(user().role)) ? (
        <Maintenance />
      ) : !hasFetched() ? (
        <LoadingScreen />
      ) : (
        <>
          <Toaster
            position="top-center"
            toastOptions={{
              style: {
                background: '#191c25',
                color: '#ffffff',
                border: '1px solid #34373e',
                'border-radius': '8px',
                padding: '16px',
                'font-family': '"Montserrat", sans-serif',
                'font-size': '14px',
                'font-weight': '500',
                'box-shadow': '0 4px 12px rgba(0, 0, 0, 0.3)',
              },
              success: {
                duration: 4000,
                style: {
                  background: '#191c25',
                  color: '#ffffff',
                  border: '1px solid #22c55e',
                  'border-left': '4px solid #22c55e',
                },
                iconTheme: {
                  primary: '#22c55e',
                  secondary: '#191c25',
                },
              },
              error: {
                duration: 4000,
                style: {
                  background: '#191c25',
                  color: '#ffffff',
                  border: '1px solid var(--primary-color)',
                  'border-left': '4px solid var(--primary-color)',
                },
                icon: '⚠️',
                iconTheme: {
                  primary: 'var(--primary-color)',
                  secondary: '#191c25',
                },
              },
            }}
          />

          {showGamePicker() && (
            <PickGameModal onClose={() => setShowGamePicker(false)} />
          )}

          {searchParams.modal === 'login' && !user() && (
            <SignIn ws={ws} onFirstLogin={() => setShowGamePicker(true)} />
          )}

          {searchParams.modal === 'affiliatecode' && user() && (
            <AffiliateCode ws={ws} />
          )}

          {searchParams?.modal === 'rules' && <RulesModal />}

          {searchParams?.user && <UserModal user={user()} />}

          {searchParams?.itemModal && <ItemModal />}

          <ErrorBoundary
            fallback={(err) => {
              console.log(err.message);
              if (err.message.includes('dynamically imported module')) {
                return window.location.reload();
              }

              return (
                <>
                  <p className="error">{err.toString()}</p>
                </>
              );
            }}
          >
            <div class="app" onClick={() => closeDropdowns()}>
              <Sidebar
                chat={chat()}
                setChat={setChat}
                onChatVisibilityChange={setSidebarVisible}
              />
              <div
                class="center"
                classList={{ 'sidebar-collapsed': !sidebarVisible() }}
                ref={pageContent}
              >
                <Navbar
                  user={user()}
                  chat={chat}
                  setChat={setChat}
                  sidebarVisible={sidebarVisible()}
                />
                {(announcementEnabled() === true ||
                  announcementEnabled() === 1) && (
                  <AnnouncementBanner
                    enabled={announcementEnabled()}
                    announcement={announcement()}
                  />
                )}
                <div class="content">
                  <Routes>
                    <Route
                      path="/"
                      element={
                        <Suspense fallback={<Loader />}>
                          <Coinflips user={user()} />
                        </Suspense>
                      }
                    />
                    <Route
                      path="/coinflip"
                      element={
                        <Suspense fallback={<Loader />}>
                          <Coinflips />
                        </Suspense>
                      }
                    />

                    <Route
                      path="/jackpot"
                      element={
                        <Suspense fallback={<Loader />}>
                          <Jackpot />
                        </Suspense>
                      }
                    />

                    <Route
                      path="/races"
                      element={
                        <Suspense fallback={<Loader />}>
                          <Races />
                        </Suspense>
                      }
                    />

                    <Route
                      path="/leaderboard"
                      element={
                        <Suspense fallback={<Loader />}>
                          <Leaderboard />
                        </Suspense>
                      }
                    />

                    <Route
                      path="/tos"
                      element={
                        <Suspense fallback={<Loader />}>
                          <TOS />
                        </Suspense>
                      }
                    />
                    <Route
                      path="/faq"
                      element={
                        <Suspense fallback={<Loader />}>
                          <FAQ />
                        </Suspense>
                      }
                    />
                    <Route
                      path="/privacy"
                      element={
                        <Suspense fallback={<Loader />}>
                          <Privacy />
                        </Suspense>
                      }
                    />
                    <Route
                      path="/fairness"
                      element={
                        <Suspense fallback={<Loader />}>
                          <Provably />
                        </Suspense>
                      }
                    />
                    <Route
                      path="/refund"
                      element={
                        <Suspense fallback={<Loader />}>
                          <RefundPolicy />
                        </Suspense>
                      }
                    />
                    <Route
                      path="/aml"
                      element={
                        <Suspense fallback={<Loader />}>
                          <AMLPolicy />
                        </Suspense>
                      }
                    />
                    <Route
                      path="/kyc"
                      element={
                        <Suspense fallback={<Loader />}>
                          <KYCPolicy />
                        </Suspense>
                      }
                    />

                    <Route
                      path="/marketplace"
                      element={
                        <Suspense fallback={<Loader />}>
                          <Marketplace />
                        </Suspense>
                      }
                    />

                    {/* <Route
                      path="/trades"
                      element={
                        <Suspense fallback={<Loader />}>
                          <Trades />
                        </Suspense>
                      }
                    /> */}

                    {user() && (
                      <>
                        {/* <Route
                          path="/affiliates"
                          element={
                            <Suspense fallback={<Loader />}>
                              <Affiliates user={user()} />
                            </Suspense>
                          }
                        /> */}

                        <Route
                          path="/profile"
                          element={
                            <Suspense fallback={<Loader />}>
                              <Profile />
                            </Suspense>
                          }
                        >
                          <Route
                            path="/transactions"
                            element={<Transactions />}
                          />
                          <Route path="/history" element={<History />} />
                          <Route path="/settings" element={<Settings />} />
                        </Route>
                      </>
                    )}

                    {user() && ADMIN_ROLES.includes(user().role) && (
                      <>
                        <Route
                          path="/admin"
                          element={
                            <>
                              {isAuthenticated() ? (
                                <Suspense fallback={<Loader />}>
                                  <Admin />
                                </Suspense>
                              ) : (
                                handleAccessAdmin()
                              )}
                            </>
                          }
                        >
                          <Route
                            path="/"
                            element={
                              <Suspense fallback={<Loader />}>
                                <AdminDashboard />
                              </Suspense>
                            }
                          />

                          <Route
                            path="/users"
                            element={
                              <Suspense fallback={<Loader />}>
                                <AdminUsers />
                              </Suspense>
                            }
                          />

                          <Route
                            path="/filter"
                            element={
                              <Suspense fallback={<Loader />}>
                                <AdminFilter />
                              </Suspense>
                            }
                          />

                          <Route
                            path="/cashier"
                            element={
                              <Suspense fallback={<Loader />}>
                                <AdminCashier />
                              </Suspense>
                            }
                          />

                          <Route
                            path="/statsbook"
                            element={
                              <Suspense fallback={<Loader />}>
                                <AdminStatsbook />
                              </Suspense>
                            }
                          />

                          <Route
                            path="/settings"
                            element={
                              <Suspense fallback={<Loader />}>
                                <AdminSettings />
                              </Suspense>
                            }
                          />

                          <Route
                            path="/deposit-bots"
                            element={
                              <Suspense fallback={<Loader />}>
                                <AdminDepositBots />
                              </Suspense>
                            }
                          />

                          <Route
                            path="/withdrawal-bots"
                            element={
                              <Suspense fallback={<Loader />}>
                                <AdminWithdrawalBots />
                              </Suspense>
                            }
                          />

                          <Route
                            path="/deposit-management"
                            element={
                              <Suspense fallback={<Loader />}>
                                <AdminDepositManagement />
                              </Suspense>
                            }
                          />

                          <Route
                            path="/authorized-users"
                            element={
                              <Suspense fallback={<Loader />}>
                                <AdminAuthorizedUsers />
                              </Suspense>
                            }
                          />

                          <Route
                            path="/holder-bots"
                            element={
                              <Suspense fallback={<Loader />}>
                                <AdminHolderBots />
                              </Suspense>
                            }
                          />

                          <Route
                            path="/withdrawals"
                            element={
                              <Suspense fallback={<Loader />}>
                                <AdminWithdrawals />
                              </Suspense>
                            }
                          />

                          <Route
                            path="/inventory-audit"
                            element={
                              <Suspense fallback={<Loader />}>
                                <AdminInventoryAudit />
                              </Suspense>
                            }
                          />

                          <Route
                            path="/race-manager"
                            element={
                              <Suspense fallback={<Loader />}>
                                <AdminRaceManager />
                              </Suspense>
                            }
                          />
                        </Route>
                      </>
                    )}

                    {hasFetched() && <Route path="*" element={<Redirect />} />}
                  </Routes>
                  <div class="background" id="siteBackground" />
                </div>
                {!location.pathname.startsWith('/admin') && (
                  <Footer
                    sidebarVisible={sidebarVisible()}
                    hideOnMobile={location.pathname === '/trades'}
                  />
                )}
              </div>
            </div>
          </ErrorBoundary>
        </>
      )}

      <style jsx>{`
        .app {
          width: 100vw;
          height: 100vh;
          display: flex;
          position: relative;
          overflow: hidden;
          overscroll-behavior: none;
        }

        .center {
          height: 100vh;
          width: calc(100% - 350px);
          position: relative;
          overflow-y: auto;
          overflow-x: hidden;
          overscroll-behavior: contain;
          -webkit-overflow-scrolling: touch;
          display: flex;
          flex-direction: column;
          transition: width 0.3s ease, margin-left 0.3s ease;
          background: #15161b;
        }

        .center.sidebar-collapsed {
          width: 100%;
          margin-left: -350px;
        }

        @media (max-width: 1440px) {
          .center {
            width: calc(100% - 300px);
          }

          .center.sidebar-collapsed {
            width: 100%;
            margin-left: -300px;
          }
        }

        @media (max-width: 1250px) {
          .center {
            width: 100%;
            margin-left: 0;
            height: auto;
            min-height: 100vh;
            overflow-y: visible;
          }

          .center.sidebar-collapsed {
            width: 100%;
            margin-left: 0;
          }
        }

        .center::-webkit-scrollbar {
          display: none;
        }

        @media (max-width: 1250px) {
          .center::-webkit-scrollbar {
            display: block;
          }
        }

        .content {
          width: 100%;
          max-width: 100%;
          flex: 1;
          position: relative;
          padding: 0 25px;
          scrollbar-color: transparent transparent;
          background: #15161b;
          display: flex;
          flex-direction: column;
        }

        .content::-webkit-scrollbar {
          display: none; 
        }

}
.background {
  position: fixed;
  top: 0; 
  left: 0;
  width: 100vw;
  height: 100vh;

  background-image: url("/assets/background.png");
  background-repeat: no-repeat;
  background-position: center;
  background-size: cover;
  opacity: 0.09;
  z-index: 0;

  /* Fade the entire top part */
  -webkit-mask-image: linear-gradient(to bottom, rgba(0,0,0,0) 0%, rgba(0,0,0,1) 40%);
  -webkit-mask-repeat: no-repeat;
  -webkit-mask-size: 100% 100%;
  -webkit-mask-position: top;

  mask-image: linear-gradient(to bottom, rgba(0,0,0,0) 0%, rgba(0,0,0,1) 40%);
  mask-repeat: no-repeat;
  mask-size: 100% 100%;
  mask-position: top;

  transform: rotate(15deg);
  transform-origin: center;

  z-index: -1;
  pointer-events: none;
 }


        .app::-webkit-scrollbar {
          display: none;
        }

        @media only screen and (max-width: 1250px) {
          .center {
            overscroll-behavior: none;
            -webkit-overflow-scrolling: touch;
          }
          
          .content {
            padding-bottom: 70px;
          }
        }
      `}</style>
    </>
  );
}

export default App;
