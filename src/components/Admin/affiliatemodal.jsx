import Avatar from '../Level/avatar';
import Level from '../Level/level';
import Switch from '../Toggle/switch';
import { authedAPI, createNotification } from '../../util/api';
import { createEffect, createSignal, Show } from 'solid-js';
import Loader from '../Loader/loader';

function UserAffiliateModal(props) {
  createEffect(() => {
    if (!props?.user?.id) return;

    setLock(props?.user?.affiliateCodeLock);
    setCode(props?.user?.affiliateCode || '');
    setEarnings(props?.user?.pendingAffiliateEarnings || 0);
  }, [props?.user]);

  const [lock, setLock] = createSignal(false);
  const [code, setCode] = createSignal(0);
  const [earnings, setEarnings] = createSignal(0);

  return (
    <>
      <div className="modal" onClick={() => props?.close()}>
        <div class="user-container" onClick={(e) => e.stopPropagation()}>
          <Show when={!props?.loading && props?.user?.id} fallback={<Loader />}>
            <>
              <div className="user-header">
                <p className="close bevel-light" onClick={() => navigate('/')}>
                  X
                </p>
                <h1>
                  <img
                    src="/assets/icons/user.svg"
                    style={{ margin: '0 8px 0 0' }}
                  />
                  ADMIN SETTINGS
                </h1>

                <div className="user-info">
                  <p className="id">
                    <span className="gold bold">ACCOUNT ID</span>{' '}
                    {props?.user?.id}
                  </p>

                  <Avatar
                    id={props?.user?.id || 0}
                    xp={props?.user?.xp || 0}
                    height="35"
                  />
                  <p>{props?.user?.username || 'Unknown'}</p>
                  <Level xp={props?.user?.xp || 0} />
                </div>
              </div>

              <div className="user-content">
                <div className="stats">
                  <div className="stat">
                    <p className="white align">
                      {props?.user?.affiliatedUsersCount || 0}
                    </p>
                    <p>USERS</p>
                  </div>

                  <div className="stat">
                    <p className="white align">
                      <img
                        src="/assets/icons/coin.svg"
                        height="21"
                        width="21"
                        alt=""
                      />
                      {(
                        props?.user?.affiliatedUsersDepositedCount || 0
                      )?.toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </p>
                    <p>DEPOSITED</p>
                  </div>

                  <div className="stat">
                    <p className="white align">
                      <img
                        src="/assets/icons/coin.svg"
                        height="21"
                        width="21"
                        alt=""
                      />
                      {(
                        props?.user?.affiliatedUsersWageredCount || 0
                      )?.toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </p>
                    <p>WAGERED</p>
                  </div>

                  <div className="stat">
                    <p className="white align">
                      <img
                        src="/assets/icons/coin.svg"
                        height="21"
                        width="21"
                        alt=""
                      />
                      {(
                        props?.user?.affiliatedUsersWithdrawedCount || 0
                      )?.toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </p>
                    <p>WITHDRAWN</p>
                  </div>
                </div>

                <div className="bar" style={{ margin: '25px 0 35px 0' }} />

                <div className="settings">
                  <div className="table-data">
                    <div className="table-column">
                      <p>LOCK AFFILIATE CODE</p>
                    </div>

                    <div className="table-column">
                      <Switch
                        dark={true}
                        active={lock()}
                        toggle={async () => {
                          let res = await authedAPI(
                            `/admin/users/affiliates/${props?.user?.id}/lock`,
                            'POST',
                            JSON.stringify({
                              lock: !lock(),
                            }),
                            true
                          );

                          if (res?.success) {
                            setLock(!lock());
                            createNotification(
                              'success',
                              `Successfully ${lock() ? '' : 'un'}locked ` +
                                props?.user?.username
                            );
                          }
                        }}
                      />
                    </div>
                  </div>

                  <div className="table-data">
                    <div className="table-column">
                      <p>CLEAR AFFILIATES</p>
                    </div>

                    <div className="table-column">
                      <button
                        className="unlink"
                        onClick={async () => {
                          let res = await authedAPI(
                            `/admin/users/affiliates/${props?.user?.id}/clear`,
                            'POST',
                            null,
                            true
                          );

                          if (res?.success) {
                            createNotification(
                              'success',
                              `Successfully cleared ${props?.user?.username}'s affiliates.`
                            );
                          }
                        }}
                      >
                        CLEAR
                      </button>
                    </div>
                  </div>

                  <div className="table-data">
                    <div className="table-column">
                      <p>REMOVE AFFILIATE CODE</p>
                    </div>

                    <div className="table-column">
                      <button
                        className="unlink"
                        onClick={async () => {
                          let res = await authedAPI(
                            `/admin/users/affiliates/${props?.user?.id}/removeCode`,
                            'POST',
                            null,
                            true
                          );

                          if (res?.success) {
                            createNotification(
                              'success',
                              `Successfully removed ${props?.user?.username}'s affiliates code.`
                            );
                          }
                        }}
                      >
                        REMOVE
                      </button>
                    </div>
                  </div>

                  <div className="table-data">
                    <div className="table-column">
                      <p>SET AFFILIATE CODE</p>
                    </div>

                    <div className="table-column">
                      <div className="input-wrapper">
                        <div className="input-label">CODE</div>
                        <input
                          className="input gold"
                          placeholder="0"
                          value={code()}
                          onInput={(e) => setCode(e.target.value)}
                        />
                      </div>

                      <button
                        className="bevel-light update"
                        onClick={async () => {
                          let res = await authedAPI(
                            `/admin/users/affiliates/${props?.user?.id}/setCode`,
                            'POST',
                            JSON.stringify({
                              code: code(),
                            }),
                            true
                          );

                          if (res?.success) {
                            createNotification(
                              'success',
                              `Successfully set ${
                                props?.user?.username
                              }'s affiliate code to ${code()}`
                            );
                          }
                        }}
                      >
                        UPDATE
                      </button>
                    </div>
                  </div>

                  <div className="table-data">
                    <div className="table-column">
                      <p>SET EARNINGS</p>
                    </div>

                    <div className="table-column">
                      <div className="input-wrapper">
                        <img
                          src="/assets/icons/coin.svg"
                          height="16"
                          width="16"
                          alt=""
                        />
                        <input
                          className="input"
                          type="number"
                          placeholder="0"
                          value={earnings()}
                          onInput={(e) => setEarnings(e.target.valueAsNumber)}
                        />
                      </div>

                      <button
                        className="bevel-light update"
                        onClick={async () => {
                          let res = await authedAPI(
                            `/admin/users/affiliates/${props?.user?.id}/earnings`,
                            'POST',
                            JSON.stringify({
                              earnings: earnings(),
                            }),
                            true
                          );

                          if (res?.success) {
                            createNotification(
                              'success',
                              `Successfully set ${
                                props?.user?.username
                              }'s pending earnings to ${earnings()}`
                            );
                          }
                        }}
                      >
                        UPDATE
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </>
          </Show>
        </div>
      </div>

      <style jsx>{`
        .modal {
          position: fixed;
          top: 0;
          left: 0;

          width: 100vw;
          height: 100vh;

          background: rgba(0, 0, 0, 0.75);
          backdrop-filter: blur(10px);

          display: flex;
          align-items: center;
          justify-content: center;

          z-index: 1000;
          animation: fadeIn 0.2s ease;
        }

        @keyframes fadeIn {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }

        .user-container {
          max-width: 900px;
          color: white;

          width: 100%;
          max-height: 85%;

          background: #191c25;
          border: 1px solid #2a2d38;
          box-shadow: 0px 8px 32px rgba(0, 0, 0, 0.5);
          border-radius: 12px;

          display: flex;
          flex-direction: column;
          align-items: center;
          font-weight: 600;

          position: relative;
          overflow: scroll;
          scrollbar-color: transparent transparent;
          animation: bounceIn 0.3s ease;
        }

        @keyframes bounceIn {
          0% {
            transform: scale(0.9);
            opacity: 0;
          }
          50% {
            transform: scale(1.02);
          }
          100% {
            transform: scale(1);
            opacity: 1;
          }
        }

        .user-container::-webkit-scrollbar {
          display: none;
        }

        .user-header {
          width: 100%;
          max-width: 1500px;
          min-height: 70px;
          background: #1f2229;
          border-bottom: 1px solid #2a2d38;

          display: flex;
          align-items: center;
          padding: 0 24px;
          gap: 16px;
        }

        h1 {
          color: #fff;
          font-family: 'Montserrat', sans-serif;
          font-size: 17px;
          font-weight: 600;
          display: flex;
          align-items: center;
        }

        .close {
          width: 32px;
          height: 32px;

          background: transparent;
          border: 1px solid #2a2d38;
          border-radius: 6px;

          display: flex;
          align-items: center;
          justify-content: center;

          font-weight: 600;
          font-size: 18px;
          color: #7e8495;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .close:hover {
          background: #1f2229;
          border-color: #ff8c32;
          color: #ff8c32;
        }

        .userId {
          color: #9f9ac8;
          font-family: 'Montserrat', sans-serif;
          font-size: 14px;
          font-weight: 500;
        }

        .user-info {
          display: flex;
          gap: 10px;
          align-items: center;

          margin-left: auto;
        }

        .user-content {
          padding: 32px 24px;
          width: 100%;
        }

        .stats {
          display: flex;
          flex-wrap: wrap;
          gap: 16px;

          width: 100%;
        }

        .stat {
          display: flex;
          align-items: center;
          justify-content: center;
          flex-direction: column;
          gap: 10px;

          flex: 1 1 0;
          min-width: 200px;
          height: 100px;

          border-radius: 8px;
          background: #1f2229;
          border: 1px solid #2a2d38;

          color: #fff;
          font-family: 'Montserrat', sans-serif;
          font-size: 22px;
          font-weight: 600;

          padding: 16px 24px;
          transition: all 0.2s ease;
        }

        .stat:hover {
          border-color: #34373e;
          background: #23262e;
        }

        .stat.green {
          background: rgba(5, 180, 39, 0.1);
          border-color: rgba(5, 180, 39, 0.2);
        }

        .stat.green:hover {
          border-color: rgba(5, 180, 39, 0.3);
        }

        .stat p:last-child {
          color: #7e8495;
          font-size: 13px;
          font-weight: 500;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }

        .align {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .green {
          color: #05b427 !important;
        }

        .bar {
          width: 100%;
          height: 1px;
          min-height: 1px;
          background: #2a2d38;
          margin: 20px 0;
        }

        .settings {
          display: flex;
          flex-direction: column;
          border-radius: 8px;
          overflow: hidden;
          gap: 8px;
        }

        .table-header,
        .table-data {
          display: flex;
          justify-content: space-between;
        }

        .table-data {
          height: 60px;
          background: #1f2229;
          border: 1px solid #2a2d38;
          padding: 0 24px;

          display: flex;
          align-items: center;

          color: #c0c3cc;
          font-size: 14px;
          font-weight: 600;
          border-radius: 8px;
          transition: all 0.2s ease;
        }

        .table-data:hover {
          background: #23262e;
          border-color: #34373e;
        }

        .table-column {
          display: flex;
          align-items: center;
          gap: 10px;
          flex: 1 1 0;
          text-transform: uppercase;
        }

        .table-column:nth-of-type(2n) {
          justify-content: flex-end;
        }

        .input-wrapper {
          display: flex;
          align-items: center;
          height: 42px;
          gap: 10px;
          padding: 10px 12px;

          border-radius: 6px;
          background: #191c25;
          border: 1px solid #2a2d38;

          width: 100%;
          max-width: 250px;
          transition: all 0.2s ease;
        }

        .input-wrapper:focus-within {
          border-color: #ff8c32;
        }

        .input-label {
          padding: 4px 8px;
          font-family: 'Montserrat', sans-serif;
          color: #7e8495;
          font-weight: 600;
          font-size: 12px;

          border-radius: 4px;
          background: #1f2229;
        }

        .input {
          width: 100%;
          height: 100%;
          background: unset;
          border: unset;
          outline: unset;

          font-family: 'Montserrat', sans-serif;
          font-weight: 600;
          color: white;
        }

        option {
          background: #191c25;
        }

        .update,
        .set,
        .unlink {
          border: unset;
          outline: unset;
          min-width: 90px;
          height: 38px;
          font-family: 'Montserrat', sans-serif;
          font-weight: 600;
          cursor: pointer;
          border-radius: 6px;
          transition: all 0.2s ease;
          font-size: 13px;
        }

        .set {
          background: #05b427;
          color: white;
        }

        .set:hover {
          background: #06c82b;
        }

        .unlink {
          background: #e74c3c;
          color: white;
        }

        .unlink:hover {
          background: #ec6555;
        }
      `}</style>
    </>
  );
}

export default UserAffiliateModal;
