export const levels = Object.entries({
  1: 0,
  2: 10000,
  3: 35000,
  4: 80000,
  5: 150000,
  6: 250000,
  7: 385000,
  8: 560000,
  9: 780000,
  10: 1050000,
  11: 1375000,
  12: 1760000,
  13: 2210000,
  14: 2730000,
  15: 3325000,
  16: 4000000,
  17: 4760000,
  18: 5610000,
  19: 6555000,
  20: 7600000,
  21: 8750000,
  22: 10010000,
  23: 11385000,
  24: 12880000,
  25: 14500000,
  26: 16250000,
  27: 18135000,
  28: 20160000,
  29: 22330000,
  30: 24650000,
  31: 27125000,
  32: 29760000,
  33: 32560000,
  34: 35530000,
  35: 38675000,
  36: 42000000,
  37: 45510000,
  38: 49210000,
  39: 53105000,
  40: 57200000,
  41: 61500000,
  42: 66010000,
  43: 70735000,
  44: 75680000,
  45: 80850000,
  46: 86250000,
  47: 91885000,
  48: 97760000,
  49: 103880000,
  50: 110250000,
  51: 116875000,
  52: 123760000,
  53: 130910000,
  54: 138330000,
  55: 146025000,
  56: 154000000,
  57: 162260000,
  58: 170810000,
  59: 179655000,
  60: 188800000,
  61: 198250000,
  62: 208010000,
  63: 218085000,
  64: 228480000,
  65: 239200000,
  66: 250250000,
  67: 261635000,
  68: 273360000,
  69: 285430000,
  70: 297850000,
  71: 310625000,
  72: 323760000,
  73: 337260000,
  74: 351130000,
  75: 365375000,
  76: 380000000,
  77: 395010000,
  78: 410410000,
  79: 426205000,
  80: 442400000,
  81: 459000000,
  82: 476010000,
  83: 493435000,
  84: 511280000,
  85: 529550000,
  86: 548250000,
  87: 567385000,
  88: 586960000,
  89: 606980000,
  90: 627450000,
  91: 648375000,
  92: 669760000,
  93: 691610000,
  94: 713930000,
  95: 736725000,
  96: 760000000,
  97: 783760000,
  98: 808010000,
  99: 832755000,
  100: 900000000,
  101: 100000000000000000000000,
}).sort((a, b) => a[1] - b[1]);

export function levelToXP(level) {
  let entry = levels.find((lvl) => +lvl[0] === level);
  return entry ? entry[1] : 0;
}

export function progressToNextLevel(xp) {
  if (typeof xp !== 'number') return 0;

  let prevRequired = xpForLevel(xp);
  let xpRequired = getUserNextLevel(xp);
  if (xpRequired === 0 || xpRequired === prevRequired) return 0;
  return ((xpRequired - xp) / (xpRequired - prevRequired)) * 100;
}

export function getUserNextLevel(xp) {
  if (typeof xp !== 'number') return 0;

  for (let i = 0; i < levels.length; i++) {
    const [level, xpRequired] = levels[i];
    if (xp < xpRequired) {
      return xpRequired;
    }
  }
  return 0;
}

export function xpForLevel(xp) {
  if (typeof xp !== 'number') return xp;

  let currentLevelXP = 0;
  for (let i = 0; i < levels.length; i++) {
    const [level, xpRequired] = levels[i];
    if (xp >= xpRequired) {
      currentLevelXP = xpRequired;
    } else {
      break;
    }
  }
  return currentLevelXP;
}

export function getUserLevel(xp) {
  if (typeof xp !== 'number') return xp;
  if (xp >= 900000000) {
    return 100;
  }

  let currentLevel = 1;
  for (let i = 0; i < levels.length; i++) {
    const [level, xpRequired] = levels[i];
    if (xp >= xpRequired) {
      currentLevel = +level;
    } else {
      break;
    }
  }
  return currentLevel;
}
