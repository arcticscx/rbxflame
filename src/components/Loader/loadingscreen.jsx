function LoadingScreen(props) {
  return (
    <>
      <div className="loader-container">
        <div className="loader-wrapper">
          <div className="spinner"></div>
          <div className="logo-center"></div>
        </div>

        <style jsx>{`
          .loader-container {
            height: 100vh;
            width: 100vw;
            display: flex;
            align-items: center;
            justify-content: center;
            background: #15161b;
            position: relative;
            overflow: hidden;
          }

          .loader-wrapper {
            position: relative;
            width: 167px;
            height: 167px;
          }

          @keyframes spin {
            0% {
              transform: rotate(0deg);
            }
            100% {
              transform: rotate(360deg);
            }
          }

          .spinner {
            border-radius: 50%;
            border: 3px solid #2c303b;
            border-top-color: #f05b1a;
            width: 200px;
            height: 200px;
            animation: spin 1s linear infinite;
            position: absolute;
            left: 0.5px;
            right: 0;
            top: 0;
            bottom: 0;
            margin: auto;
          }

          .logo-center {
            background-image: url(/assets/logo/small.png);
            background-size: 100px 100px;
            background-position: center center;
            background-repeat: no-repeat;
            border-radius: 100px;
            height: 200px;
            width: 200px;
            position: absolute;
            left: 58%;
            top: 50%;
            transform: translate(-50%, -50%);
            z-index: 2001;
          }
        `}</style>
      </div>
    </>
  );
}

export default LoadingScreen;
