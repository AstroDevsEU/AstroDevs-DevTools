(() => {
  if (window.__adtUnlock) return;
  window.__adtUnlock = true;
  const W = window;

  const strip = s => typeof s === "string" ? s.replace(/\bdebugger\b\s*;?/g, "") : s;
  const nativeFn = W.Function;
  const FakeFunction = function (...a) { if (a.length) a[a.length - 1] = strip(a[a.length - 1]); return nativeFn.apply(this, a); };
  FakeFunction.prototype = nativeFn.prototype;
  try { Object.defineProperty(nativeFn.prototype, "constructor", { value: FakeFunction, writable: true, configurable: true }); } catch { }
  W.Function = FakeFunction;
  const nativeEval = W.eval;
  W.eval = function (s) { return nativeEval.call(this, strip(s)); };
  for (const n of ["setInterval", "setTimeout"]) {
    const orig = W[n];
    W[n] = function (fn, ...rest) {
      if (typeof fn === "string") fn = strip(fn);
      else if (typeof fn === "function" && /\bdebugger\b/.test(nativeFn.prototype.toString.call(fn))) fn = () => { };
      return orig.call(this, fn, ...rest);
    };
  }

  const isDevKey = e => e.key === "F12" ||
    ((e.ctrlKey || e.metaKey) && e.shiftKey && /^[ijc]$/i.test(e.key)) ||
    ((e.ctrlKey || e.metaKey) && /^[us]$/i.test(e.key));
  const guard = e => {
    if (e.type.startsWith("key") && !isDevKey(e)) return;
    e.stopImmediatePropagation();
  };
  for (const t of ["keydown", "keyup", "keypress", "contextmenu", "selectstart", "copy", "cut", "dragstart"])
    W.addEventListener(t, guard, true);
  const css = document.createElement("style");
  css.textContent = "*{user-select:text!important;-webkit-user-select:text!important}";
  const addCss = () => (document.head || document.documentElement).appendChild(css);
  document.documentElement ? addCss() : document.addEventListener("DOMContentLoaded", addCss);
  for (const p of ["oncontextmenu", "onselectstart", "oncopy", "onkeydown"]) {
    for (const o of [W, Document.prototype, HTMLElement.prototype]) {
      try { Object.defineProperty(o, p, { get: () => null, set: () => { }, configurable: true }); } catch { }
    }
  }

  try {
    Object.defineProperty(W, "outerWidth", { get: () => W.innerWidth, configurable: true });
    Object.defineProperty(W, "outerHeight", { get: () => W.innerHeight + 80, configurable: true });
  } catch { }

  const con = W.console;
  con.clear = () => { };
  for (const m of ["log", "debug", "info", "warn", "error", "dir", "table", "trace"]) {
    const orig = con[m];
    if (typeof orig !== "function") continue;
    con[m] = function (...a) {
      const safe = a.filter(x => !(x && (typeof x === "object" || typeof x === "function") &&
        (Object.getOwnPropertyDescriptor(x, "id")?.get || x instanceof RegExp || x instanceof W.Element || Object.getOwnPropertyDescriptor(x, "toString"))));
      if (safe.length) return orig.apply(this, safe);
    };
  }

  W.close = () => { };
  const lp = W.Location && W.Location.prototype;
  try {
    const rep = lp.replace, asg = lp.assign;
    lp.replace = function (u) { if (/^about:blank/i.test(String(u))) return; return rep.call(this, u); };
    lp.assign = function (u) { if (/^about:blank/i.test(String(u))) return; return asg.call(this, u); };
  } catch { }

  const fakes = new Map([[W.Function, "Function"], [W.eval, "eval"], [W.setInterval, "setInterval"], [W.setTimeout, "setTimeout"], [con.clear, "clear"], [W.close, "close"]]);
  const ts = nativeFn.prototype.toString;
  nativeFn.prototype.toString = function () {
    if (fakes.has(this)) return "function " + fakes.get(this) + "() { [native code] }";
    return ts.call(this);
  };
  fakes.set(nativeFn.prototype.toString, "toString");
})();
