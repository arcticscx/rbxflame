import {
  createEffect,
  createResource,
  createSignal,
  For,
  onCleanup,
  Show,
} from 'solid-js';
import Avatar from '../components/Level/avatar';
import { api, authedAPI, createNotification } from '../util/api';

import Pagination from '../components/Pagination/pagination';
import { useSearchParams } from '@solidjs/router';

import { addPage } from '../util/pagination';

function Affiliates(props) {
  let linkRef;
  let loadedPages = new Set();
  const [users, setUsers] = createSignal([], { equals: false });
  const [total, setTotal] = createSignal(1);
  const [page, setPage] = createSignal(1);
  const [isLoading, setIsLoading] = createSignal(true);
  const [totalRef, setTotalRef] = createSignal(0);
  const [searchParams, setSearchParams] = useSearchParams();
  const [code, setCode] = createSignal(null);
  const [tempCode, setTempCode] = createSignal('');
  const [affiliates, { mutate: mutateAffiliates }] = createResource(fetchStats);

  async function fetchStats() {
    try {
      setPage(+searchParams?.page || 1);
      let aff = await authedAPI('/user/affiliate', 'GET', null);
      let users = await authedAPI(
        `/user/affiliate/users?page=${page()}`,
        'GET',
        null
      );
      if (aff.affiliateCode) {
        setCode(aff.affiliateCode);
        setTempCode(aff.affiliateCode);
      }
      if (users) {
        loadedPages.add(page());
        addPage(users.data, page(), setUsers);
        setTotal(users.pages);
        setIsLoading(false);
        setTotalRef(users.total || 0);
      }
      return mutateAffiliates(aff);
    } catch (e) {
      console.log(e);
      return mutateAffiliates(null);
    }
  }

  async function loadPage() {
    if (isLoading()) return;
    setIsLoading(true);
    setSearchParams({ page: page() });
    let moreData = await authedAPI(
      `/user/affiliate/users?page=${page()}`,
      'GET',
      null
    );
    if (!moreData) return setIsLoading(false);
    addPage(moreData.data, page(), setUsers);
    setTotalRef(moreData.total);
    setTotal(moreData.pages);
    loadedPages.add(page());
    setIsLoading(false);
  }

  function copyAffLink() {
    navigator.clipboard.writeText(`https://rbxflame.com/?a=${code()}`);
  }

  return (
    <>
      <div class="affiliate-container fadein">
        <div class="dashboard-stats">
          <div class="stat">
            <p>{totalRef() || 0}</p>
            <p>TOTAL AFFILIATES</p>
          </div>
          <div class="stat">
            <p class="white align">
              <img
                src="/assets/icons/balance-coin.svg"
                height="24"
                width="24"
                alt=""
              />
              {(affiliates()?.totalWagered || 0)?.toLocaleString(undefined, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </p>
            <p>TOTAL WAGERED</p>
          </div>
          <div class="stat">
            <p class="white align">
              <img
                src="/assets/icons/balance-coin.svg"
                height="21"
                width="21"
                alt=""
              />
              {(affiliates()?.totalEarnings || 0)?.toLocaleString(undefined, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </p>
            <p>TOTAL EARNINGS</p>
          </div>
          <div class="stat green horz">
            <p class="white align">
              <img
                src="/assets/icons/greencoin.svg"
                height="21"
                width="21"
                alt=""
              />
              {(affiliates()?.unclaimedEarnings || 0)?.toLocaleString(
                undefined,
                { minimumFractionDigits: 2, maximumFractionDigits: 2 }
              )}
            </p>
            <button
              class="claim"
              onClick={async () => {
                let res = await authedAPI(
                  '/user/affiliate/claim',
                  'POST',
                  null,
                  true
                );
                if (res.success) {
                  createNotification(
                    'success',
                    'Successfully claimed your affiliate earnings.'
                  );
                  let newAffiliates = { ...affiliates() };
                  newAffiliates.unclaimedEarnings = 0;
                  mutateAffiliates(newAffiliates);
                }
              }}
            >
              CLAIM
            </button>
          </div>
        </div>

        {/* Chart removed as requested */}
        <div class="bar" />
        <div class="settings">
          <div class="setting">
            <p class="tag">SET YOUR AFFILIATE CODE</p>
            <input
              type="text"
              placeholder="Set a code here..."
              value={tempCode()}
              onInput={(e) => setTempCode(e.target.value)}
            />
            <button
              class="button-orange change"
              onClick={async () => {
                let res = await authedAPI(
                  '/user/affiliate/code',
                  'POST',
                  JSON.stringify({ code: tempCode() }),
                  true
                );
                if (res.success) {
                  createNotification(
                    'success',
                    `Successfully changed your affiliate code to ${tempCode()}`
                  );
                  setCode(tempCode());
                }
              }}
            >
              DONE
            </button>
          </div>
          <div class="setting">
            <p class="tag">SHARE YOUR LINK</p>
            <p ref={linkRef}>
              {code()
                ? `https://rbxflame.com/?a=${code()}`
                : `You don't have an affiliate code yet!`}
            </p>
            <button class="copy" onClick={() => copyAffLink()}>
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="14"
                height="16"
                viewBox="0 0 14 16"
              >
                <path d="M8.62259 2.2981H1.52163C0.681259 2.2981 0 2.97936 0 3.81974V13.964C0 14.8043 0.681259 15.4856 1.52163 15.4856H8.62259C9.46297 15.4856 10.1442 14.8043 10.1442 13.964V3.81974C10.1442 2.97936 9.46297 2.2981 8.62259 2.2981Z" />
                <path d="M13.1876 1.79089V11.9351C13.1864 12.3383 13.0257 12.7246 12.7406 13.0097C12.4555 13.2948 12.0692 13.4555 11.666 13.4567H11.1588V3.81974C11.1588 3.14713 10.8916 2.50208 10.416 2.02647C9.94036 1.55087 9.2953 1.28368 8.6227 1.28368H3.13467C3.23932 0.987696 3.43295 0.731325 3.68902 0.549713C3.9451 0.368101 4.25107 0.270139 4.56501 0.269257H11.666C12.0692 0.270461 12.4555 0.431162 12.7406 0.716263C13.0257 1.00136 13.1864 1.3877 13.1876 1.79089Z" />
              </svg>
            </button>
          </div>
        </div>
        <div class="bar" />
        <div class="table-header">
          <div class="table-column">
            <p>PLAYER</p>
          </div>
          <div class="table-column">
            <p>DATE USED</p>
          </div>
          <div class="table-column">
            <p>TOTAL WAGERED</p>
          </div>
          <div class="table-column">
            <p>EARNINGS</p>
          </div>
        </div>
        <For each={users()[page()]}>
          {(aff, index) => (
            <div class="table-data">
              <div class="table-column">
                <Avatar id={aff?.id} xp={aff.xp} height="30" />
                <p class="white">{aff?.username || 'Anonymous'}</p>
              </div>
              <div class="table-column">
                <p class="white">
                  {aff.affiliatedAt &&
                  !isNaN(new Date(aff.affiliatedAt).getTime())
                    ? new Date(aff.affiliatedAt).toLocaleString()
                    : '-'}
                </p>
              </div>
              <div class="table-column">
                <img
                  src="/assets/icons/balance-coin.svg"
                  height="21"
                  width="21"
                  alt=""
                />
                <p class="white">
                  {(aff?.totalWagered || 0)?.toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </p>
              </div>
              <div class="table-column">
                <img
                  src="/assets/icons/balance-coin.svg"
                  height="21"
                  width="21"
                  alt=""
                />
                <p class="white">
                  {(aff?.totalEarnings || 0).toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </p>
              </div>
            </div>
          )}
        </For>
        <div class="bar" />
        <Pagination
          isLoading={isLoading()}
          loadedPages={loadedPages}
          loadPage={loadPage}
          page={page()}
          total={total()}
          setPage={setPage}
          setParams={setSearchParams}
        />
      </div>

      <style jsx>{`
        .affiliate-container {
          width: 100%;
          max-width: 1175px;
          height: fit-content;
          box-sizing: border-box;
          padding: 30px 0 0;
          margin: 0 auto;
        }
        /* Optionally, add a .centered class for toggling if chat state is available */
        .affiliate-container.centered {
          margin: 0 auto;
        }

        .dashboard-stats {
          display: flex;
          flex-wrap: wrap;
          gap: 18px;
          margin-bottom: 32px;
        }

        .dashboard-stats .stat {
          flex: 1 1 220px;
          min-width: 220px;
          max-width: 300px;
        }

        .desc {
          color: #fff;
          text-align: center;
          font-family: 'Montserrat', sans-serif;
          font-size: 16px;
          font-weight: 600;
          max-width: 450px;
          margin-top: 20px;
          margin-bottom: 40px;
          margin-left: 0;
        }

        .bar {
          width: 100%;
          min-height: 1px;
          margin: 25px 0;
          background: #23252f;
        }

        .stats {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
        }

        .stat {
          display: flex;
          align-items: center;
          justify-content: center;
          flex-direction: column;
          gap: 10px;
          flex: 1 1 0;
          height: 90px;
          border-radius: 5px;
          background: #191c25;
          color: #fff;
          font-family: 'Montserrat', sans-serif;
          font-size: 20px;
          font-weight: 600;
          padding: 10px 20px;
        }

        .stat.horz {
          flex-direction: row;
          gap: 20px;
        }

        .stat.green {
          background: rgba(255, 140, 50, 0.12);
          color: #fff;
        }

        .stat p:last-child {
          color: #fff;
          font-size: 13px;
          font-weight: 600;
        }

        .claim {
          outline: unset;
          border: unset;
          width: 70px;
          height: 30px;
          border-radius: 3px;
          background: #ff8c32;
          color: #fff;
          font-family: 'Montserrat', sans-serif;
          font-size: 14px;
          font-weight: 700;
          cursor: pointer;
        }

        .claim:active {
          box-shadow: unset;
        }

        .align {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .settings {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          margin-top: 20px;
          margin-bottom: 20px;
        }

        .setting {
          flex: 1 1 0;
          height: 50px;
          border-radius: 5px;
          border: 1px dashed #23252f;
          background: rgba(30, 33, 43, 0.4);
          backdrop-filter: blur(4px);
          display: flex;
          align-items: center;
          padding: 0 12px;
          gap: 12px;
          color: #fff;
          font-family: 'Montserrat', sans-serif;
          font-size: 14px;
          font-weight: 500;
          white-space: nowrap;
        }

        .tag {
          height: 25px;
          padding: 0 10px;
          border-radius: 4px;
          background: #23252f;
          color: #fff;
          font-size: 12px;
          font-weight: 600;
          line-height: 25px;
          text-align: center;
        }

        .setting input {
          height: 100%;
          flex: 1;
          background: unset;
          outline: unset;
          border: unset;
          color: #fff;
          font-family: 'Montserrat', sans-serif;
          font-size: 14px;
          font-weight: 500;
        }

        .setting button {
          margin-left: auto;
        }

        .copy {
          border: unset;
          outline: unset;
          padding: unset;
          background: unset;
          cursor: pointer;
        }

        .copy svg {
          fill: #fff;
        }

        .button-orange {
          outline: unset;
          border: unset;
          font-family: 'Montserrat', sans-serif;
          color: white;
          font-weight: 500;
          font-size: 13px;
          cursor: pointer;
          background: #05b427
          border: 1px solid transparent;
          border-radius: 5px;
          transition: background-color 0.3s;
        }

        .change {
          width: 100px;
          height: 30px;
          position: relative;
          font-size: 14px;
        }

        .table-header,
        .table-data {
          display: flex;
          justify-content: space-between;
          margin: 20px 0;
        }

        .table-data {
          height: 55px;
          background: #23252f;
          padding: 0 20px;
          display: flex;
          align-items: center;
          color: #fff;
          font-size: 14px;
          font-weight: 700;
        }

        .table-column {
          display: flex;
          align-items: center;
          gap: 8px;
          flex: 1 1 0;
        }

        .table-column:nth-of-type(4n) {
          justify-content: flex-end;
        }

        .table-header p {
          background: #23252f;
          height: 25px;
          line-height: 25px;
          padding: 0 15px;
          border-radius: 2px;
          color: #fff;
          font-size: 12px;
          font-weight: 600;
        }

        .plus {
          width: 17px;
          height: 17px;
          text-align: center;
          line-height: 17px;
          background: rgba(255, 140, 50, 0.12);
          color: #ff8c32;
          font-weight: 600;
          border-radius: 2px;
        }

        @media only screen and (max-width: 1000px) {
          .affiliates-container {
            padding-bottom: 90px;
          }
        }
      `}</style>
    </>
  );
}

export default Affiliates;
