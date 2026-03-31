function NumberPrefix(props) {
  return (
    <>
      {props?.amount >= 0 ? (
        <p class="won">PROFIT</p>
      ) : (
        <p class="loss">LOSS</p>
      )}

      <style jsx>{`
        .won {
          width: 50px;
          height: 20px;
          text-align: center;
          line-height: 17px;
          background: transparent;
          color: #00db65;
          font-weight: 600;
          margin-right: 5px;
        }

        .loss {
          width: 50px;
          height: 20px;
          text-align: center;
          line-height: 17px;
          background: transparent;
          color: #e85959;
          font-weight: 600;
          margin-right: 2px;
        }
      `}</style>
    </>
  );
}

export default NumberPrefix;
