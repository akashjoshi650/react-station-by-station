{
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const J = (o) => esc(JSON.stringify(o, null, 2));
const frame = (el, title, sub, inner) => {
  el.innerHTML = `<p class="demo-h">Live demo: ${esc(title)}</p><p class="demo-sub">${sub}</p>${inner}`;
};
const $ = (el, s) => el.querySelector(s);
const addLog = (box, tag, text) => {
  const d = document.createElement("div");
  d.innerHTML = `<span class="tag t-${tag}">${tag}</span>${text}`;
  box.prepend(d);
};
const flash = (node) => {
  node.classList.remove("flash");
  void node.offsetWidth;
  node.classList.add("flash");
  setTimeout(() => node.classList.remove("flash"), 450);
};
const money = (n) => "$" + Number(n).toLocaleString("en-US");

window.Demos = {
  /* ---------- useState counter vs a normal variable ---------- */
  counter(el) {
    let count = 0, renders = 1, plain = 0;
    frame(el, "state vs a normal variable", "The left button uses <code>useState</code>. The right one changes a normal <code>let</code> variable. Watch the render log.", `
      <div class="row"><button class="dbtn pri" data-a="state"></button><button class="dbtn" data-a="plain">Normal variable: +1</button><button class="dbtn" data-a="reset">Reset</button></div>
      <div class="panes"><div class="pane"><h4>On screen</h4><div class="big" data-v></div><small data-p style="color:var(--muted)"></small></div>
      <div class="pane"><h4>What React did</h4><div class="log" data-log></div></div></div>`);
    const log = $(el, "[data-log]");
    const paint = () => {
      $(el, '[data-a="state"]').textContent = `setCount(count + 1)`;
      $(el, "[data-v]").textContent = count;
      $(el, "[data-p]").textContent = `the normal variable is secretly ${plain}, but the screen never shows it`;
    };
    addLog(log, "render", `render #1: count = 0`);
    el.addEventListener("click", (e) => {
      const a = e.target.closest("button")?.dataset.a;
      if (a === "state") { count++; renders++; addLog(log, "render", `setCount(${count}) → re-render #${renders}: count = ${count}`); }
      if (a === "plain") { plain++; addLog(log, "skip", `variable changed to ${plain}; no re-render, screen unchanged`); }
      if (a === "reset") { count = 0; plain = 0; renders++; addLog(log, "render", `setCount(0) → re-render #${renders}`); }
      paint();
    });
    paint();
  },

  /* ---------- stale snapshot vs callback form ---------- */
  stale(el) {
    let count = 0;
    frame(el, "snapshot vs callback", "Both buttons try to add 3 by calling the setter three times in one click.", `
      <div class="row"><button class="dbtn" data-a="value">setCount(count + 1) ×3</button><button class="dbtn pri" data-a="fn">setCount(c => c + 1) ×3</button><button class="dbtn" data-a="reset">Reset</button></div>
      <div class="panes"><div class="pane"><h4>count</h4><div class="big" data-v>0</div></div><div class="pane"><h4>Step by step</h4><div class="log" data-log></div></div></div>`);
    const log = $(el, "[data-log]");
    el.addEventListener("click", (e) => {
      const a = e.target.closest("button")?.dataset.a;
      if (!a) return;
      if (a === "value") {
        const snap = count;
        addLog(log, "render", `this render's snapshot: count = ${snap}. Queued: set ${snap + 1}, set ${snap + 1}, set ${snap + 1} → result <b>${snap + 1}</b>`);
        count = snap + 1;
      }
      if (a === "fn") {
        const s = count;
        addLog(log, "render", `queued: ${s}→${s + 1}, ${s + 1}→${s + 2}, ${s + 2}→${s + 3} → result <b>${s + 3}</b>`);
        count = s + 3;
      }
      if (a === "reset") { count = 0; log.innerHTML = ""; }
      $(el, "[data-v]").textContent = count;
    });
  },

  /* ---------- useEffect timeline ---------- */
  effect(el) {
    const titles = ["Inception", "Interstellar", "Dune"];
    let mounted = false, ti = 0, current = null, mode = "title";
    frame(el, "when effects run", "A pretend <code>&lt;MovieDetails title={title} /&gt;</code> with an effect that sets the tab title. Choose a dependency array, then click.", `
      <div class="row"><label>Dependency array:
        <select data-mode class="dbtn" style="margin-left:6px"><option value="title">[title]</option><option value="none">[]</option><option value="every">no array</option></select></label></div>
      <div class="row"><button class="dbtn pri" data-a="mount">Mount</button><button class="dbtn" data-a="change">Change title</button><button class="dbtn" data-a="same">Re-render, same title</button><button class="dbtn" data-a="unmount">Unmount</button><button class="dbtn" data-a="clear">Clear log</button></div>
      <div class="panes"><div class="pane"><h4>Component</h4><div data-state></div></div><div class="pane"><h4>Order of events (newest first)</h4><div class="log" data-log></div></div></div>`);
    const log = $(el, "[data-log]");
    const paint = () => {
      $(el, "[data-state]").innerHTML = mounted ? `<b>mounted</b><br>title = "${titles[ti]}"<br><span style="color:var(--muted)">document.title = "Movie | ${esc(current || "")}"</span>` : `<span style="color:var(--muted)">not on screen</span>`;
      el.querySelectorAll('[data-a="change"],[data-a="same"],[data-a="unmount"]').forEach((b) => (b.disabled = !mounted));
      $(el, '[data-a="mount"]').disabled = mounted;
    };
    const runEffect = () => { current = titles[ti]; addLog(log, "effect", `set document.title = "Movie | ${titles[ti]}"`); };
    const cleanup = () => addLog(log, "cleanup", `reset title (cleanup for "${current}")`);
    $(el, "[data-mode]").addEventListener("change", (e) => (mode = e.target.value));
    el.addEventListener("click", (e) => {
      const a = e.target.closest("button")?.dataset.a;
      if (!a) return;
      if (a === "clear") { log.innerHTML = ""; return; }
      if (a === "mount") { mounted = true; ti = 0; addLog(log, "render", "first render (mount)"); addLog(log, "commit", "DOM updated, browser paints"); runEffect(); }
      if (a === "change" || a === "same") {
        const changed = a === "change";
        if (changed) ti = (ti + 1) % titles.length;
        addLog(log, "render", `re-render, title = "${titles[ti]}"`);
        addLog(log, "commit", "DOM updated, browser paints");
        const shouldRun = mode === "every" || (mode === "title" && changed);
        if (shouldRun) { cleanup(); runEffect(); }
        else addLog(log, "skip", mode === "none" ? "effect skipped: [] means mount only" : "effect skipped: title didn't change");
      }
      if (a === "unmount") { cleanup(); mounted = false; addLog(log, "commit", "component removed from the page"); }
      paint();
    });
    paint();
  },

  /* ---------- useReducer playground ---------- */
  reducer(el) {
    const initial = { count: 0, step: 1 };
    function reducer(state, action) {
      switch (action.type) {
        case "inc": return { ...state, count: state.count + state.step };
        case "dec": return { ...state, count: state.count - state.step };
        case "setStep": return { ...state, step: action.payload };
        case "reset": return initial;
        default: throw new Error("Unknown action: " + action.type);
      }
    }
    let state = initial;
    frame(el, "dispatch actions to a reducer", "Every button only calls <code>dispatch(action)</code>. The reducer decides the next state.", `
      <div class="row"><button class="dbtn" data-t="dec">dispatch({ type: "dec" })</button><button class="dbtn pri" data-t="inc">dispatch({ type: "inc" })</button></div>
      <div class="row"><label>step <input type="range" min="1" max="10" value="1" data-step></label><span data-sv>1</span>
        <button class="dbtn" data-t="reset">reset</button><button class="dbtn" data-t="incc">a typo: "incc"</button></div>
      <div class="panes"><div class="pane"><h4>count</h4><div class="big" data-v>0</div></div>
        <div class="pane"><h4>Last action</h4><pre data-act>—</pre></div>
        <div class="pane"><h4>State: before → after</h4><pre data-ba>${J(state)}</pre></div></div>
      <div class="pane" style="margin-top:12px"><h4>History</h4><div class="log" data-log></div></div>`);
    const log = $(el, "[data-log]");
    const dispatch = (action) => {
      const before = state;
      $(el, "[data-act]").innerHTML = J(action);
      try {
        state = reducer(state, action);
        $(el, "[data-ba]").innerHTML = `${J(before)}\n↓\n${J(state)}`;
        addLog(log, "action", `${esc(action.type)}${action.payload !== undefined ? " (" + action.payload + ")" : ""} → count ${state.count}, step ${state.step}`);
      } catch (err) {
        $(el, "[data-ba]").innerHTML = `<span style="color:var(--red)">Error: ${esc(err.message)}</span>\nThe default case caught the typo.`;
        addLog(log, "cleanup", `threw: ${esc(err.message)}`);
      }
      $(el, "[data-v]").textContent = state.count;
      $(el, "[data-step]").value = state.step;
      $(el, "[data-sv]").textContent = state.step;
    };
    el.addEventListener("click", (e) => { const t = e.target.closest("button")?.dataset.t; if (t) dispatch({ type: t }); });
    $(el, "[data-step]").addEventListener("change", (e) => dispatch({ type: "setStep", payload: Number(e.target.value) }));
  },

  /* ---------- cart reducer ---------- */
  cart(el) {
    const products = [{ id: 1, name: "Margherita", price: 10 }, { id: 2, name: "Pepperoni", price: 12 }, { id: 3, name: "Funghi", price: 11 }];
    const initial = { items: [] };
    function cartReducer(state, action) {
      switch (action.type) {
        case "cart/itemAdded": {
          const exists = state.items.find((i) => i.id === action.payload.id);
          if (exists) return { ...state, items: state.items.map((i) => (i.id === action.payload.id ? { ...i, qty: i.qty + 1 } : i)) };
          return { ...state, items: [...state.items, { ...action.payload, qty: 1 }] };
        }
        case "cart/qtyDecreased":
          return { ...state, items: state.items.map((i) => (i.id === action.payload ? { ...i, qty: i.qty - 1 } : i)).filter((i) => i.qty > 0) };
        case "cart/itemRemoved": return { ...state, items: state.items.filter((i) => i.id !== action.payload) };
        case "cart/cleared": return initial;
        default: throw new Error("Unknown action");
      }
    }
    let state = initial, last = null;
    frame(el, "a shopping cart reducer", "Add pizzas, change quantities, clear the cart. Every button is one <code>dispatch</code>.", `
      <div class="row" data-prods>${products.map((p) => `<button class="dbtn" data-add="${p.id}">Add ${p.name} · ${money(p.price)}</button>`).join("")}</div>
      <div class="panes"><div class="pane"><h4>Cart</h4><div data-cart></div></div>
      <div class="pane"><h4>Last action</h4><pre data-act>—</pre><h4 style="margin-top:10px">State</h4><pre data-st></pre></div></div>`);
    const paint = () => {
      const totalQty = state.items.reduce((s, i) => s + i.qty, 0);
      const total = state.items.reduce((s, i) => s + i.qty * i.price, 0);
      $(el, "[data-cart]").innerHTML = state.items.length
        ? state.items.map((i) => `<div class="cart-l"><span>${i.qty}× ${esc(i.name)}</span><span class="row" style="margin:0;gap:4px">
            <button class="dbtn" data-dec="${i.id}" aria-label="Decrease">−</button><button class="dbtn" data-add="${i.id}" aria-label="Increase">+</button><button class="dbtn" data-rm="${i.id}">Remove</button></span>
            <span class="price">${money(i.qty * i.price)}</span></div>`).join("") +
          `<p style="margin:10px 0 0"><b>${totalQty} pizzas · ${money(total)}</b> <span style="color:var(--muted)">(derived, not stored)</span></p>
           <button class="dbtn" data-clear style="margin-top:8px">Clear cart</button>`
        : `<p style="color:var(--muted);margin:0">Your cart is empty.</p>`;
      $(el, "[data-act]").innerHTML = last ? J(last) : "—";
      $(el, "[data-st]").innerHTML = J(state);
    };
    const dispatch = (a) => { last = a; state = cartReducer(state, a); paint(); };
    el.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.dataset.add) { const p = products.find((x) => x.id === Number(b.dataset.add)); dispatch({ type: "cart/itemAdded", payload: p }); }
      if (b.dataset.dec) dispatch({ type: "cart/qtyDecreased", payload: Number(b.dataset.dec) });
      if (b.dataset.rm) dispatch({ type: "cart/itemRemoved", payload: Number(b.dataset.rm) });
      if ("clear" in b.dataset) dispatch({ type: "cart/cleared" });
    });
    paint();
  },

  /* ---------- re-render cascade with memo ---------- */
  rerender(el) {
    const counts = {};
    const tree = { App: ["Header", "Main", "Archive"], Main: ["List", "Footer"], Archive: ["ArchiveItem"] };
    const node = (n, extra = "") => `<div class="node" data-n="${n}"><span>&lt;${n} /&gt;${extra}</span><small data-c="${n}">renders: 1</small></div>`;
    frame(el, "who re-renders?", "Boxes flash when they render. Try it with and without <code>memo</code>.", `
      <div class="row"><button class="dbtn pri" data-a="App">Change App's state</button><button class="dbtn" data-a="Main">Change Main's state</button></div>
      <div class="row"><label><input type="checkbox" data-memo> Wrap Archive in <code>memo</code></label>
        <label><input type="checkbox" data-fn> App passes <code>onClick={() => …}</code> to Archive</label></div>
      <div class="tree">${node("App")}<div class="kids">${node("Header")}${node("Main")}<div class="kids">${node("List")}${node("Footer")}</div>${node("Archive", ' <small data-mlabel></small>')}<div class="kids">${node("ArchiveItem")}</div></div></div>
      <p data-why style="margin:12px 0 0;color:var(--muted)"></p>`);
    ["App", "Header", "Main", "List", "Footer", "Archive", "ArchiveItem"].forEach((n) => (counts[n] = 1));
    const memoBox = $(el, "[data-memo]"), fnBox = $(el, "[data-fn]");
    const paintLabel = () => {
      $(el, "[data-mlabel]").textContent = memoBox.checked ? "memo" : "";
      $(el, '[data-n="Archive"]').classList.toggle("skip", memoBox.checked);
    };
    memoBox.addEventListener("change", paintLabel);
    el.addEventListener("click", (e) => {
      const start = e.target.closest("button")?.dataset.a;
      if (!start) return;
      const rendered = [];
      let skipped = false;
      const visit = (n, isRoot) => {
        if (n === "Archive" && !isRoot && memoBox.checked && !fnBox.checked) { skipped = true; return; }
        rendered.push(n);
        (tree[n] || []).forEach((k) => visit(k, false));
      };
      visit(start, true);
      rendered.forEach((n) => { counts[n]++; $(el, `[data-c="${n}"]`).textContent = "renders: " + counts[n]; flash($(el, `[data-n="${n}"]`)); });
      $(el, "[data-why]").textContent = skipped
        ? "Archive was skipped: it's wrapped in memo and its props didn't change, so its whole subtree was skipped too."
        : start === "App" && memoBox.checked && fnBox.checked
          ? "memo didn't help: a new arrow function is created on every App render, so Archive's props always look different. useCallback would fix it."
          : `${rendered.length} components rendered: ${start} and everything below it.`;
    });
    paintLabel();
  },

  /* ---------- mini Redux store ---------- */
  redux(el) {
    function createStore(reducer) {
      let state = reducer(undefined, { type: "@@INIT" });
      let listeners = [];
      return {
        getState: () => state,
        dispatch(action) { state = reducer(state, action); listeners.forEach((l) => l()); },
        subscribe(l) { listeners.push(l); return () => (listeners = listeners.filter((x) => x !== l)); },
      };
    }
    const accountInit = { balance: 0, loan: 0, loanPurpose: "" };
    function account(state = accountInit, action) {
      switch (action.type) {
        case "account/deposit": return { ...state, balance: state.balance + action.payload };
        case "account/withdraw": return { ...state, balance: state.balance - action.payload };
        case "account/requestLoan":
          if (state.loan > 0) return state;
          return { ...state, loan: action.payload.amount, loanPurpose: action.payload.purpose, balance: state.balance + action.payload.amount };
        case "account/payLoan": return { ...state, loan: 0, loanPurpose: "", balance: state.balance - state.loan };
        default: return state;
      }
    }
    function customer(state = { fullName: "Asha" }, action) {
      switch (action.type) {
        case "customer/updateName": return { ...state, fullName: action.payload };
        default: return state;
      }
    }
    const combine = (map) => (state = {}, action) => Object.fromEntries(Object.entries(map).map(([k, r]) => [k, r(state[k], action)]));
    const store = createStore(combine({ account, customer }));

    const names = ["Ravi", "Meera", "Asha"];
    let ni = 0;
    const buttons = [
      ["deposit(500)", () => ({ type: "account/deposit", payload: 500 })],
      ["withdraw(200)", () => ({ type: "account/withdraw", payload: 200 })],
      ["requestLoan(1000, \"Car\")", () => ({ type: "account/requestLoan", payload: { amount: 1000, purpose: "Car" } })],
      ["payLoan()", () => ({ type: "account/payLoan" })],
      ["updateName()", () => ({ type: "customer/updateName", payload: names[ni++ % names.length] })],
      ["typo: \"acount/deposit\"", () => ({ type: "acount/deposit", payload: 500 })],
    ];
    const comps = [
      { name: "BalanceDisplay", sel: (s) => s.account.balance, show: (v) => money(v) },
      { name: "Customer", sel: (s) => s.customer.fullName, show: (v) => "Welcome, " + v },
      { name: "LoanInfo", sel: (s) => s.account.loan, show: (v) => (v ? "Loan: " + money(v) : "No loan") },
    ];
    frame(el, "a working Redux store", "This store is the 15-line <code>createStore</code> from this chapter. Each component uses <code>useSelector</code>, and re-renders only when <em>its</em> value changes.", `
      <div class="row">${buttons.map(([l], i) => `<button class="dbtn ${i === 0 ? "pri" : ""}" data-b="${i}">dispatch(${esc(l)})</button>`).join("")}</div>
      <div class="panes">
        <div class="pane"><h4>Components (subscribed with useSelector)</h4><div class="tree">${comps.map((c) => `<div class="node" data-n="${c.name}"><span><b>&lt;${c.name} /&gt;</b><br><span data-v="${c.name}"></span></span><small data-c="${c.name}">renders: 1</small></div>`).join("")}</div></div>
        <div class="pane"><h4>store.getState()</h4><pre data-st></pre></div>
        <div class="pane"><h4>Action log (newest first)</h4><div class="log" data-log></div></div>
      </div>`);
    const log = $(el, "[data-log]");
    comps.forEach((c) => {
      c.prev = c.sel(store.getState());
      c.renders = 1;
      $(el, `[data-v="${c.name}"]`).textContent = c.show(c.prev);
      store.subscribe(() => {
        const v = c.sel(store.getState());
        if (v === c.prev) return;
        c.prev = v;
        c.renders++;
        $(el, `[data-v="${c.name}"]`).textContent = c.show(v);
        $(el, `[data-c="${c.name}"]`).textContent = "renders: " + c.renders;
        flash($(el, `[data-n="${c.name}"]`));
      });
    });
    const paintState = () => ($(el, "[data-st]").innerHTML = J(store.getState()));
    el.addEventListener("click", (e) => {
      const i = e.target.closest("button")?.dataset.b;
      if (i === undefined) return;
      const action = buttons[i][1]();
      const before = JSON.stringify(store.getState());
      store.dispatch(action);
      const changed = before !== JSON.stringify(store.getState());
      addLog(log, changed ? "action" : "skip", `${esc(JSON.stringify(action))}${changed ? "" : " → no reducer handled it; state unchanged"}`);
      paintState();
    });
    paintState();
  },

  /* ---------- createAsyncThunk lifecycle ---------- */
  thunk(el) {
    let state = { status: "idle", address: "", error: "" }, t0 = 0;
    frame(el, "an async thunk", "Click to dispatch <code>fetchAddress()</code>. The thunk dispatches <code>pending</code> right away, then <code>fulfilled</code> or <code>rejected</code> when the (pretend) API answers.", `
      <div class="row"><button class="dbtn pri" data-go>dispatch(fetchAddress())</button><label><input type="checkbox" data-fail> Make the API fail</label></div>
      <div class="panes"><div class="pane"><h4>What the user sees</h4><div data-ui></div></div>
        <div class="pane"><h4>state.user</h4><pre data-st></pre></div>
        <div class="pane"><h4>Actions over time</h4><div class="log" data-log></div></div></div>`);
    const log = $(el, "[data-log]");
    const paint = () => {
      $(el, "[data-st]").innerHTML = J(state);
      $(el, "[data-go]").disabled = state.status === "loading";
      $(el, "[data-ui]").innerHTML = state.status === "loading"
        ? `<p style="margin:0">Getting your position…</p>`
        : state.status === "error" ? `<p style="margin:0;color:var(--red)">${esc(state.error)}</p>`
        : state.address ? `<p style="margin:0">Address: <b>${esc(state.address)}</b></p>` : `<p style="margin:0;color:var(--muted)">No address yet.</p>`;
    };
    const ms = () => (performance.now() - t0).toFixed(0).padStart(4, " ") + "ms ";
    $(el, "[data-go]").addEventListener("click", () => {
      t0 = performance.now();
      const fail = $(el, "[data-fail]").checked;
      addLog(log, "action", `${ms()}"user/fetchAddress/pending"`);
      state = { ...state, status: "loading", error: "" };
      paint();
      setTimeout(() => {
        if (fail) {
          addLog(log, "cleanup", `${ms()}"user/fetchAddress/rejected"`);
          state = { ...state, status: "error", error: "There was a problem getting your address." };
        } else {
          addLog(log, "effect", `${ms()}"user/fetchAddress/fulfilled" payload: { address }`);
          state = { status: "idle", address: "MG Road, Pune 411001, India", error: "" };
        }
        paint();
      }, 1600);
    });
    paint();
  },
};
}
{
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const $ = (el, s) => el.querySelector(s);
const frame = (el, title, sub, inner) => {
  el.innerHTML = `<p class="demo-h">Live demo: ${esc(title)}</p><p class="demo-sub">${sub}</p>${inner}`;
};
const addLog = (box, tag, text) => {
  const d = document.createElement("div");
  d.innerHTML = `<span class="tag t-${tag}">${tag}</span>${text}`;
  box.prepend(d);
};

Object.assign(window.Demos, {
  /* ---------- Tailwind class playground ---------- */
  tailwind(el) {
    const groups = [
      ["Padding", [["", "none"], ["px-2 py-1", "padding:4px 8px"], ["px-4 py-2", "padding:8px 16px"], ["px-6 py-3", "padding:12px 24px"]], 2],
      ["Background", [["", "none"], ["bg-yellow-400", "background:#facc15"], ["bg-stone-800 text-white", "background:#292524;color:#fff"], ["bg-blue-600 text-white", "background:#2563eb;color:#fff"]], 1],
      ["Corners", [["", "none"], ["rounded", "border-radius:4px"], ["rounded-lg", "border-radius:8px"], ["rounded-full", "border-radius:9999px"]], 3],
      ["Weight", [["font-normal", "font-weight:400"], ["font-semibold", "font-weight:600"], ["font-bold", "font-weight:700"]], 1],
      ["Size", [["text-sm", "font-size:14px"], ["text-base", "font-size:16px"], ["text-lg", "font-size:18px"], ["text-2xl", "font-size:24px"]], 1],
    ];
    const toggles = [["uppercase", "text-transform:uppercase"], ["tracking-wide", "letter-spacing:.025em"], ["shadow-lg", "box-shadow:0 10px 15px -3px rgb(0 0 0/.15),0 4px 6px -4px rgb(0 0 0/.1)"], ["border-2 border-stone-800", "border:2px solid #292524"]];
    const sel = groups.map((g) => g[2]);
    const on = new Set(["uppercase"]);
    frame(el, "build a button with Tailwind classes", "Pick classes and watch the button and its <code>className</code> change. (Each choice maps to the same CSS Tailwind generates.)", `
      ${groups.map((g, gi) => `<div class="row"><b style="width:96px">${g[0]}</b>${g[1].map((o, oi) => `<button class="dbtn" data-g="${gi}" data-o="${oi}">${o[0] || "none"}</button>`).join("")}</div>`).join("")}
      <div class="row"><b style="width:96px">Extras</b>${toggles.map((t, ti) => `<button class="dbtn" data-t="${ti}">${t[0]}</button>`).join("")}</div>
      <div class="panes"><div class="pane tw-preview"><button type="button" data-prev>Order now</button></div>
      <div class="pane"><h4>className</h4><pre data-cls></pre></div></div>`);
    const paint = () => {
      const classes = [], css = [];
      groups.forEach((g, gi) => { const [c, s] = g[1][sel[gi]]; if (c) classes.push(c); if (s !== "none") css.push(s); });
      toggles.forEach((t, ti) => { if (on.has(t[0])) { classes.push(t[0]); css.push(t[1]); } });
      $(el, "[data-prev]").style.cssText = css.join(";");
      $(el, "[data-cls]").textContent = `<button className="${classes.join(" ")}">`;
      el.querySelectorAll("[data-g]").forEach((b) => b.classList.toggle("pri", sel[b.dataset.g] === Number(b.dataset.o)));
      el.querySelectorAll("[data-t]").forEach((b) => b.classList.toggle("pri", on.has(toggles[b.dataset.t][0])));
    };
    el.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.dataset.g !== undefined) sel[b.dataset.g] = Number(b.dataset.o);
      if (b.dataset.t !== undefined) { const n = toggles[b.dataset.t][0]; on.has(n) ? on.delete(n) : on.add(n); }
      paint();
    });
    paint();
  },

  /* ---------- React Query cache simulator ---------- */
  rq(el) {
    const STALE = 5000, GC = 15000;
    let server = ["001", "002", "003", "004"], entry = null, observers = 0, fetches = 0, gcTimer = null, inflight = null;
    frame(el, "the React Query cache", `A pretend <code>useQuery({ queryKey: ["cabins"] })</code> with <code>staleTime: 5s</code> and <code>gcTime: 15s</code> (shortened so you can watch). Mount components, wait, and see when React Query fetches.`, `
      <div class="row"><button class="dbtn pri" data-a="mount">Mount a component using ["cabins"]</button><button class="dbtn" data-a="focus">Window regains focus</button></div>
      <div class="row"><button class="dbtn" data-a="mutate">Delete a cabin (mutation + invalidate)</button><button class="dbtn" data-a="unmount">Unmount all components</button></div>
      <div class="panes"><div class="pane"><h4>Cache entry ["cabins"]</h4><div data-st></div></div>
      <div class="pane"><h4>What React Query did</h4><div class="log" data-log></div></div></div>`);
    const log = $(el, "[data-log]");
    const status = () => !entry ? "empty" : inflight ? "fetching" : observers === 0 ? "inactive" : Date.now() - entry.at < STALE ? "fresh" : "stale";
    const paint = () => {
      const st = status();
      const age = entry ? ((Date.now() - entry.at) / 1000).toFixed(1) : "–";
      $(el, "[data-st]").innerHTML = `<span class="badge b-${st}">${st}</span>
        <p style="margin:8px 0 4px">components using it: <b>${observers}</b> · requests sent: <b>${fetches}</b></p>
        <p style="margin:0 0 4px">data age: <b>${age}s</b>${entry ? ` (stale after 5s)` : ""}</p>
        <p style="margin:0;color:var(--muted)">${entry ? "data: " + entry.data.map(esc).join(", ") : "no data cached"}</p>`;
    };
    const fetchNow = (why) => {
      if (inflight) { addLog(log, "skip", "a request is already running: joined it (deduplicated)"); return; }
      fetches++;
      addLog(log, "action", `fetch #${fetches}: ${why}`);
      inflight = setTimeout(() => {
        inflight = null;
        entry = { data: [...server], at: Date.now() };
        addLog(log, "effect", `data arrived (${server.length} cabins); every component using ["cabins"] re-renders`);
        paint();
      }, 900);
    };
    el.addEventListener("click", (e) => {
      const a = e.target.closest("button")?.dataset.a;
      if (!a) return;
      if (a === "mount") {
        observers++;
        if (gcTimer) { clearTimeout(gcTimer); gcTimer = null; }
        if (!entry) fetchNow("nothing cached yet (isPending = true, show a spinner)");
        else if (Date.now() - entry.at < STALE) addLog(log, "render", "served from cache instantly; data is fresh, so no request");
        else { addLog(log, "render", "showed cached (stale) data instantly…"); fetchNow("…and refetched in the background because it was stale"); }
      }
      if (a === "focus") {
        if (!observers) addLog(log, "skip", "no component is using it, so nothing to refetch");
        else if (entry && Date.now() - entry.at < STALE) addLog(log, "skip", "data still fresh: no refetch on focus");
        else fetchNow("window focus + stale data → background refetch");
      }
      if (a === "mutate") {
        if (server.length) server = server.slice(0, -1);
        addLog(log, "cleanup", `mutation succeeded on the server → invalidateQueries(["cabins"])`);
        if (entry) entry.at = 0;
        if (observers) fetchNow("invalidated and in use → refetch now");
        else addLog(log, "skip", "marked stale; it'll refetch when a component uses it again");
      }
      if (a === "unmount") {
        if (!observers) return;
        observers = 0;
        addLog(log, "commit", "all components unmounted: entry is inactive; garbage collection in 15s");
        gcTimer = setTimeout(() => { entry = null; gcTimer = null; addLog(log, "cleanup", "15s passed with no users: entry removed from the cache"); paint(); }, GC);
      }
      paint();
    });
    const tick = setInterval(() => { if (!el.isConnected) return clearInterval(tick); paint(); }, 300);
    paint();
  },

  /* ---------- optimistic update ---------- */
  optimistic(el) {
    let cabins = [{ id: 1, name: "Cabin 001", fav: false }, { id: 2, name: "Cabin 002", fav: true }, { id: 3, name: "Cabin 003", fav: false }];
    const pending = new Set();
    frame(el, "optimistic update", "Click a heart. The screen changes <b>immediately</b>; the pretend server answers 1.2 seconds later.", `
      <div class="row"><label><input type="checkbox" data-fail> Make the server fail</label></div>
      <div class="panes"><div class="pane"><h4>Cabins</h4><div data-list></div></div><div class="pane"><h4>Timeline</h4><div class="log" data-log></div></div></div>`);
    const log = $(el, "[data-log]");
    const paint = () => {
      $(el, "[data-list]").innerHTML = cabins.map((c) => `<div class="cabin-l"><span>${esc(c.name)}${pending.has(c.id) ? ' <small style="color:var(--muted)">saving…</small>' : ""}</span>
        <button class="heart ${c.fav ? "on" : ""} ${pending.has(c.id) ? "pending" : ""}" data-id="${c.id}" aria-pressed="${c.fav}" aria-label="Favourite ${esc(c.name)}">${c.fav ? "♥" : "♡"}</button></div>`).join("");
    };
    el.addEventListener("click", (e) => {
      const b = e.target.closest("[data-id]");
      if (!b) return;
      const id = Number(b.dataset.id);
      if (pending.has(id)) return;
      const previous = cabins;                                  // onMutate: remember
      const next = !cabins.find((c) => c.id === id).fav;
      cabins = cabins.map((c) => (c.id === id ? { ...c, fav: next } : c));   // update cache now
      pending.add(id);
      addLog(log, "render", `onMutate: cache updated instantly (${next ? "♥" : "♡"})`);
      paint();
      const fail = $(el, "[data-fail]").checked;
      setTimeout(() => {
        pending.delete(id);
        if (fail) { cabins = previous.map((c) => (c.id === id ? { ...c } : c)); addLog(log, "cleanup", "onError: server failed → rolled back to the previous data"); }
        else addLog(log, "effect", "server confirmed → onSettled: invalidate to stay in sync");
        paint();
      }, 1200);
    });
    paint();
  },

  /* ---------- form validation like React Hook Form + Zod ---------- */
  formval(el) {
    const rules = {
      fullName: (v) => (v.trim().length < 2 ? "Please enter your full name" : ""),
      email: (v) => (!/^\S+@\S+\.\S+$/.test(v) ? "Please enter a valid email" : ""),
      password: (v) => (v.length < 8 ? "At least 8 characters" : ""),
      confirm: (v, all) => (v !== all.password || !v ? "Passwords don't match" : ""),
    };
    const labels = { fullName: "Full name", email: "Email", password: "Password", confirm: "Confirm password" };
    const types = { fullName: "text", email: "email", password: "password", confirm: "password" };
    const touched = new Set();
    frame(el, "validation with good timing", `Errors show after you leave a field (<code>mode: "onTouched"</code>), then update as you type. The rules mirror a Zod schema.`, `
      <form data-f novalidate>
        ${Object.keys(rules).map((k) => `<div class="field"><label for="fv-${k}">${labels[k]}</label>
          <input id="fv-${k}" name="${k}" type="${types[k]}" aria-invalid="false" aria-describedby="fv-${k}-e" autocomplete="off">
          <p class="err" id="fv-${k}-e" role="alert"></p></div>`).join("")}
        <button class="dbtn pri" data-submit>Create account</button>
      </form>
      <div class="pane" style="margin-top:12px"><h4>Result</h4><pre data-out>Nothing submitted yet.</pre></div>`);
    const form = $(el, "[data-f]");
    const values = () => Object.fromEntries(Object.keys(rules).map((k) => [k, form.elements[k].value]));
    const check = (k) => {
      const err = rules[k](form.elements[k].value, values());
      const show = touched.has(k) ? err : "";
      form.elements[k].setAttribute("aria-invalid", show ? "true" : "false");
      $(el, `#fv-${k}-e`).textContent = show;
      return !err;
    };
    form.addEventListener("focusout", (e) => { if (e.target.name) { touched.add(e.target.name); check(e.target.name); if (e.target.name === "password" && touched.has("confirm")) check("confirm"); } });
    form.addEventListener("input", (e) => { if (touched.has(e.target.name)) check(e.target.name); if (e.target.name === "password" && touched.has("confirm")) check("confirm"); });
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      Object.keys(rules).forEach((k) => touched.add(k));
      const ok = Object.keys(rules).map(check).every(Boolean);
      if (!ok) {
        const first = Object.keys(rules).find((k) => rules[k](form.elements[k].value, values()));
        form.elements[first].focus();
        $(el, "[data-out]").textContent = "handleSubmit: validation failed, focus moved to the first invalid field.";
        return;
      }
      const { confirm, ...data } = values();
      $(el, "[data-out]").textContent = "onSubmit(data) called with:\n" + JSON.stringify({ ...data, password: "••••••••" }, null, 2);
    });
  },
});
}
