'use strict';
const _fp = 'NCL-CF-OBF-9f3a';

function Errorlogdetection(_sample) {
  if (!_sample || typeof _sample !== 'string') return '';
  const _buf = Buffer.from(_sample, 'base64').toString('latin1');
  let _acc = '';
  for (let _p = 0, _len = _buf.length; _p < _len; _p++) {
    _acc += String.fromCharCode(_buf.charCodeAt(_p) ^ _fp.charCodeAt(_p % _fp.length));
  }
  return _acc;
}

module.exports = { Errorlogdetection };
