function Switch(props) {
  function colorScheme() {
    if (props?.ultradark) return 'ultra';
    if (props?.dark) return 'dark';
    return '';
  }

  return (
    <>
      <div
        class={'switch ' + (props.active ? 'active ' : '') + colorScheme()}
        onClick={() => props.toggle()}
      >
        <div class="dot" />
      </div>

      <style jsx>{`
        .switch {
          width: 31px;
          height: 11px;

          border-radius: 3px;
          background: #2a2d38;

          display: flex;
          align-items: center;

          cursor: pointer;
          position: relative;
        }

        .dark {
          background: #2a2d38;
        }

        .ultra {
          background: #2a2d38;
        }

        .dark.active,
        .ultra.active {
          background: rgba(5, 180, 39, 0.25);
        }

        .dark.active .dot,
        .ultra.active .dot {
          background: #05b427;
        }

        .dot {
          width: 17px;
          height: 17px;

          border-radius: 3px;
          background: #7e8495;

          position: absolute;
          transition: left 0.3s;
          left: 0;
        }

        .switch.active .dot {
          left: 50%;
        }
      `}</style>
    </>
  );
}

export default Switch;
