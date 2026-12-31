/* Four corner delis: food, sweets, smokes and a register that can be emptied at gunpoint. */
export const DELIS = [
  { name: 'Ave U Deli', sign: 'AVE U DELI · GROCERY', x: 96, z: 73, clerk: 'Moe', color: '#ffd23f' },
  { name: 'Lakeside Deli', sign: 'LAKESIDE DELI & BAIT', x: -95, z: -35, clerk: 'Ziggy', color: '#7fe3ff' },
  { name: 'South Side Deli', sign: 'SOUTH SIDE DELI', x: -90, z: 70, clerk: 'Rocco', color: '#8dffb0' },
  { name: 'Last Stop Deli', sign: 'LAST STOP DELI · HOT FOOD', x: 324, z: 42, clerk: 'Vern', color: '#ff9ce0' },
];
export const inDeli = (x, z) => DELIS.some((d) => x > d.x - 7 && x < d.x + 7 && z > d.z - 11 && z < d.z + 4);
