import Tooltip from '@corvu/tooltip';
import { createSignal } from 'solid-js';

function StyledTooltip({ content, children }) {
  const [tooltipVisible, setTooltipVisible] = createSignal(false);

  const handleMouseEnter = () => {
    setTooltipVisible(true);
  };

  const handleMouseLeave = () => {
    setTooltipVisible(false);
  };

  return (
    <Tooltip
      placement="false"
      floatingOptions={{
        autoPlacement: true,
        shift: false,
        offset: -100,
      }}>
      <Tooltip.Anchor>
        <Tooltip.Trigger
          as="span"
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}>
          <div class="tooltip-trigger">{children}</div>
        </Tooltip.Trigger>
      </Tooltip.Anchor>
      <Tooltip.Portal>
        <Tooltip.Content
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}>
          <div
            class={`tooltip-style ${tooltipVisible() ? 'tooltip-active' : ''}`}>
            <p>{content}</p>
          </div>
        </Tooltip.Content>
      </Tooltip.Portal>
      <style jsx>{`
        .tooltip-trigger {
          display: inline-flex;
          cursor: pointer;
          padding: 10px;
          transition: background 0.3s;
        }

        .tooltip-style {
          background-color: #191c25;
          color: #fff;
          padding: 10px 15px;
          border-radius: 5px;
          font-size: 14px;
          position: relative;
          opacity: 0;
          transform: scale(0.8);
          transition: opacity 0.1s ease-in-out, transform 0.1s ease-in-out;
          z-index: 1000;
        }

        .tooltip-active {
          opacity: 1;
          transform: scale(1);
          animation: popIn 0.1s ease forwards;
        }

        @keyframes popIn {
          0% {
            opacity: 0;
            transform: scale(0.2);
          }
          100% {
            opacity: 1;
            transform: scale(1);
          }
        }
      `}</style>
    </Tooltip>
  );
}

export default StyledTooltip;
