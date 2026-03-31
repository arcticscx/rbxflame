function CaseSwitch(props) {
  function colorScheme() {
    if (props?.ultradark) return 'ultra';
    if (props?.dark) return 'dark';
    return '';
  }

  return (
    <>
      <div
        class={'case-switch ' + (props.active ? 'active ' : '') + colorScheme()}
        onClick={() => props.toggle()}>
        <div class="dot" />
      </div>

      <style jsx>{`
        .case-switch {
          width: 29px;
          height: 15.88px;

          border-radius: 61px;
          background: rgba(252, 177, 30, 0.3);

          display: flex;
          align-items: center;

          cursor: pointer;
          position: relative;
          margin-top: 2px;
        }

        .dark {
          background: #2b284e;
        }

        .ultra {
          background: #1e1b3a;
        }

        .dark.active,
        .ultra.active {
          background: rgba(89, 232, 120, 0.25);
        }

        .dark.active .dot,
        .ultra.active .dot {
          background: #59e878;
        }

        .dot {
          width: 13.12px;
          height: 13.12px;

          border-radius: 61px;
          background: #fcb11e;
          z-index: 2;

          position: absolute;
          transition: left 0.3s;
          left: 0;
        }

        .case-switch.active .dot {
          left: 50%;
        }
      `}</style>
    </>
  );
}

export default CaseSwitch;
