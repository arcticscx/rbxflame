import { createResource, createSignal, Show } from 'solid-js';
import { authedAPI, createNotification } from '../../util/api';
import Loader from '../Loader/loader';
import Switch from '../Toggle/switch';

function AdminSettings(props) {
  const [settings, { mutate: mutateSettings, refetch: refetchSettings }] =
    createResource(fetchSettings);
  const [announcement, setAnnouncement] = createSignal('');
  const [isAnnouncementEnabled, setAnnouncementEnabled] = createSignal(false);
  const [coinflipTax, setCoinflipTax] = createSignal({
    sab: 10,
    amp: 10,
    mm2: 10,
    tap: 10,
    sd: 10,
  });
  const [jackpotTax, setJackpotTax] = createSignal({
    sab: 10,
    amp: 10,
    mm2: 10,
    tap: 10,
    sd: 10,
  });
  const [marketplaceTax, setMarketplaceTax] = createSignal(10);
  const [taxReceiverId, setTaxReceiverId] = createSignal('');
  const [maintenanceMode, setMaintenanceMode] = createSignal(false);

  async function fetchSettings() {
    try {
      let settingsRes = await authedAPI(`/admin/features`, 'GET', null);
      if (settingsRes.error && settingsRes.error === '2FA_REQUIRED') {
        return mutateSettings({ mfa: true });
      }

      return mutateSettings(settingsRes);
    } catch (e) {
      console.log(e);
      return mutateSettings(null);
    }
  }

  async function changeProperty(id, value) {
    let newSettings = { ...settings() };
    newSettings[id] = value;
    mutateSettings(newSettings);

    let res = await authedAPI(
      `/admin/features/${id}`,
      'POST',
      JSON.stringify({
        enable: value,
      }),
      true
    );

    if (res.success) {
      return createNotification(
        'success',
        `Successfully changed ${id} to ${value}`
      );
    }

    newSettings = { ...settings() };
    newSettings[id] = !value;
    mutateSettings(newSettings);
  }

  async function updateAnnouncement() {
    const res = await authedAPI(
      `/admin/announcement/update`,
      'POST',
      JSON.stringify({
        message: announcement(),
        enabled: isAnnouncementEnabled(),
      }),
      true
    );

    if (res.success) {
      createNotification('success', `Announcement updated successfully`);
    } else {
      createNotification('error', `Failed to update announcement`);
    }
  }

  async function getAnnouncementEnabled() {
    const res = await authedAPI(`/admin/announcement`, 'GET', null, false);

    console.log(res);

    setAnnouncementEnabled(res.announcement.enabled);

    return true;
  }

  async function getTaxRates() {
    const res = await authedAPI(
      `/admin/settings/tax-rates`,
      'GET',
      null,
      false
    );

    if (res.success) {
      // Parse coinflip tax rates per game
      const cfTax = {
        sab: (res.coinflipTax?.sab || res.coinflipTax || 0.1) * 100,
        amp: (res.coinflipTax?.amp || res.coinflipTax || 0.1) * 100,
        mm2: (res.coinflipTax?.mm2 || res.coinflipTax || 0.1) * 100,
        tap: (res.coinflipTax?.tap || res.coinflipTax || 0.1) * 100,
        sd: (res.coinflipTax?.sd || res.coinflipTax || 0.1) * 100,
      };
      setCoinflipTax(cfTax);

      // Parse jackpot tax rates per game
      const jpTax = {
        sab: (res.jackpotTax?.sab || res.jackpotTax || 0.1) * 100,
        amp: (res.jackpotTax?.amp || res.jackpotTax || 0.1) * 100,
        mm2: (res.jackpotTax?.mm2 || res.jackpotTax || 0.1) * 100,
        tap: (res.jackpotTax?.tap || res.jackpotTax || 0.1) * 100,
        sd: (res.jackpotTax?.sd || res.jackpotTax || 0.1) * 100,
      };
      setJackpotTax(jpTax);

      setMarketplaceTax((res.marketplaceTax || 0) * 100);
      setTaxReceiverId(res.taxReceiverId || '0');
    }
  }

  async function updateTaxRate(taxType, game, value) {
    const res = await authedAPI(
      `/admin/settings/tax-rates`,
      'PUT',
      JSON.stringify({
        taxType,
        game,
        value: value / 100,
      }),
      true
    );

    if (res.success) {
      createNotification('success', `Tax rate updated successfully`);
    } else {
      createNotification('error', res.error || 'Failed to update tax rate');
    }
  }

  async function updateTaxReceiver() {
    const res = await authedAPI(
      `/admin/settings/tax-receiver`,
      'PUT',
      JSON.stringify({
        userId: taxReceiverId(),
      }),
      true
    );

    if (res.success) {
      createNotification('success', `Tax receiver updated successfully`);
    } else {
      createNotification('error', res.error || 'Failed to update tax receiver');
    }
  }

  async function getMaintenanceMode() {
    const res = await authedAPI(
      `/admin/settings/maintenance`,
      'GET',
      null,
      false
    );
    if (res.success) {
      setMaintenanceMode(res.maintenanceMode);
    }
  }

  async function updateMaintenanceMode(value) {
    const res = await authedAPI(
      `/admin/settings/maintenance`,
      'PUT',
      JSON.stringify({ value }),
      true
    );
    if (res.success) {
      setMaintenanceMode(value);
      createNotification('success', `Maintenance mode updated`);
    } else {
      createNotification(
        'error',
        res.error || 'Failed to update maintenance mode'
      );
    }
  }

  getAnnouncementEnabled();
  getTaxRates();
  getMaintenanceMode();

  return (
    <>
      <Show when={!settings.loading} fallback={<Loader />}>
        <div className="settings">
          <div class="section">
            <p class="title">GAMES</p>
            <div class="toggles">
              <div className="toggle">
                <p>COINFLIP</p>
                <Switch
                  ultradark={true}
                  active={settings()?.coinflip}
                  toggle={() => {
                    changeProperty('coinflip', !settings()?.coinflip);
                  }}
                />
              </div>

              <div className="toggle">
                <p>JACKPOT</p>
                <Switch
                  ultradark={true}
                  active={settings()?.jackpot}
                  toggle={() => {
                    changeProperty('jackpot', !settings()?.jackpot);
                  }}
                />
              </div>
            </div>
          </div>

          <div className="section">
            <p className="title">DEPOSITS</p>
            <div className="toggles">
              <div className="toggle">
                <p>CRYPTO</p>
                <Switch
                  ultradark={true}
                  active={settings()?.cryptoDeposits}
                  toggle={() => {
                    changeProperty(
                      'cryptoDeposits',
                      !settings()?.cryptoDeposits
                    );
                  }}
                />
              </div>

              <div className="toggle">
                <p>ITEMS</p>
                <Switch
                  ultradark={true}
                  active={settings()?.itemDeposits}
                  toggle={() => {
                    changeProperty('itemDeposits', !settings()?.itemDeposits);
                  }}
                />
              </div>

              <div className="toggle">
                <p>CARD</p>
                <Switch
                  ultradark={true}
                  active={settings()?.cardDeposits}
                  toggle={() => {
                    changeProperty('cardDeposits', !settings()?.cardDeposits);
                  }}
                />
              </div>
            </div>
          </div>

          <div className="section">
            <p className="title">WITHDRAWALS</p>
            <div className="toggles">
              <div className="toggle">
                <p>ITEMS</p>
                <Switch
                  ultradark={true}
                  active={settings()?.itemWithdrawals}
                  toggle={() => {
                    changeProperty(
                      'itemWithdrawals',
                      !settings()?.itemWithdrawals
                    );
                  }}
                />
              </div>

              <div className="toggle">
                <p>CRYPTO</p>
                <Switch
                  ultradark={true}
                  active={settings()?.cryptoWithdrawals}
                  toggle={() => {
                    changeProperty(
                      'cryptoWithdrawals',
                      !settings()?.cryptoWithdrawals
                    );
                  }}
                />
              </div>
            </div>
          </div>

          <div className="section">
            <p className="title">SITE</p>
            <div className="toggles">
              <div className="toggle">
                <p>CHAT</p>
                <Switch
                  ultradark={true}
                  active={settings()?.chat}
                  toggle={() => {
                    changeProperty('chat', !settings()?.chat);
                  }}
                />
              </div>

              <div className="toggle">
                <p>AFFILIATES</p>
                <Switch
                  ultradark={true}
                  active={settings()?.affiliates}
                  toggle={() => {
                    changeProperty('affiliates', !settings()?.affiliates);
                  }}
                />
              </div>

              <div className="toggle">
                <p>LEADERBOARD</p>
                <Switch
                  ultradark={true}
                  active={settings()?.leaderboard}
                  toggle={() => {
                    changeProperty('leaderboard', !settings()?.leaderboard);
                  }}
                />
              </div>

              <div className="toggle">
                <p>TIPS</p>
                <Switch
                  ultradark={true}
                  active={settings()?.tips}
                  toggle={() => {
                    changeProperty('tips', !settings()?.tips);
                  }}
                />
              </div>

              <div className="toggle">
                <p>GIVEAWAYS</p>
                <Switch
                  ultradark={true}
                  active={settings()?.giveaways}
                  toggle={() => {
                    changeProperty('giveaways', !settings()?.giveaways);
                  }}
                />
              </div>

              <div className="toggle">
                <p>MARKETPLACE</p>
                <Switch
                  ultradark={true}
                  active={settings()?.marketplace}
                  toggle={() => {
                    changeProperty('marketplace', !settings()?.marketplace);
                  }}
                />
              </div>

              <div className="toggle">
                <p>TRADING</p>
                <Switch
                  ultradark={true}
                  active={settings()?.trading}
                  toggle={() => {
                    changeProperty('trading', !settings()?.trading);
                  }}
                />
              </div>

              <div className="toggle">
                <p>MAINTENANCE</p>
                <Switch
                  ultradark={true}
                  active={maintenanceMode()}
                  toggle={() => updateMaintenanceMode(!maintenanceMode())}
                />
              </div>
            </div>
          </div>

          <div className="section">
            <p className="title">TAX RATES</p>

            <div className="tax-section">
              <div className="tax-category">
                <h3>COINFLIP TAX (PER SIDE)</h3>
                <div className="game-tax-row">
                  {['sab', 'amp', 'mm2', 'tap', 'sd'].map((game) => (
                    <div className="game-tax-item">
                      <p>{game.toUpperCase()}</p>
                      <div className="tax-controls">
                        <input
                          type="number"
                          min="0"
                          max="100"
                          step="0.1"
                          value={coinflipTax()[game]}
                          onInput={(e) =>
                            setCoinflipTax({
                              ...coinflipTax(),
                              [game]: e.currentTarget.value,
                            })
                          }
                        />
                        <span>%</span>
                      </div>
                    </div>
                  ))}
                </div>
                <button
                  className="update-all-button"
                  onClick={() => {
                    Object.keys(coinflipTax()).forEach((game) => {
                      updateTaxRate(
                        'coinflipTax',
                        game,
                        parseFloat(coinflipTax()[game])
                      );
                    });
                  }}
                >
                  UPDATE
                </button>
              </div>

              <div className="tax-category">
                <h3>JACKPOT TAX</h3>
                <div className="game-tax-row">
                  {['sab', 'amp', 'mm2', 'tap', 'sd'].map((game) => (
                    <div className="game-tax-item">
                      <p>{game.toUpperCase()}</p>
                      <div className="tax-controls">
                        <input
                          type="number"
                          min="0"
                          max="100"
                          step="0.1"
                          value={jackpotTax()[game]}
                          onInput={(e) =>
                            setJackpotTax({
                              ...jackpotTax(),
                              [game]: e.currentTarget.value,
                            })
                          }
                        />
                        <span>%</span>
                      </div>
                    </div>
                  ))}
                </div>
                <button
                  className="update-all-button"
                  onClick={() => {
                    Object.keys(jackpotTax()).forEach((game) => {
                      updateTaxRate(
                        'jackpotTax',
                        game,
                        parseFloat(jackpotTax()[game])
                      );
                    });
                  }}
                >
                  UPDATE
                </button>
              </div>

              <div className="tax-item">
                <p>MARKETPLACE TAX</p>
                <div className="tax-controls">
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.1"
                    value={marketplaceTax()}
                    onInput={(e) => setMarketplaceTax(e.currentTarget.value)}
                  />
                  <span>%</span>
                  <button
                    onClick={() =>
                      updateTaxRate(
                        'marketplaceTax',
                        parseFloat(marketplaceTax())
                      )
                    }
                  >
                    UPDATE
                  </button>
                </div>
              </div>

              <div className="tax-item">
                <p>TAX RECEIVER USER ID</p>
                <div className="tax-controls">
                  <input
                    type="text"
                    value={taxReceiverId()}
                    onInput={(e) => setTaxReceiverId(e.currentTarget.value)}
                    placeholder="Enter user ID"
                  />
                  <button onClick={() => updateTaxReceiver()}>UPDATE</button>
                </div>
              </div>
            </div>
          </div>

          <div className="section">
            <p className="title">MISC</p>

            <div className="announcement-toggle">
              <p>ANNOUNCEMENT</p>
              <input
                type="text"
                value={announcement()}
                onInput={(e) => setAnnouncement(e.currentTarget.value)}
                placeholder="Enter announcement message"
              />
              <Switch
                ultradark={true}
                active={isAnnouncementEnabled()}
                toggle={() => setAnnouncementEnabled(!isAnnouncementEnabled())}
              />
              <button onClick={updateAnnouncement}>UPDATE</button>
            </div>
          </div>
        </div>
      </Show>

      <style jsx>{`
        .settings {
          display: flex;
          flex-direction: column;
          gap: 32px;
        }

        .section {
          display: flex;
          flex-direction: column;
          gap: 20px;
        }

        .title {
          color: #fff;
          font-size: 18px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }

        .toggles {
          display: flex;
          gap: 16px;
          flex-wrap: wrap;
        }

        .toggle {
          width: 200px;
          height: 100px;
          border-radius: 8px;
          border: 1px solid #2a2d38;
          background: #1f2229;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          color: #fff;
          font-size: 14px;
          font-weight: 600;
          gap: 16px;
          transition: all 0.2s ease;
        }

        .toggle:hover {
          border-color: #34373e;
          background: #23262e;
        }

        .announcement-toggle {
          width: 100%;
          max-width: 500px;
          padding: 24px;
          border-radius: 8px;
          border: 1px solid #2a2d38;
          background: #1f2229;
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          justify-content: center;
          color: #fff;
          font-size: 14px;
          font-weight: 600;
          gap: 16px;
        }

        input {
          width: 100%;
          padding: 12px 16px;
          border-radius: 6px;
          border: 1px solid #2a2d38;
          background: #191c25;
          color: #fff;
          font-size: 14px;
          font-family: 'Montserrat', sans-serif;
          font-weight: 500;
          outline: none;
          transition: all 0.2s ease;
        }

        input:focus {
          border-color: #ff8c32;
        }

        input::placeholder {
          color: #7e8495;
        }

        button {
          background: #ff8c32;
          color: #fff;
          border: none;
          border-radius: 6px;
          padding: 10px 20px;
          cursor: pointer;
          font-size: 14px;
          font-weight: 600;
          transition: all 0.2s ease;
          align-self: flex-start;
        }

        button:hover {
          background: #ff9d4d;
        }

        .tax-section {
          display: flex;
          flex-direction: column;
          gap: 24px;
        }

        .tax-category {
          width: 100%;
          max-width: 800px;
          padding: 24px;
          border-radius: 8px;
          border: 1px solid #2a2d38;
          background: #1f2229;
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .tax-category h3 {
          color: #fff;
          font-size: 16px;
          font-weight: 700;
          margin: 0 0 8px 0;
        }

        .game-tax-row {
          display: flex;
          gap: 16px;
          flex-wrap: wrap;
        }

        .game-tax-item {
          flex: 1;
          min-width: 150px;
          padding: 16px;
          border-radius: 6px;
          border: 1px solid #2a2d38;
          background: #1f2229;
          display: flex;
          flex-direction: column;
          gap: 12px;
          align-items: center;
        }

        .game-tax-item p {
          color: #fff;
          font-size: 14px;
          font-weight: 600;
          margin: 0;
        }

        .update-all-button {
          align-self: flex-end;
          padding: 10px 24px;
          background: #ff8c32;
          border: none;
          border-radius: 6px;
          color: #fff;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          transition: background 0.2s;
        }

        .update-all-button:hover {
          background: #ff9d4d;
        }

        .tax-item {
          width: 100%;
          padding: 16px;
          border-radius: 6px;
          border: 1px solid #2a2d38;
          background: #1f2229;
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .tax-item p {
          color: #fff;
          font-size: 14px;
          font-weight: 600;
        }

        .tax-controls {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .tax-controls input {
          width: 80px;
          margin: 0;
        }

        .tax-controls input[type='text'] {
          width: 200px;
        }

        .tax-controls span {
          color: #7e8495;
          font-size: 14px;
          font-weight: 600;
        }

        .tax-controls button {
          margin: 0;
        }
      `}</style>
    </>
  );
}

export default AdminSettings;
