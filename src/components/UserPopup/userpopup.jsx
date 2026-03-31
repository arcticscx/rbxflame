import Avatar from '../Level/avatar';
import Level from '../Level/level';
import TipUser from './tipuser';
import { api, authedAPI, createNotification } from '../../util/api';
import {
  createResource,
  createSignal,
  Show,
  createEffect,
  onMount,
} from 'solid-js';
import Loader from '../Loader/loader';
import { useSearchParams } from '@solidjs/router';
import { useWebsocket } from '../../contexts/socketprovider';

function UserModal(props) {
  const [params, setParams] = useSearchParams();
  const [user] = createResource(() => params.user, getUser);
  const [tip, setTip] = createSignal(0);
  const [open, setOpen] = createSignal(false);
  const [ws] = useWebsocket();
  let chartCanvas;

  function getCookie(name) {
    const match = document.cookie.match(
      new RegExp('(^| )' + name + '=([^;]+)')
    );
    return match ? decodeURIComponent(match[2]) : null;
  }

  async function getUser(userid) {
    try {
      const type = getCookie('game') || 'sab';

      let res = await authedAPI(`/user/${userid}/profile/${type}`, 'GET', null);

      return res;
    } catch (e) {
      console.error(e);

      return;
    }
  }

  const getRoleColor = (role) => {
    switch (role) {
      case 'OWNER':
        return '#ff6600';
      case 'ADMIN':
        return '#ff4040';
      case 'MOD':
        return '#6fffa0';
      case 'VIP':
        return '#00f1ff';
      case 'WHALE':
        return '#0179f1ff';
      case 'DIAMOND WHALE':
        return '#848484ff';
      case 'HIGHROLLER':
        return '#b366ff';
      case 'LEGEND':
        return '#4ade80';
      case 'CHAMPION':
        return '#ffd700';
      default:
        return '#737985';
    }
  };

  const getRoleIcon = (role) => {
    switch (role) {
      case 'OWNER':
        return (
          <svg width="20" height="20" viewBox="0 0 640 640" fill="currentColor">
            <path d="M345 151.2C354.2 143.9 360 132.6 360 120C360 97.9 342.1 80 320 80C297.9 80 280 97.9 280 120C280 132.6 285.9 143.9 295 151.2L226.6 258.8C216.6 274.5 195.3 278.4 180.4 267.2L120.9 222.7C125.4 216.3 128 208.4 128 200C128 177.9 110.1 160 88 160C65.9 160 48 177.9 48 200C48 221.8 65.5 239.6 87.2 240L119.8 457.5C124.5 488.8 151.4 512 183.1 512L456.9 512C488.6 512 515.5 488.8 520.2 457.5L552.8 240C574.5 239.6 592 221.8 592 200C592 177.9 574.1 160 552 160C529.9 160 512 177.9 512 200C512 208.4 514.6 216.3 519.1 222.7L459.7 267.3C444.8 278.5 423.5 274.6 413.5 258.9L345 151.2z" />
          </svg>
        );
      case 'MANAGER':
        return (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
            <path d="M5 16L3 5h5.5l1.5 9 1.5-9H17l-2 11H5zm2.5-7h9l-.5 3h-8L8.5 9z" />
          </svg>
        );
      case 'ADMIN':
        return (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12,1L3,5V11C3,16.55 6.84,21.74 12,23C17.16,21.74 21,16.55 21,11V5L12,1M12,7C13.4,7 14.8,8.6 14.8,10V11.5C14.8,12.6 13.9,13.5 12.9,13.5H11.1C10.1,13.5 9.2,12.6 9.2,11.5V10C9.2,8.6 10.6,7 12,7Z" />
          </svg>
        );
      case 'MOD':
        return (
          <svg width="16" height="16" viewBox="0 0 640 640" fill="currentColor">
            <path d="M246.9 82.3L271 67.8C292.6 54.8 317.3 48 342.5 48C379.3 48 414.7 62.6 440.7 88.7L504.6 152.6C519.6 167.6 528 188 528 209.2L528 240.1L547.7 259.8L547.7 259.8C563.3 244.2 588.6 244.2 604.3 259.8C620 275.4 619.9 300.7 604.3 316.4L540.3 380.4C524.7 396 499.4 396 483.7 380.4C468 364.8 468.1 339.5 483.7 323.8L464 304L433.1 304C411.9 304 391.5 295.6 376.5 280.6L327.4 231.5C312.4 216.5 304 196.1 304 174.9L304 162.2C304 151 298.1 140.5 288.5 134.8L246.9 109.8C236.5 103.6 236.5 88.6 246.9 82.4zM50.7 466.7L272.8 244.6L363.3 335.1L141.2 557.2C116.2 582.2 75.7 582.2 50.7 557.2C25.7 532.2 25.7 491.7 50.7 466.7z" />
          </svg>
        );
      case 'VIP':
        return (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12,2A10,10 0 0,0 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2M11,16.5L6.5,12L7.91,10.59L11,13.67L16.59,8.09L18,9.5L11,16.5Z" />
          </svg>
        );
      case 'WHALE':
        return (
          <svg width="16" height="16" viewBox="0 0 640 512" fill="currentColor">
            <path d="M480 128C388.91 128 303.3 163.47 238.9 227.87L153.24 310.56C146.928 316.654 138.62 319.997 129.83 319.997C111.2 320 96 304.8 96 286.2C96 254.64 108.28 225 130.58 202.68L140.391 192.869L197.141 206.479C207.6 208.6 218.4 205.3 226 197.7L283.28 140.42C292.296 131.404 287.612 115.94 275.059 113.46L191.3 96.6999L174.5 12.8999C172 0.352339 156.6 -4.33306 147.6 4.68194L90.28 61.9599C82.68 69.5599 79.41 80.4299 81.53 90.8599L95.14 147.6L49.13 193.6C17.44 225.3 0 267.4 0 312.3C0 404.8 75.25 480 167.8 480H544C596.94 480 640 436.94 640 384.9V288C640 199.8 568.2 128 480 128ZM384 312C370.75 312 360 301.25 360 288C360 274.74 370.75 264 384 264C397.25 264 408 274.74 408 288C408 301.3 397.3 312 384 312Z" />
          </svg>
        );
      case 'DIAMOND WHALE':
        return (
          <img
            src="/assets/icons/diamond-whale.png"
            width="20"
            height="20"
            alt="Diamond Whale"
            style="vertical-align: middle; transform: translateY(-1px);"
          />
        );
      case 'HIGHROLLER':
        return (
          <svg width="16" height="16" viewBox="0 0 548 447" fill="currentColor">
            <path d="M383.528 195.562C383.528 184.597 379.426 173.623 371.218 165.215L221.187 12.5195C213.681 4.17666 202.873 0 191.378 0C181.341 0 170.619 4.17666 162.298 12.5282L12.3096 165.18C4.10374 173.649 -0.000976562 184.562 -0.000976562 194.777C-0.000976562 205.742 4.10451 216.76 12.3086 225.159L162.34 377.855C170.597 386.204 181.375 390.383 192.149 390.383C202.923 390.383 213.706 386.208 221.958 377.855L371.989 225.159C380.182 217.476 383.528 206.563 383.528 195.562ZM82.3499 216.516C70.9839 216.516 62.5345 207.13 62.5345 196.348C62.5345 185.566 71.756 176.181 82.3499 176.181C92.9439 176.181 102.165 185.566 102.165 196.348C102.165 207.13 93.7589 216.516 82.3499 216.516ZM192.15 328.266C180.784 328.266 172.334 318.88 172.334 308.098C172.334 297.316 181.556 287.931 192.15 287.931C203.516 287.931 211.965 297.316 211.965 308.098C211.965 318.88 203.559 328.266 192.15 328.266ZM192.15 216.516C180.784 216.516 172.334 207.13 172.334 196.348C172.334 185.566 181.556 176.181 192.15 176.181C202.744 176.181 211.965 185.566 211.965 196.348C211.965 207.13 203.559 216.516 192.15 216.516ZM192.15 104.766C180.784 104.766 172.334 95.3804 172.334 84.5982C172.334 73.8161 181.556 64.4309 192.15 64.4309C203.516 64.4309 211.965 73.8161 211.965 84.5982C211.965 95.3804 203.559 104.766 192.15 104.766ZM301.95 216.516C290.584 216.516 282.134 207.13 282.134 196.348C282.134 185.566 291.356 176.181 301.95 176.181C312.544 176.181 321.765 185.566 321.765 196.348C321.765 207.13 313.359 216.516 301.95 216.516Z" />
            <path d="M507.053 167.625H405.231C409.021 176.591 410.896 186.177 410.896 195.763C410.896 213.835 404.149 231.89 390.626 245.649L273.792 364.558V405.041C274.5 428.23 292.943 447 315.675 447H507.053C529.785 447 547.456 428.229 547.456 405.879V209.531C548.228 186.396 530.557 167.625 507.053 167.625ZM410.978 328.266C399.612 328.266 391.163 318.88 391.163 308.098C391.163 297.316 400.384 287.931 410.978 287.931C421.572 287.931 430.794 297.316 430.794 308.098C430.794 318.88 423.073 328.266 410.978 328.266Z" />
          </svg>
        );
      case 'LEGEND':
        return (
          <svg width="16" height="16" viewBox="0 0 576 512" fill="currentColor">
            <path d="M400 0H176c-26.5 0-48.1 21.8-47.1 48.2c.2 5.3 .4 10.6 .7 15.8H24C10.7 64 0 74.7 0 88c0 92.6 33.5 157 78.5 200.7c44.3 43.1 98.3 64.8 138.1 75.8c23.4 6.5 39.4 26 39.4 45.6c0 20.9-17 37.9-37.9 37.9H192c-17.7 0-32 14.3-32 32s14.3 32 32 32H384c17.7 0 32-14.3 32-32s-14.3-32-32-32H357.9C337 448 320 431 320 410.1c0-19.6 15.9-39.2 39.4-45.6c39.9-11 93.9-32.7 138.2-75.8C542.5 245 576 180.6 576 88c0-13.3-10.7-24-24-24H446.4c.3-5.2 .5-10.4 .7-15.8C448.1 21.8 426.5 0 400 0zM48.9 112h84.4c9.1 90.1 29.2 150.3 51.9 190.6c-24.9-11-50.8-26.5-73.2-48.3c-32-31.1-58-76-63-142.3zM464.1 254.3c-22.4 21.8-48.3 37.3-73.2 48.3c22.7-40.3 42.8-100.5 51.9-190.6h84.4c-5.1 66.3-31.1 111.2-63 142.3z" />
          </svg>
        );
      case 'CHAMPION':
        return (
          <svg
            width="16"
            height="16"
            viewBox="0 0 512 512"
            fill="currentColor"
            style="vertical-align: middle; transform: translateY(1px);"
          >
            <path d="M4.1 38.2C1.4 34.2 0 29.4 0 24.6C0 11 11 0 24.6 0H133.9c11.2 0 21.7 5.9 27.4 15.5l68.5 114.1c-48.2 6.1-91.3 28.6-123.4 61.9L4.1 38.2zm503.7 0L405.6 191.5c-32.1-33.3-75.2-55.8-123.4-61.9L350.7 15.5C356.5 5.9 366.9 0 378.1 0H487.4C501 0 512 11 512 24.6c0 4.8-1.4 9.6-4.1 13.6zM80 336a176 176 0 1 1 352 0A176 176 0 1 1 80 336zm184.4-94.9c-3.4-7-13.3-7-16.8 0l-22.4 45.4c-1.4 2.8-4 4.7-7 5.1L168 298.9c-7.7 1.1-10.7 10.5-5.2 16l36.3 35.4c2.2 2.2 3.2 5.2 2.7 8.3l-8.6 49.9c-1.3 7.6 6.7 13.5 13.6 9.9l44.8-23.6c2.7-1.4 6-1.4 8.7 0l44.8 23.6c6.9 3.6 14.9-2.2 13.6-9.9l-8.6-49.9c-.5-3 .5-6.1 2.7-8.3l36.3-35.4c5.6-5.4 2.5-14.8-5.2-16l-50.1-7.3c-3-.4-5.7-2.4-7-5.1l-22.4-45.4z" />
          </svg>
        );
      default:
        return null;
    }
  };

  createEffect(() => {
    if (user() && chartCanvas) {
      drawChart();
    }
  });

  function drawChart() {
    const canvas = chartCanvas;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;

    // Clear canvas
    ctx.clearRect(0, 0, width, height);

    const chartData = user()?.chartData || [];

    // If no data, create minimal sample data
    let wonData, lostData, dataPoints, labels;

    if (chartData.length > 0) {
      dataPoints = chartData.length;
      wonData = chartData.map((d) => d.won);
      lostData = chartData.map((d) => d.lost);
      labels = chartData.map((d) => {
        const date = new Date(d.date);
        return `${date.getMonth() + 1}/${date.getDate()}`;
      });
    } else {
      dataPoints = 14;
      wonData = Array.from({ length: dataPoints }, () => 0);
      lostData = Array.from({ length: dataPoints }, () => 0);
      labels = [];
    }

    const maxValue = Math.max(...wonData, ...lostData, 5);
    const minValue = Math.min(...wonData, ...lostData, 0);
    const valueRange = maxValue - minValue || 5; // Ensure at least a range of 5

    const leftPadding = 35;
    const rightPadding = 15;
    const topPadding = 15;
    const bottomPadding = 30;
    const chartWidth = width - leftPadding - rightPadding;
    const chartHeight = height - topPadding - bottomPadding;

    // Helper function to draw line with gradient fill and data points
    function drawLine(data, color, fillOpacity = 0.3) {
      const points = data.map((value, i) => ({
        x: leftPadding + (chartWidth / Math.max(dataPoints - 1, 1)) * i,
        y:
          topPadding +
          chartHeight -
          ((value - minValue) / valueRange) * chartHeight,
      }));

      // Create gradient fill
      const gradient = ctx.createLinearGradient(
        0,
        topPadding,
        0,
        topPadding + chartHeight
      );
      gradient.addColorStop(
        0,
        color +
          Math.floor(fillOpacity * 255)
            .toString(16)
            .padStart(2, '0')
      );
      gradient.addColorStop(1, color + '00');

      // Draw filled area
      ctx.beginPath();
      ctx.moveTo(points[0].x, topPadding + chartHeight);
      ctx.lineTo(points[0].x, points[0].y);

      // Draw straight lines through points
      for (let i = 1; i < points.length; i++) {
        ctx.lineTo(points[i].x, points[i].y);
      }

      // Close path to bottom
      ctx.lineTo(points[points.length - 1].x, topPadding + chartHeight);
      ctx.fillStyle = gradient;
      ctx.fill();

      // Draw line
      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y);

      for (let i = 1; i < points.length; i++) {
        ctx.lineTo(points[i].x, points[i].y);
      }

      ctx.strokeStyle = color;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Draw data points
      points.forEach((point, i) => {
        ctx.beginPath();
        ctx.arc(point.x, point.y, 5, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();

        // Add center dot
        ctx.beginPath();
        ctx.arc(point.x, point.y, 2.5, 0, Math.PI * 2);
        ctx.fillStyle = '#2a2e3a';
        ctx.fill();
      });
    }

    // Draw games lost line first (background)
    drawLine(lostData, '#ef4444', 0.15);

    // Draw games won line (foreground)
    drawLine(wonData, '#3b82f6', 0.25);

    // Draw x-axis labels (dates)
    ctx.fillStyle = '#737985';
    ctx.font = '10px Montserrat';
    ctx.textAlign = 'center';

    if (labels.length > 0) {
      // Show every nth label to avoid crowding
      const step = Math.ceil(dataPoints / 5);
      labels.forEach((label, i) => {
        if (i % step === 0 || i === labels.length - 1) {
          const x =
            leftPadding + (chartWidth / Math.max(dataPoints - 1, 1)) * i;
          ctx.fillText(label, x, height - 10);
        }
      });
    }

    // Draw y-axis values
    ctx.textAlign = 'right';
    for (let i = 0; i <= 4; i++) {
      const value = Math.round(minValue + (valueRange / 4) * i);
      const y = topPadding + chartHeight - (chartHeight / 4) * i;
      ctx.fillText(value.toString(), leftPadding - 8, y + 3);
    }
  }

  function closeModal() {
    setOpen(false);
    setParams({ user: null });
  }

  return (
    <>
      {open() && (
        <div className="coinflip-overlay">
          <TipUser
            close={() => closeModal()}
            setViewing={false}
            total={0}
            user={user()}
          />
        </div>
      )}

      <div className="modal" onClick={() => setParams({ user: null })}>
        <div class="user-container" onClick={(e) => e.stopPropagation()}>
          <Show when={!user.loading} fallback={<Loader />}>
            <>
              <div className="user-header">
                <p className="close" onClick={() => setParams({ user: null })}>
                  ✕
                </p>
                <div className="header-content">
                  <div className="user-info">
                    <Avatar
                      id={user()?.id || 0}
                      xp={user()?.xp || 0}
                      height="80"
                    />
                    <div className="user-details">
                      <div className="username-row">
                        <h2>{user()?.username || 'Unknown'}</h2>
                        <Level xp={user()?.xp || 0} />
                      </div>
                      <p className="role">
                        {user()?.role && user()?.role !== 'USER' ? (
                          <>
                            <span
                              class={
                                'role-icon' +
                                (user()?.role === 'CHAMPION'
                                  ? ' champion-icon'
                                  : '')
                              }
                              style={`color: ${getRoleColor(user()?.role)}`}
                            >
                              {getRoleIcon(user()?.role)}
                            </span>
                            <span
                              class={
                                'role-badge' +
                                (user()?.role === 'DIAMOND WHALE'
                                  ? ' diamond-whale'
                                  : '') +
                                (user()?.role === 'CHAMPION' ? ' champion' : '')
                              }
                              style={
                                user()?.role !== 'DIAMOND WHALE' &&
                                user()?.role !== 'CHAMPION'
                                  ? `color: ${getRoleColor(user()?.role)}`
                                  : ''
                              }
                            >
                              {user()?.role}
                            </span>
                          </>
                        ) : (
                          <span className="role-badge">USER</span>
                        )}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="user-content">
                <div className="stats">
                  <div className="stat">
                    <div className="stat-value">
                      <img
                        src="/assets/icons/coin.svg"
                        height="18"
                        width="18"
                        alt=""
                      />
                      {(user()?.wagered || 0)?.toLocaleString(undefined, {
                        minimumFractionDigits: 0,
                        maximumFractionDigits: 0,
                      })}
                    </div>
                    <p className="stat-label">TOTAL BET</p>
                  </div>

                  <div className="stat">
                    <div
                      className={`stat-value ${(user()?.profit || 0) < 0 ? 'negative' : 'positive'}`}
                    >
                      <img
                        src="/assets/icons/coin.svg"
                        height="18"
                        width="18"
                        alt=""
                      />
                      {(user()?.profit || 0)?.toLocaleString(undefined, {
                        minimumFractionDigits: 0,
                        maximumFractionDigits: 0,
                      })}
                    </div>
                    <p className="stat-label">TOTAL PROFIT</p>
                  </div>

                  <div className="stat">
                    <div className="stat-value">
                      <img
                        src="/assets/icons/coin.svg"
                        height="18"
                        width="18"
                        alt=""
                      />
                      {(user()?.gamesWon || 0)?.toLocaleString(undefined, {
                        minimumFractionDigits: 0,
                        maximumFractionDigits: 0,
                      })}
                    </div>
                    <p className="stat-label">GAMES WON</p>
                  </div>

                  <div className="stat">
                    <div className="stat-value">
                      <img
                        src="/assets/icons/coin.svg"
                        height="18"
                        width="18"
                        alt=""
                      />
                      {(user()?.gamesLost || 0)?.toLocaleString(undefined, {
                        minimumFractionDigits: 0,
                        maximumFractionDigits: 0,
                      })}
                    </div>
                    <p className="stat-label">GAMES LOST</p>
                  </div>
                </div>

                <div className="chart-container">
                  <div className="chart-header">
                    <h3>Game History</h3>
                    <div className="chart-legend">
                      <div className="legend-item">
                        <span className="legend-dot won"></span>
                        <span>Won</span>
                      </div>
                      <div className="legend-item">
                        <span className="legend-dot lost"></span>
                        <span>Lost</span>
                      </div>
                    </div>
                  </div>
                  <canvas
                    ref={chartCanvas}
                    width="460"
                    height="200"
                    className="chart-canvas"
                  ></canvas>
                </div>

                <button onClick={() => setOpen(true)} class="tip-button">
                  Tip
                </button>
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
                    backdrop-filter: blur(5px);
                    background: rgba(0, 0, 0, 0.4);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    z-index: 1000;
                }

                .coinflip-overlay {
                    position: fixed;
                    top: 0;
                    left: 0;
                    width: 100%;
                    height: 100%;
                    z-index: 9999;
                }

                .user-container {
                    max-width: 500px;
                    width: 90%;
                    max-height: 85vh;
                    background: #191c25;
                    border: 1px solid #34373e;
                    border-radius: 12px;
                    color: #fff;
                    display: flex;
                    flex-direction: column;
                    box-shadow: 0 20px 40px rgba(0, 0, 0, 0.5);
                    position: relative;
                    animation: bounceIn 0.4s cubic-bezier(0.25, 0.46, 0.45, 0.94);
                    overflow: hidden;
                }

                .user-container::-webkit-scrollbar {
                    display: none;
                }

                .user-header {
                    width: 100%;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    padding: 24px;
                    border-bottom: 1px solid #2a2d38;
                    background: #191c25;
                    position: relative;
                }

                .header-content {
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    gap: 12px;
                }

                .close {
                    position: absolute;
                    top: 16px;
                    right: 16px;
                    background: none;
                    border: none;
                    color: #b8bcc8;
                    cursor: pointer;
                    font-size: 16px;
                    width: 25px;
                    height: 25px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    border-radius: 6px;
                    transition: all 0.2s;
                    font-weight: 300;
                }
                
                .close:hover {
                    background-color: rgba(154, 160, 193, 0.1);
                    color: #ffffff;
                }

                .user-info {
                    display: flex;
                    gap: 16px;
                    align-items: center;
                    justify-content: center;
                }

                .user-details {
                    display: flex;
                    flex-direction: column;
                    gap: 4px;
                }

                .username-row {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                }

                .user-details h2 {
                    color: #ffffff;
                    font-family: "Montserrat", sans-serif;
                    font-size: 20px;
                    font-weight: 600;
                    margin: 0;
                }

                .role {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    color: #737985;
                    font-family: "Montserrat", sans-serif;
                    font-size: 13px;
                    font-weight: 500;
                    margin: 0;
                }

                .role-icon {
                    display: flex;
                    align-items: center;
                    justify-content: center;
                }

                .role-icon svg {
                    width: 14px;
                    height: 14px;
                }

                .role-icon.champion-icon {
                    animation: champion-icon-shimmer 2.5s linear infinite;
                }

                @keyframes champion-icon-shimmer {
                    0%, 100% {
                        color: #ffd700;
                    }
                    50% {
                        color: #fff4a3;
                    }
                }

                .role-badge {
                    font-weight: 600;
                    text-transform: uppercase;
                    letter-spacing: 0.5px;
                }

                .role-badge.diamond-whale {
                    background: linear-gradient(
                        90deg,
                        #a0d8ff,
                        #ffffff,
                        #a0d8ff,
                        #ffffff,
                        #a0d8ff
                    );
                    background-size: 200% 100%;
                    -webkit-background-clip: text;
                    background-clip: text;
                    -webkit-text-fill-color: transparent;
                    animation: diamond-shimmer 2s linear infinite;
                    font-weight: 700;
                }

                @keyframes diamond-shimmer {
                    0% {
                        background-position: 0% 50%;
                    }
                    100% {
                        background-position: 200% 50%;
                    }
                }

                .role-badge.champion {
                    background: linear-gradient(
                        90deg,
                        #ffd700,
                        #fff4a3,
                        #ffd700,
                        #fff4a3,
                        #ffd700,
                        #fff4a3,
                        #fff4a3,
                        #fff4a3,
                        #fff4a3,
                        #ffd700
                    );
                    background-size: 200% 100%;
                    -webkit-background-clip: text;
                    background-clip: text;
                    -webkit-text-fill-color: transparent;
                    animation: champion-shimmer 2.5s linear infinite;
                    font-weight: 700;
                }

                @keyframes champion-shimmer {
                    0% {
                        background-position: 0% 50%;
                    }
                    100% {
                        background-position: 200% 50%;
                    }
                }

                .game-label {
                    width: 100%;
                    padding: 16px 24px;
                    background: #1a1d24;
                    border-bottom: 1px solid #2a2d38;
                    text-align: center;
                }

                .game-label p {
                    color: #b8bcc8;
                    font-family: "Montserrat", sans-serif;
                    font-size: 16px;
                    font-weight: 600;
                    margin: 0;
                    letter-spacing: 0.5px;
                }

                .user-content {
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    gap: 20px;
                    text-align: center;
                    color: #b8bcc8;
                    font-size: 14px;
                    font-weight: 400;
                    padding: 24px;
                    width: 100%;
                    overflow-y: auto;
                    max-height: calc(85vh - 140px);
                }

                .chart-container {
                    width: 100%;
                    max-width: 500px;
                    background: #1f2229;
                    border: 1px solid #2a2d38;
                    border-radius: 8px;
                    padding: 16px;
                    margin-bottom: 4px;
                }

                .chart-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    margin-bottom: 16px;
                }

                .chart-header h3 {
                    color: #ffffff;
                    font-family: "Montserrat", sans-serif;
                    font-size: 14px;
                    font-weight: 600;
                    margin: 0;
                    text-transform: uppercase;
                    letter-spacing: 0.5px;
                }

                .chart-legend {
                    display: flex;
                    gap: 12px;
                    align-items: center;
                }

                .legend-item {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    font-size: 11px;
                    color: #737985;
                    font-family: "Montserrat", sans-serif;
                    font-weight: 500;
                }

                .legend-dot {
                    width: 8px;
                    height: 8px;
                    border-radius: 50%;
                }

                .legend-dot.won {
                    background: #3b82f6;
                }

                .legend-dot.lost {
                    background: #ef4444;
                }

                .chart-canvas {
                    width: 100%;
                    height: auto;
                    border-radius: 4px;
                }
                
                .user-content::-webkit-scrollbar {
                    width: 8px;
                }
                
                .user-content::-webkit-scrollbar-track {
                    background: #1f2229;
                }
                
                .user-content::-webkit-scrollbar-thumb {
                    background: #34373e;
                    border-radius: 4px;
                }
                
                .user-content::-webkit-scrollbar-thumb:hover {
                    background: #404559;
                }

                .stats {
                    display: grid;
                    grid-template-columns: repeat(2, 1fr);
                    gap: 16px;
                    width: 100%;
                    max-width: 500px;
                }

                .stat {
                    display: flex;
                    align-items: flex-start;
                    justify-content: center;
                    flex-direction: column;
                    gap: 8px;
                    min-height: 85px;
                    border-radius: 8px;
                    background: #1f2229;
                    border: 1px solid #2a2d38;
                    padding: 16px;
                }

                .stat-value {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    color: #ffffff;
                    font-family: "Montserrat", sans-serif;
                    font-size: 18px;
                    font-weight: 600;
                }

                .stat-value.negative {
                    color: #ef4444;
                }

                .stat-value.positive {
                    color: #22c55e;
                }

                .stat-value img {
                    flex-shrink: 0;
                }

                .stat-label {
                    color: #737985;
                    font-family: "Montserrat", sans-serif;
                    font-size: 12px;
                    font-weight: 600;
                    margin: 0;
                    text-transform: uppercase;
                    letter-spacing: 0.5px;
                }

                .tip-wrapper {
                    width: 100%;
                    max-width: 570px;
                    min-height: 50px;
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    border-radius: 8px;
                    border: 1px solid #2a2d38;
                    background: #1f2229;
                    padding: 14px;
                }

                .input-wrapper {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    flex: 1;
                }

                .input-label {
                    padding: 0 12px;
                    height: 28px;
                    color: #737985;
                    font-size: 12px;
                    font-weight: 600;
                    line-height: 28px;
                    border-radius: 4px;
                    background: rgba(115, 121, 133, 0.15);
                }

                .tip-button {
                    width: 100%;
                    max-width: 500px;
                    height: 48px;
                    background: #22c55e;
                    border: none;
                    border-radius: 8px;
                    color: #ffffff;
                    font-family: "Montserrat", sans-serif;
                    font-weight: 600;
                    font-size: 15px;
                    cursor: pointer;
                    transition: all 0.2s;
                    text-transform: capitalize;
                }
                
                .tip-button:hover {
                    transform: translateY(-2px);
                    background: #16a34a;
                }   font-size: 13px;
                    cursor: pointer;
                    transition: all 0.2s;
                }

                .tip {
                    width: 80px;
                    height: 32px;
                    font-size: 13px;
                    margin-right: 0;
                }

                @keyframes bounceIn {
                    0% {
                        transform: scale(0.5);
                        opacity: 0;
                    }
                    60% {
                        transform: scale(1.02);
                        opacity: 1;
                    }
                    80% {
                        transform: scale(0.98);
                    }
                    100% {
                        transform: scale(1);
                        opacity: 1;
                    }
                }

                @media only screen and (max-width: 600px) {
                    .tip-wrapper {
                        flex-direction: column;
                @media only screen and (max-width: 600px) {
                    .tip-wrapper {
                        flex-direction: column;
                    }

                    .tip-wrapper input {
                        text-align: center;
                    }

                    .coin {
                        display: none;
                    }

                    .stats {
                        grid-template-columns: 1fr;
                    }
                    
                    .user-container {
                        width: 95%;
                        max-height: 90vh;
                    }

                    .user-info {
                        flex-direction: column;
                        text-align: center;
                    }

                    .chart-header {
                        flex-direction: column;
                        gap: 12px;
                        align-items: flex-start;
                    }

                    .chart-legend {
                        width: 100%;
                        justify-content: space-around;
                    }

                    .tip-button {
                        height: 56px;
                        font-size: 17px;
                        font-weight: 700;
                    }
                }
            `}</style>
    </>
  );
}

export default UserModal;
