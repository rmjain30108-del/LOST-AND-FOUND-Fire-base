'use strict';

const CHARACTERISTIC_KEYS = [
  'colour', 'brand', 'model', 'material', 'size', 'distinctive', 'accessories'
];

function normalise(value) {
  return String(value || '')
    .toLocaleLowerCase('en-IN')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '');
}

function compareCharacteristics(lost, found) {
  const left = lost || {};
  const right = found || {};
  const matchedKeys = CHARACTERISTIC_KEYS.filter((key) => {
    const a = normalise(left[key]);
    const b = normalise(right[key]);
    return Boolean(a && b && a === b);
  });
  return { count: matchedKeys.length, matchedKeys };
}

module.exports = { CHARACTERISTIC_KEYS, normalise, compareCharacteristics };
