(() => {
  if (window.__adtUnlock) return;
  window.__adtUnlock = true;
  const W = window;

  const nativeFn = W.Function;
  const nativeToString = nativeFn.prototype.toString;
  const source = f => { try { return nativeToString.call(f); } catch { return ""; } };
  const TRAP = "(^|[;{}()\\s])debugger(?=\\s*(?:;|\\}|$))";
  const trapAll = new RegExp(TRAP, "gm"), trapOne = new RegExp(TRAP, "m");
  const strip = s => typeof s === "string" ? s.replace(trapAll, "$1void 0") : s;

  const FakeFunction = function (...a) {
    if (a.length) a[a.length - 1] = strip(a[a.length - 1]);
    return new.target ? Reflect.construct(nativeFn, a, new.target) : nativeFn(...a);
  };
  FakeFunction.prototype = nativeFn.prototype;
  try { Object.defineProperty(nativeFn.prototype, "constructor", { value: FakeFunction, writable: true, configurable: true }); } catch { }
  W.Function = FakeFunction;
  for (const n of ["setInterval", "setTimeout"]) {
    const orig = W[n];
    W[n] = function (fn, ...rest) {
      if (typeof fn === "string") fn = strip(fn);
      else if (typeof fn === "function" && trapOne.test(source(fn))) fn = () => { };
      return orig.call(this, fn, ...rest);
    };
  }

  const BLOCKER = /^(?:function\w*)?\(?\w*\)?(?:=>)?\{?(?:return|void0|false|!1|;|,|\w+\.(?:preventDefault|stopPropagation|stopImmediatePropagation)\(\)|\w+\.returnValue=(?=false|!1)|alert\([^()]*\))+\}?$/;
  const isBlocker = f => {
    const s = source(f);
    if (s.length > 400) return false;
    const c = s.replace(/\s+/g, "");
    return /preventDefault|false|!1/.test(c) && BLOCKER.test(c);
  };
  const BLOCKED = ["contextmenu", "selectstart", "copy", "cut", "dragstart"];
  const roots = () => [W, document, document.documentElement, document.body];
  const nativeAdd = EventTarget.prototype.addEventListener;
  const fakeAdd = function (type, fn) {
    if (BLOCKED.includes(type) && typeof fn === "function" && roots().includes(this) && isBlocker(fn)) return;
    return nativeAdd.apply(this, arguments);
  };
  EventTarget.prototype.addEventListener = fakeAdd;
  for (const t of BLOCKED) nativeAdd.call(W, t, e => {
    if (t === "contextmenu" && e.shiftKey) { e.stopImmediatePropagation(); return; }
    for (const o of roots()) if (o && typeof o["on" + t] === "function" && isBlocker(o["on" + t])) o["on" + t] = null;
  }, true);

  const editable = e => { const t = e.composedPath()[0]; return !!t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName || "")); };
  const isDevKey = e => {
    const k = String(e.key).toLowerCase(), mod = e.ctrlKey || e.metaKey;
    return k === "f12" || (mod && (e.shiftKey || e.altKey) && /^[ijc]$/.test(k)) || (mod && !e.shiftKey && k === "u" && !editable(e));
  };
  for (const t of ["keydown", "keyup", "keypress"]) nativeAdd.call(W, t, e => { if (isDevKey(e)) e.stopImmediatePropagation(); }, true);

  const css = document.createElement("style");
  css.textContent = "*{user-select:text!important;-webkit-user-select:text!important}";
  const allowSelect = () => { if (!css.isConnected && document.body && getComputedStyle(document.body).userSelect === "none") (document.head || document.documentElement).appendChild(css); };
  nativeAdd.call(document, "DOMContentLoaded", allowSelect);
  nativeAdd.call(W, "load", allowSelect);

  try {
    Object.defineProperty(W, "outerWidth", { get: () => W.innerWidth, configurable: true });
    Object.defineProperty(W, "outerHeight", { get: () => W.innerHeight + 80, configurable: true });
  } catch { }

  const con = W.console;
  con.clear = () => { };
  const own = (x, k) => Object.getOwnPropertyDescriptor(x, k);
  const isTrap = x => {
    if (!x || (typeof x !== "object" && typeof x !== "function")) return false;
    try { return (x instanceof W.Element && !!own(x, "id")?.get) || ((typeof x === "function" || x instanceof RegExp || x instanceof Date) && !!own(x, "toString")); } catch { return false; }
  };
  for (const m of ["log", "debug", "info", "warn", "error", "dir", "table", "trace"]) {
    const orig = con[m];
    if (typeof orig !== "function") continue;
    con[m] = function (...a) {
      const safe = a.filter(x => !isTrap(x));
      if (safe.length || !a.length) return orig.apply(this, safe);
    };
  }

  try {
    if (W.top === W && W.navigation) nativeAdd.call(W.navigation, "navigate", e => {
      if (e.cancelable && /^about:blank/i.test(e.destination.url) && !/^about:/i.test(location.href)) e.preventDefault();
    });
  } catch { }

  const fakes = new Map([[W.Function, "Function"], [W.setInterval, "setInterval"], [W.setTimeout, "setTimeout"], [con.clear, "clear"], [fakeAdd, "addEventListener"]]);
  nativeFn.prototype.toString = function () {
    if (fakes.has(this)) return "function " + fakes.get(this) + "() { [native code] }";
    return nativeToString.call(this);
  };
  fakes.set(nativeFn.prototype.toString, "toString");
})();
