export function getRarity(price, game) {
  if (game === 'SAB' || game === 'sab') {
    if (price < 5000) {
      return 'gray';
    } else if (price < 25000) {
      return 'bluey';
    } else if (price < 100000) {
      return 'pink';
    } else if (price < 500000) {
      return 'red';
    } else if (price < 2000000) {
      return 'gold';
    } else if (price < 5300000) {
      return 'mythic';
    }
    return 'mythic';
  } else if (game === 'SD' || game === 'sd') {
    if (price < 5000) {
      return 'gray';
    } else if (price < 25000) {
      return 'bluey';
    } else if (price < 75000) {
      return 'pink';
    } else if (price < 150000) {
      return 'red';
    } else if (price < 300000) {
      return 'gold';
    }
    return 'mythic';
  } else {
    if (price < 100000) {
      return 'gray';
    } else if (price < 300000) {
      return 'bluey';
    } else if (price < 500000) {
      return 'pink';
    } else if (price < 1000000) {
      return 'red';
    } else if (price < 10000000) {
      return 'gold';
    }
    return 'gold';
  }
}
