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

/* Predict mode (idea by Fidelis A.): guess the next state, run it, then explain */
function predictor(el) {
  const api = { busy: false, on: () => !!el.querySelector("[data-predict]")?.checked };
  api.ask = ({ question, options, correct, explain, run }) => {
    const panel = el.querySelector("[data-pred]");
    api.busy = true;
    panel.hidden = false;
    panel.innerHTML = `<p class="pred-q"><b>Predict:</b> ${question}</p><div class="opts">${options
      .map((o, i) => `<button type="button" class="opt" data-opt="${i}">${esc(o)}</button>`).join("")}</div>`;
    panel.querySelectorAll("[data-opt]").forEach((b) => b.addEventListener("click", (ev) => {
      ev.stopPropagation();
      const i = Number(b.dataset.opt);
      panel.querySelectorAll("[data-opt]").forEach((x) => {
        x.disabled = true;
        if (Number(x.dataset.opt) === correct) x.classList.add("right");
      });
      if (i !== correct) b.classList.add("wrong");
      run();
      const p = document.createElement("p");
      p.className = "exp";
      p.innerHTML = `<b>${i === correct ? "Correct!" : "Not quite."}</b> ${explain} <em>Now explain it out loud in your own words before the next click.</em>`;
      panel.appendChild(p);
      api.busy = false;
    }));
  };
  return api;
}
const shuffleWith = (correctText, others) => {
  const list = [correctText, ...others.filter((o, i, a) => o !== correctText && a.indexOf(o) === i)].slice(0, 3);
  for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
  return { options: list, correct: list.indexOf(correctText) };
};
const predictToggle = `<label class="predict-toggle"><input type="checkbox" data-predict> Predict mode: guess the next state before each dispatch</label>`;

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
    const titles = ["gaearon", "torvalds", "sindresorhus"];
    let mounted = false, ti = 0, current = null, mode = "title";
    frame(el, "when effects run", "A pretend <code>&lt;UserProfile username={username} /&gt;</code> with an effect that sets the tab title. Choose a dependency array, then click.", `
      <div class="row"><label>Dependency array:
        <select data-mode class="dbtn" style="margin-left:6px"><option value="title">[username]</option><option value="none">[]</option><option value="every">no array</option></select></label></div>
      <div class="row"><button class="dbtn pri" data-a="mount">Mount</button><button class="dbtn" data-a="change">Change user</button><button class="dbtn" data-a="same">Re-render, same user</button><button class="dbtn" data-a="unmount">Unmount</button><button class="dbtn" data-a="clear">Clear log</button></div>
      <div class="panes"><div class="pane"><h4>Component</h4><div data-state></div></div><div class="pane"><h4>Order of events (newest first)</h4><div class="log" data-log></div></div></div>`);
    const log = $(el, "[data-log]");
    const paint = () => {
      $(el, "[data-state]").innerHTML = mounted ? `<b>mounted</b><br>username = "${titles[ti]}"<br><span style="color:var(--muted)">document.title = "GitHub | ${esc(current || "")}"</span>` : `<span style="color:var(--muted)">not on screen</span>`;
      el.querySelectorAll('[data-a="change"],[data-a="same"],[data-a="unmount"]').forEach((b) => (b.disabled = !mounted));
      $(el, '[data-a="mount"]').disabled = mounted;
    };
    const runEffect = () => { current = titles[ti]; addLog(log, "effect", `set document.title = "GitHub | ${titles[ti]}"`); };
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
        addLog(log, "render", `re-render, username = "${titles[ti]}"`);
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
    frame(el, "dispatch actions to a reducer", "Every button only calls <code>dispatch(action)</code>. The reducer decides the next state. Turn on Predict mode to guess first.", `
      <div class="row"><button class="dbtn" data-t="dec">dispatch({ type: "dec" })</button><button class="dbtn pri" data-t="inc">dispatch({ type: "inc" })</button></div>
      <div class="row"><label>step <input type="range" min="1" max="10" value="1" data-step></label><span data-sv>1</span>
        <button class="dbtn" data-t="reset">reset</button><button class="dbtn" data-t="incc">a typo: "incc"</button></div>
      <div class="row">${predictToggle}</div>
      <div class="predict" data-pred hidden></div>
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
    const pred = predictor(el);
    function question(action) {
      let next = null;
      try { next = reducer(state, action); } catch {}
      if (!next) {
        const q = shuffleWith("The reducer throws an error; state stays the same", [`count becomes ${state.count + state.step}`, "Nothing happens and no error"]);
        return { question: `What happens after <code>dispatch({ type: "${esc(action.type)}" })</code>?`, ...q,
          explain: `There's no case for "${esc(action.type)}", so the switch reaches <code>default</code>, which throws. A default that throws catches typos immediately.` };
      }
      const c = next.count;
      const q = shuffleWith(`count = ${c}`, [state.count + 1, state.count, state.count - state.step, state.count + state.step, 0, 1].map((n) => `count = ${n}`));
      const why = {
        inc: `"inc" adds step to count: ${state.count} + ${state.step} = ${c}.`,
        dec: `"dec" subtracts step from count: ${state.count} − ${state.step} = ${c}.`,
        reset: `"reset" returns initialState, so count goes back to 0 (and step back to 1).`,
      }[action.type];
      return { question: `count is ${state.count} and step is ${state.step}. What will count be after <code>dispatch({ type: "${action.type}" })</code>?`, ...q, explain: why };
    }
    el.addEventListener("click", (e) => {
      const t = e.target.closest("button")?.dataset.t;
      if (!t || pred.busy) return;
      const action = { type: t };
      if (pred.on()) pred.ask({ ...question(action), run: () => dispatch(action) });
      else dispatch(action);
    });
    $(el, "[data-step]").addEventListener("change", (e) => dispatch({ type: "setStep", payload: Number(e.target.value) }));
  },

  /* ---------- cart reducer ---------- */
  cart(el) {
    const products = [{ id: 1, name: "Notebook", price: 10 }, { id: 2, name: "Pen set", price: 12 }, { id: 3, name: "Desk lamp", price: 11 }];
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
    frame(el, "a shopping cart reducer", "Add items, change quantities, clear the cart. Every button is one <code>dispatch</code>. Turn on Predict mode to test yourself first.", `
      <div class="row" data-prods>${products.map((p) => `<button class="dbtn" data-add="${p.id}">Add ${p.name} · ${money(p.price)}</button>`).join("")}</div>
      <div class="row">${predictToggle}</div>
      <div class="predict" data-pred hidden></div>
      <div class="panes"><div class="pane"><h4>Cart</h4><div data-cart></div></div>
      <div class="pane"><h4>Last action</h4><pre data-act>—</pre><h4 style="margin-top:10px">State</h4><pre data-st></pre></div></div>`);
    const paint = () => {
      const totalQty = state.items.reduce((s, i) => s + i.qty, 0);
      const total = state.items.reduce((s, i) => s + i.qty * i.price, 0);
      $(el, "[data-cart]").innerHTML = state.items.length
        ? state.items.map((i) => `<div class="cart-l"><span>${i.qty}× ${esc(i.name)}</span><span class="row" style="margin:0;gap:4px">
            <button class="dbtn" data-dec="${i.id}" aria-label="Decrease">−</button><button class="dbtn" data-add="${i.id}" aria-label="Increase">+</button><button class="dbtn" data-rm="${i.id}">Remove</button></span>
            <span class="price">${money(i.qty * i.price)}</span></div>`).join("") +
          `<p style="margin:10px 0 0"><b>${totalQty} items · ${money(total)}</b> <span style="color:var(--muted)">(derived, not stored)</span></p>
           <button class="dbtn" data-clear style="margin-top:8px">Clear cart</button>`
        : `<p style="color:var(--muted);margin:0">Your cart is empty.</p>`;
      $(el, "[data-act]").innerHTML = last ? J(last) : "—";
      $(el, "[data-st]").innerHTML = J(state);
    };
    const realDispatch = (a) => { last = a; state = cartReducer(state, a); paint(); };
    const pred = predictor(el);
    const totalOf = (st) => st.items.reduce((s, i) => s + i.qty * i.price, 0);
    function question(a) {
      const next = cartReducer(state, a);
      const totals = ` Total: ${money(totalOf(state))} → ${money(totalOf(next))}.`;
      if (a.type === "cart/cleared") {
        const q = shuffleWith("The cart becomes empty", ["Nothing changes", "Only the last item is removed"]);
        return { question: "What happens after <code>cart/cleared</code>?", ...q, explain: "The reducer returns <code>initialState</code>: a brand-new empty cart." + totals };
      }
      const id = a.type === "cart/itemAdded" ? a.payload.id : a.payload;
      const name = products.find((p) => p.id === id).name;
      const now = state.items.find((i) => i.id === id)?.qty ?? 0;
      const after = next.items.find((i) => i.id === id)?.qty ?? 0;
      const label = (n) => (n <= 0 ? "Removed from the cart" : `Quantity ${n}`);
      let others = [], explain = "";
      if (a.type === "cart/itemAdded" && now > 0) {
        others = ["A second " + name + " line is added with quantity 1", label(now)];
        explain = `${name} is already in the cart, so the reducer maps over items and adds 1 to its quantity (${now} → ${after}). It doesn't add a second line.`;
      } else if (a.type === "cart/itemAdded") {
        others = ["Quantity 0", "Quantity 2"];
        explain = `${name} isn't in the cart yet, so it's added as a new item with quantity 1.`;
      } else if (a.type === "cart/qtyDecreased" && now === 1) {
        others = ["Quantity 0, but still listed in the cart", "Quantity 1"];
        explain = `The quantity becomes 0, and then <code>.filter((i) => i.qty > 0)</code> removes ${name} from the cart completely.`;
      } else if (a.type === "cart/qtyDecreased") {
        others = [label(now), "Removed from the cart"];
        explain = `"qtyDecreased" subtracts 1 from ${name}'s quantity (${now} → ${after}). It stays in the cart because the quantity is still above 0.`;
      } else {
        others = [label(now - 1), label(now)];
        explain = `"itemRemoved" filters ${name} out of the items array, whatever its quantity was.`;
      }
      const q = shuffleWith(label(after), others);
      return { question: `${name} has quantity ${now}. What happens after <code>${a.type}</code>?`, ...q, explain: explain + totals };
    }
    const dispatch = (a) => {
      if (pred.busy) return;
      if (pred.on()) pred.ask({ ...question(a), run: () => realDispatch(a) });
      else realDispatch(a);
    };
    el.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b || "opt" in b.dataset) return;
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
  /* ---------- where data fetching lives: timeline (idea by Akash Paul) ---------- */
  fetchtimeline(el) {
    const plans = {
      effect: { name: "useEffect in the browser", steps: [["HTML (almost empty)", 300, "net"], ["Download JavaScript", 600, "net"], ["Render: spinner", 100, "cpu"], ["useEffect starts fetch", 500, "data"], ["Render with data", 100, "cpu"]], content: 1600,
        note: "The fetch can't start until the JavaScript has loaded and the component has rendered: a waterfall." },
      query: { name: "React Query, returning to the page", steps: [["HTML", 300, "net"], ["Download JavaScript", 600, "net"], ["Render from cache", 100, "cpu"], ["Background refetch (not blocking)", 500, "bg"]], content: 1000,
        note: "Cached data shows instantly on a revisit, and React Query refreshes it in the background. The first visit still behaves like useEffect." },
      loader: { name: "Router loader", steps: [["HTML", 300, "net"], ["JavaScript + fetch in parallel", 600, "data"], ["Render with data", 100, "cpu"]], content: 1000,
        note: "The fetch starts with the navigation, at the same time as the code loads, instead of after the first render." },
      server: { name: "Server Component", steps: [["Server fetches data (next to the DB)", 400, "data"], ["HTML already has the data", 300, "net"], ["JavaScript loads for interactivity", 600, "bg"]], content: 700,
        note: "The data is in the first HTML. JavaScript arrives afterwards only to make the interactive parts work." },
    };
    frame(el, "when does the user see the data?", "Pick a strategy and watch the steps. Times are illustrative, to show the order of events, not measured.", `
      <div class="row">${Object.entries(plans).map(([k, p], i) => `<button class="dbtn ${i === 0 ? "pri" : ""}" data-plan="${k}">${p.name}</button>`).join("")}</div>
      <div class="pane"><div class="tl" data-tl></div><p class="tl-note" data-note></p></div>`);
    const max = 1800;
    let timer = null;
    function show(key) {
      const p = plans[key];
      el.querySelectorAll("[data-plan]").forEach((b) => b.classList.toggle("pri", b.dataset.plan === key));
      let t = 0;
      const rows = p.steps.map(([label, ms, kind]) => {
        const left = (t / max) * 100, width = (ms / max) * 100;
        if (kind !== "bg") t += ms;
        else t += 0;
        return `<div class="tl-row"><span class="tl-label">${esc(label)}</span><span class="tl-track"><i class="tl-bar k-${kind}" style="left:${left}%;width:0" data-w="${width}"></i></span></div>`;
      }).join("");
      $(el, "[data-tl]").innerHTML = rows + `<div class="tl-row"><span class="tl-label"><b>Data visible</b></span><span class="tl-track"><i class="tl-mark" style="left:${(p.content / max) * 100}%"></i><b class="tl-ms" style="left:${(p.content / max) * 100}%">${p.content} ms</b></span></div>`;
      $(el, "[data-note]").textContent = p.note;
      clearTimeout(timer);
      const bars = [...el.querySelectorAll(".tl-bar")];
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      bars.forEach((b, i) => {
        if (reduce) b.style.width = b.dataset.w + "%";
        else timer = setTimeout(() => (b.style.width = b.dataset.w + "%"), 60 + i * 260);
      });
    }
    el.addEventListener("click", (e) => { const k = e.target.closest("[data-plan]")?.dataset.plan; if (k) show(k); });
    show("effect");
  },

  /* ---------- server or client? import tree vs render tree ---------- */
  rsctree(el) {
    const start = () => ({ Tabs: true, Reviews: false, Product: false, AddToCart: true, Price: false, inside: false });
    let s = start();
    const files = ["Tabs", "Reviews", "Product", "AddToCart", "Price"];
    frame(el, "server or client?", "Switch <code>\"use client\"</code> on and off for each file, and choose how <code>Reviews</code> gets into <code>Tabs</code>. The tree shows where each component runs.", `
      <div class="row">${files.map((f) => `<button class="dbtn" data-f="${f}" aria-pressed="false">${f}.js</button>`).join("")}</div>
      <div class="row"><button class="dbtn" data-w="children">Page passes Reviews as children</button><button class="dbtn" data-w="import">Tabs imports Reviews</button><button class="dbtn" data-w="reset">Reset</button></div>
      <div class="panes"><div class="pane"><h4>What's on the screen</h4><div data-tree></div></div>
      <div class="pane"><h4>Code sent to the browser</h4><p data-bundle class="rt-bundle"></p><h4>What to notice</h4><ul data-notes class="rt-notes" aria-live="polite"></ul></div></div>`);
    const paint = () => {
      // a component runs where its creator runs, unless its own file is a "use client" door
      const env = (name, creator) => (s[name] || creator === "client" ? "client" : "server");
      const tabs = env("Tabs", "server"), reviews = env("Reviews", s.inside ? tabs : "server");
      const product = env("Product", "server"), price1 = env("Price", product), add = env("AddToCart", product), price2 = env("Price", add);
      const node = (name, e, why, kids = "") => `<li><code>&lt;${name}&gt;</code> <span class="tag ${e === "client" ? "t-render" : "t-commit"}">${e}</span><small>${why}</small>${kids ? `<ul>${kids}</ul>` : ""}</li>`;
      const why = (name, e, creator) => (s[name] ? "has the directive" : `created by ${creator}`);
      $(el, "[data-tree]").innerHTML = `<ul class="rt">${node("Page", "server", "server by default",
        node("Tabs", tabs, why("Tabs", tabs, "Page"), node("Reviews", reviews, why("Reviews", reviews, s.inside ? "Tabs" : "Page"))) +
        node("Product", product, why("Product", product, "Page"), node("Price", price1, why("Price", price1, "Product")) + node("AddToCart", add, why("AddToCart", add, "Product"), node("Price", price2, why("Price", price2, "AddToCart")))))}</ul>`;
      const sent = [["Tabs", tabs], ["Reviews", reviews], ["Product", product], ["AddToCart", add], ["Price", price1], ["Price", price2]].filter((x) => x[1] === "client").map((x) => x[0] + ".js");
      $(el, "[data-bundle]").textContent = [...new Set(sent)].join(", ") || "Nothing";
      const notes = [];
      if (tabs === "server") notes.push("<b>Error:</b> Tabs uses <code>useState</code>, so it can't run as a Server Component.");
      if (add === "server") notes.push("<b>Error:</b> AddToCart uses <code>onClick</code>, so it can't run as a Server Component.");
      if (reviews === "client") notes.push("<b>Error:</b> Reviews is <code>async</code> and reads the database, so it can't run as a Client Component.");
      if (reviews === "server" && tabs === "client" && !s.inside) notes.push("Reviews is shown inside a Client Component but still runs on the server, because Page created it.");
      if (price1 !== price2) notes.push("Price runs on both sides. It's one file with no directive, so each copy joins the component that uses it.");
      if (product === "client" && s.Product) notes.push("Product became a door, so everything it imports is sent to the browser too.");
      if (add === "client" && !s.AddToCart) notes.push("AddToCart is client code without its own directive, because Product is already behind the door.");
      $(el, "[data-notes]").innerHTML = notes.map((n) => `<li>${n}</li>`).join("");
      el.querySelectorAll("[data-f]").forEach((b) => { const on = s[b.dataset.f]; b.classList.toggle("pri", on); b.setAttribute("aria-pressed", on); });
      $(el, '[data-w="children"]').classList.toggle("pri", !s.inside);
      $(el, '[data-w="import"]').classList.toggle("pri", s.inside);
    };
    el.addEventListener("click", (e) => {
      const f = e.target.closest("[data-f]")?.dataset.f, w = e.target.closest("[data-w]")?.dataset.w;
      if (f) s[f] = !s[f];
      if (w === "reset") s = start();
      else if (w) s.inside = w === "import";
      if (f || w) paint();
    });
    paint();
  },

  /* ---------- "use cache" with a clock ---------- */
  cachelab(el) {
    const HOUR = 60, DAY = 1440;            // minutes; the "hours" profile: revalidate 1 h, expire 1 day
    let now, price, entry, reads;
    frame(el, "a cached price with cacheLife(\"hours\")", "Refresh after 1 hour, expire after 1 day. Visit the page, move the clock, change the price, and watch who waits and who gets an old copy.", `
      <div class="row"><button class="dbtn pri" data-a="visit">Visit the page</button><button class="dbtn" data-a="t30">+30 minutes</button><button class="dbtn" data-a="t1440">+1 day</button></div>
      <div class="row"><button class="dbtn" data-a="none">Raise price, clear nothing</button><button class="dbtn" data-a="update">Raise price + updateTag</button><button class="dbtn" data-a="reval">Raise price + revalidateTag</button><button class="dbtn" data-a="reset">Reset</button></div>
      <div class="panes"><div class="pane"><h4>Right now</h4><pre data-state></pre></div><div class="pane"><h4>What happened</h4><div class="log" data-log aria-live="polite"></div></div></div>`);
    const log = $(el, "[data-log]");
    const clock = () => `day ${Math.floor(now / DAY) + 1}, ${String(Math.floor((now % DAY) / 60)).padStart(2, "0")}:${String(now % 60).padStart(2, "0")}`;
    const status = () => {
      if (!entry) return "empty";
      const age = now - entry.at;
      if (age >= DAY) return "expired";
      return entry.old || age >= HOUR ? "old" : "fresh";
    };
    const read = () => { reads++; entry = { price, at: now, old: false }; };
    const paint = () => {
      $(el, "[data-state]").textContent = `Clock:          ${clock()}\nDatabase:       ₹${price}\nCache:          ${entry ? `₹${entry.price}, ${now - entry.at} min old` : "nothing saved"}\nCache status:   ${status()}\nDatabase reads: ${reads}`;
    };
    const visit = () => {
      const st = status();
      if (st === "fresh") addLog(log, "effect", `Visitor sees ₹${entry.price} at once, from the cache.${entry.price !== price ? " It's out of date: nobody told the cache." : ""}`);
      else if (st === "old") { const shown = entry.price; read(); addLog(log, "cleanup", `Visitor sees ₹${shown} at once (old copy). A fresh copy, ₹${entry.price}, is made in the background for the next visitor.`); }
      else { read(); addLog(log, "render", `Cache ${st}: visitor waits for the database, then sees ₹${entry.price}.`); }
    };
    const reset = () => { now = 540; price = 20; entry = null; reads = 0; log.innerHTML = ""; };
    el.addEventListener("click", (e) => {
      const a = e.target.closest("[data-a]")?.dataset.a;
      if (!a) return;
      if (a === "visit") visit();
      else if (a[0] === "t") { now += Number(a.slice(1)); addLog(log, "commit", `The clock moves to ${clock()}.`); }
      else if (a === "reset") reset();
      else {
        price += 5;
        if (a === "none") addLog(log, "skip", `Database price is now ₹${price}. The cache doesn't know.`);
        if (a === "update") { entry = null; addLog(log, "action", `Price is now ₹${price}. updateTag threw the copy away, so the page reloads with fresh data.`); visit(); }
        if (a === "reval") { if (entry) entry.old = true; addLog(log, "action", `Price is now ₹${price}. revalidateTag marked the copy as old. Visit twice to see what that means.`); }
      }
      paint();
    });
    reset();
    paint();
  },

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
    frame(el, "the React Query cache", `A pretend <code>useQuery({ queryKey: ["books"] })</code> with <code>staleTime: 5s</code> and <code>gcTime: 15s</code> (shortened so you can watch). Mount components, wait, and see when React Query fetches.`, `
      <div class="row"><button class="dbtn pri" data-a="mount">Mount a component using ["books"]</button><button class="dbtn" data-a="focus">Window regains focus</button></div>
      <div class="row"><button class="dbtn" data-a="mutate">Delete a book (mutation + invalidate)</button><button class="dbtn" data-a="unmount">Unmount all components</button></div>
      <div class="panes"><div class="pane"><h4>Cache entry ["books"]</h4><div data-st></div></div>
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
        addLog(log, "effect", `data arrived (${server.length} books); every component using ["books"] re-renders`);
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
        addLog(log, "cleanup", `mutation succeeded on the server → invalidateQueries(["books"])`);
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
    let cabins = [{ id: 1, name: "Atomic Habits", fav: false }, { id: 2, name: "Deep Work", fav: true }, { id: 3, name: "The Pragmatic Programmer", fav: false }];
    const pending = new Set();
    frame(el, "optimistic update", "Click a heart. The screen changes <b>immediately</b>; the pretend server answers 1.2 seconds later.", `
      <div class="row"><label><input type="checkbox" data-fail> Make the server fail</label></div>
      <div class="panes"><div class="pane"><h4>Books</h4><div data-list></div></div><div class="pane"><h4>Timeline</h4><div class="log" data-log></div></div></div>`);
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
