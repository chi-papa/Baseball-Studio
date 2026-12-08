(() => {
  'use strict';

  const { FORBIDDEN_KEYS, isObj, safeClone } = window.BMK;

  function createKernel(seed) {
    const SNAPSHOT_VERSION = 3;
    const handlers = new Map();
    const errorHandlers = [];
    const queue = [];
    const plugins = new Map();
    const slices = Object.create(null);
    const validators = Object.create(null);
    let head = 0;
    let draining = false;
    let s = seed >>> 0;

    const rng = () => {
      s |= 0; s = (s + 0x6D2B79F5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };

    const k = {
      rng,
      on(type, fn) {
        if (!handlers.has(type)) handlers.set(type, []);
        handlers.get(type).push(fn);
      },
      onError(fn) {
        errorHandlers.push(fn);
      },
      emit(type, payload = {}) {
        queue.push({ type, payload });
        if (draining) return;
        draining = true;
        let currentEv = null;
        try {
          const any = handlers.get('*');
          while (head < queue.length) {
            currentEv = queue[head++];
            if (any) for (let i = 0; i < any.length; i++) any[i](currentEv);
            const list = handlers.get(currentEv.type);
            if (list) for (let i = 0; i < list.length; i++) list[i](currentEv.payload, currentEv);
          }
        } catch (err) {
          const dropped = queue.length - head;
          for (let i = 0; i < errorHandlers.length; i++) {
            try { errorHandlers[i]({ error: err, event: currentEv, dropped }); } catch {}
          }
          throw err;
        } finally {
          queue.length = 0;
          head = 0;
          draining = false;
        }
      },
      slice(name, init, validate) {
        if (FORBIDDEN_KEYS.has(name)) throw new Error(`不正なスライス名: ${name}`);
        slices[name] = init;
        if (typeof validate === 'function') validators[name] = validate;
        return init;
      },
      get(name) { return slices[name]; },
      snapshot() {
        const copy = {};
        for (const name of Object.keys(slices)) {
          copy[name] = safeClone(slices[name]);
        }
        return { v: SNAPSHOT_VERSION, rng: s, slices: copy };
      },
      restore(snap) {
        if (!isObj(snap)) throw new Error('不正なスナップショット形式です');
        if (snap.v !== SNAPSHOT_VERSION) throw new Error(`非対応のセーブバージョンです (v=${snap.v})`);
        if (typeof snap.rng !== 'number' || !Number.isFinite(snap.rng)) {
          throw new Error('不正なスナップショット（rng）');
        }
        if (!isObj(snap.slices)) throw new Error('不正なスナップショット（slices）');

        const registered = Object.keys(slices);
        for (const name of Object.keys(snap.slices)) {
          if (!Object.prototype.hasOwnProperty.call(slices, name)) {
            throw new Error(`未知のスライスが含まれています: ${name}`);
          }
        }

        const staged = Object.create(null);
        for (const name of registered) {
          if (!Object.prototype.hasOwnProperty.call(snap.slices, name)) {
            throw new Error(`必須スライスが不足しています: ${name}`);
          }
          const target = slices[name];
          const clean = safeClone(snap.slices[name]);
          if (Array.isArray(target)) {
            if (!Array.isArray(clean)) throw new Error(`スライス型不一致: ${name}`);
          } else if (isObj(target)) {
            if (!isObj(clean)) throw new Error(`スライス型不一致: ${name}`);
          }
          if (validators[name] && !validators[name](clean, snap.slices)) {
            throw new Error(`スライス構造が不正です: ${name}`);
          }
          staged[name] = clean;
        }

        s = snap.rng >>> 0;
        for (const name of registered) {
          const target = slices[name];
          const clean = staged[name];
          if (Array.isArray(target)) {
            target.splice(0, target.length, ...clean);
          } else {
            for (const key of Object.keys(target)) delete target[key];
            for (const key of Object.keys(clean)) {
              if (!FORBIDDEN_KEYS.has(key)) target[key] = clean[key];
            }
          }
        }
        k.emit('STATE_RESTORED');
      },
      use(plugin) { plugins.set(plugin.name, plugin); return k; },
      boot() {
        for (const p of plugins.values()) {
          for (const dep of p.requires || []) {
            if (!plugins.has(dep)) throw new Error(`${p.name} は ${dep} が必要です`);
          }
        }
        for (const p of plugins.values()) p.init(k);
        k.emit('KERNEL_READY');
      },
    };
    return k;
  }

  window.BMK.createKernel = createKernel;
})();
