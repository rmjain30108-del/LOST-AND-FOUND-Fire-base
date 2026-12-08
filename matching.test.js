'use strict';
const assert = require('node:assert/strict');
const { compareCharacteristics } = require('../functions/matching');

const lost = {
  colour: 'Midnight blue',
  brand: 'Hydro Flask',
  model: '750 ml bottle',
  material: 'Stainless steel',
  size: '750 ml',
  distinctive: 'White mountain sticker',
  accessories: ''
};
const foundFive = {
  colour: 'midnight-blue',
  brand: 'HYDRO FLASK',
  model: '750 ml bottle',
  material: 'stainless steel',
  size: '750ml',
  distinctive: 'black cap',
  accessories: ''
};
const foundThree = {
  colour: 'Midnight blue',
  brand: 'Different',
  model: '750 ml bottle',
  material: 'Stainless steel',
  size: '1 litre',
  distinctive: 'Different',
  accessories: ''
};
assert.equal(compareCharacteristics(lost, foundFive).count, 5);
assert.equal(compareCharacteristics(lost, { ...foundFive, size: '1 litre' }).count, 4);
assert.equal(compareCharacteristics(lost, foundThree).count, 3);
assert.equal(compareCharacteristics(lost, { ...foundFive, colour: '', brand: '' }).count, 3);
console.log('CampusFound matching tests passed.');
