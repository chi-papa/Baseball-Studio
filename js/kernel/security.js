(() => {
  'use strict';

  const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
  const MAX_CLONE_DEPTH = 32;
  const MAX_ARRAY_LEN = 10000;
  const MAX_OBJECT_KEYS = 500;

  const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
  const isNonNegInt = (v) => Number.isInteger(v) && v >= 0;
  const isIntIn = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;
  const isFiniteNumIn = (v, min, max) => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;

  function safeClone(val, depth = 0, seen = new WeakSet()) {
    if (depth > MAX_CLONE_DEPTH) throw new Error('データのネストが深すぎます');
    if (val === null) return null;
    const t = typeof val;
    if (t === 'boolean' || t === 'string') return val;
    if (t === 'number') {
      if (!Number.isFinite(val)) throw new Error('不正な数値（NaN/Infinity）が含まれています');
      return val;
    }
    if (t !== 'object') throw new Error(`非対応のデータ型です: ${t}`);
    if (seen.has(val)) throw new Error('循環参照が検出されました');
    seen.add(val);

    if (Array.isArray(val)) {
      if (val.length > MAX_ARRAY_LEN) throw new Error('配列要素数が上限を超えています');
      const arr = new Array(val.length);
      for (let i = 0; i < val.length; i++) {
        arr[i] = safeClone(val[i], depth + 1, seen);
      }
      seen.delete(val);
      return arr;
    }

    const keys = Object.keys(val);
    if (keys.length > MAX_OBJECT_KEYS) throw new Error('オブジェクトのキー数が上限を超えています');
    const out = {};
    for (let i = 0; i < keys.length; i++) {
      const key = keys[i];
      if (FORBIDDEN_KEYS.has(key)) continue;
      out[key] = safeClone(val[key], depth + 1, seen);
    }
    seen.delete(val);
    return out;
  }

  window.BMK = window.BMK || {};
  Object.assign(window.BMK, {
    FORBIDDEN_KEYS,
    MAX_CLONE_DEPTH,
    MAX_ARRAY_LEN,
    MAX_OBJECT_KEYS,
    isObj,
    isNonNegInt,
    isIntIn,
    isFiniteNumIn,
    safeClone,
  });
})();
