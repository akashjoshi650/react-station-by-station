import os
from svgkit import D

OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "content", "diagrams")
os.makedirs(OUT, exist_ok=True)
figs = {}
BLUE, ORANGE, PURPLE, GREEN, RED, GREY = "#087ea4", "#f97316", "#7c3aed", "#10b981", "#ef4444", "#94a3b8"

# 1. UI = f(state)
d = D(680, 210)
d.box("state", 20, 40, 170, 80, "State (data)|~cart: [mug, lamp]|~isOpen: true", "orange")
d.box("react", 255, 40, 170, 80, "React|calls your components|and updates the DOM", "dark")
d.box("ui", 490, 40, 170, 80, "UI on screen|2 items in cart|panel open", "blue")
d.arrow("state", "react", "render")
d.arrow("react", "ui", "commit")
d.arrow("ui", "state", "user clicks → setState()", sa="b", sb="b", via=[(575, 175), (105, 175)], color=ORANGE)
d.text(340, 25, "You never touch the DOM yourself", size=11, color="#64748b", italic=True)
figs["ui-sync"] = d

# 2. Component tree
d = D(680, 250)
d.box("app", 280, 15, 120, 44, "<App />", "dark")
d.box("h", 60, 100, 120, 44, "<Header />", "blue")
d.box("m", 280, 100, 120, 44, "<TeamList />", "blue")
d.box("f", 500, 100, 120, 44, "<Footer />", "blue")
for i, x in enumerate([150, 280, 410]):
    d.box(f"p{i}", x, 190, 120, 50, f"<ProfileCard />|~name=\"{['Asha','Ravi','Meera'][i]}\"", "green", fs=12)
d.box("o", 545, 190, 115, 50, "<OnlineBadge />|~until={18}", "green", fs=12)
for c in ["h", "m", "f"]:
    d.arrow("app", c)
for i in range(3):
    d.arrow("m", f"p{i}", "props" if i == 1 else "")
d.arrow("f", "o", "props", sa="b", sb="t", ta=0.7)
d.text(90, 180, "Same component,", size=10.5, color="#065f46", anchor="middle")
d.text(90, 194, "3 instances →", size=10.5, color="#065f46", anchor="middle")
figs["component-tree"] = d

# 3. State update flow
d = D(680, 200)
W, G = 118, 19
labels = ["1. Event|user clicks Next", "2. Setter|~setStep(s => s + 1)", "3. Re-render|Steps runs again|with step = 2",
          "4. Compare|new JSX vs old JSX", "5. DOM update|only the text|\"Step 2\" changes"]
styles = ["orange", "orange", "blue", "blue", "green"]
for i, (lab, st) in enumerate(zip(labels, styles)):
    d.box(f"s{i}", 8 + i * (W + G), 50, W, 84, lab, st, fs=11.5)
for i in range(4):
    d.arrow(f"s{i}", f"s{i+1}")
d.text(340, 30, "Each render is a snapshot: within it, `step` is a constant", size=11, color="#64748b", italic=True)
d.arrow("s4", "s0", "user can click again", sa="b", sb="b", via=[(626, 175), (67, 175)], color=GREY, dashed=True, lcolor="#475569")
figs["state-flow"] = d

# 4. Lifting state up
d = D(680, 265)
d.box("app", 220, 15, 240, 70, "<App />|~[expenses, setExpenses] = useState([])|~handleAdd · handleDelete · handleToggle", "dark", fs=12.5)
d.box("form", 30, 170, 170, 60, "<ExpenseForm />|adds expenses", "orange")
d.box("list", 255, 170, 170, 60, "<ExpenseList />|shows expenses", "blue")
d.box("stats", 480, 170, 170, 60, "<Summary />|derives the total", "green")
d.arrow("app", "form", "onAddExpense", sa="b", sb="t", ta=0.25, tb=0.65, color=ORANGE, lx=-10)
d.arrow("form", "app", "onAddExpense(expense)", sa="t", sb="l", ta=0.3, tb=0.75, via=[(81, 68)], color=ORANGE, dashed=True, ly=0, lx=0)
d.arrow("app", "list", "expenses + handlers", sa="b", sb="t", color=BLUE)
d.arrow("app", "stats", "expenses", sa="b", sb="t", ta=0.8, tb=0.4, color=GREEN)
d.text(340, 255, "data flows down as props · change requests flow up as callbacks", size=10.5, color="#64748b", italic=True)
figs["lifting-state"] = d

# 5. Render cycle
d = D(680, 290)
d.box("trig", 10, 30, 130, 92, "1. Trigger|initial render|or state update", "orange")
d.box("rend", 175, 30, 200, 92, "2. Render phase|components are called|new virtual DOM is built|and diffed (reconciliation)", "blue")
d.box("comm", 410, 30, 135, 92, "3. Commit phase|react-dom updates|the real DOM", "green")
d.box("paint", 580, 30, 90, 92, "4. Paint|browser|draws pixels", "grey")
d.arrow("trig", "rend"); d.arrow("rend", "comm"); d.arrow("comm", "paint")
d.text(275, 140, "pure · can be paused & resumed (concurrent)", size=10, color=BLUE, italic=True)
d.text(477, 140, "synchronous · all at once", size=10, color="#065f46", italic=True)
d.region(10, 160, 660, 120, "INSIDE THE RENDER PHASE", BLUE)
xs = [25, 190, 355, 520]
labs = ["Component instances|that triggered the update|+ all their children", "New React element tree|(\"virtual DOM\")",
        "Fiber reconciler|diffs new tree|against current fiber tree", "List of DOM changes|insert · update · delete"]
for i, (x, l) in enumerate(zip(xs, labs)):
    d.box(f"r{i}", x, 190, 140, 76, l, "white", fs=11.5)
for i in range(3):
    d.arrow(f"r{i}", f"r{i+1}")
figs["render-cycle"] = d

# 6. Diffing
d = D(680, 260)
d.region(10, 10, 320, 240, "SAME POSITION, SAME TYPE", GREEN)
d.region(350, 10, 320, 240, "SAME POSITION, DIFFERENT TYPE", RED)
d.box("a1", 30, 45, 120, 40, "<div>", "grey"); d.box("a2", 30, 120, 120, 55, "<SearchBar/>|~state: \"hi\"", "blue", fs=11.5)
d.box("b1", 190, 45, 120, 40, "<div>", "grey"); d.box("b2", 190, 120, 120, 55, "<SearchBar/>|~state: \"hi\"", "green", fs=11.5)
d.arrow("a1", "a2"); d.arrow("b1", "b2")
d.arrow("a2", "b2", "kept", color=GREEN)
d.text(170, 205, "DOM node and state are KEPT;", size=10.5, color="#065f46")
d.text(170, 220, "only changed props are updated", size=10.5, color="#065f46")
d.box("c1", 370, 45, 120, 40, "<div>", "grey"); d.box("c2", 370, 120, 120, 55, "<SearchBar/>|~state: \"hi\"", "blue", fs=11.5)
d.box("d1", 530, 45, 120, 40, "<section>", "red"); d.box("d2", 530, 120, 120, 55, "<SearchBar/>|~state: \"\"", "red", fs=11.5)
d.arrow("c1", "c2"); d.arrow("d1", "d2")
d.arrow("c1", "d1", "replaced", color=RED)
d.text(510, 205, "Element and ALL children destroyed;", size=10.5, color="#7f1d1d")
d.text(510, 220, "state reset. Same if the key changes.", size=10.5, color="#7f1d1d")
figs["diffing"] = d

# 7. Effect lifecycle
d = D(680, 250)
rows = [("MOUNT", ["render", "commit", "paint", "effect runs"], [None, None, None, "green"]),
        ("UPDATE|deps changed", ["render", "commit", "paint", "cleanup (old)", "effect (new)"], [None, None, None, "orange", "green"]),
        ("UNMOUNT", ["cleanup"], ["orange"])]
y = 20
for ri, (lab, steps, cols) in enumerate(rows):
    d.box(f"l{ri}", 10, y, 105, 52, lab, "dark", fs=12)
    x = 130
    prev = None
    for si, (s, c) in enumerate(zip(steps, cols)):
        w = 80 if c is None else 110
        d.box(f"r{ri}{si}", x, y + 6, w, 40, s, c or "grey", fs=12)
        if prev:
            d.arrow(prev, f"r{ri}{si}")
        prev = f"r{ri}{si}"
        x += w + 14
    y += 75
d.text(340, 242, "Effects run AFTER the browser paints, so they never block the UI from showing", size=10.5, color="#64748b", italic=True)
figs["effect-lifecycle"] = d

# 8. useReducer flow
d = D(680, 245)
d.box("ev", 15, 40, 140, 70, "Event handler|in a component", "orange")
d.box("red", 270, 30, 160, 90, "reducer(state, action)|pure function|returns NEXT state", "dark")
d.box("ns", 525, 40, 140, 70, "Next state|stored by React", "green")
d.box("cur", 270, 160, 160, 52, "Current state", "grey")
d.box("ui", 525, 160, 140, 52, "Re-render with|new state", "blue")
d.arrow("ev", "red", "~dispatch(action)", color=ORANGE)
d.arrow("cur", "red", "", sa="t", sb="b")
d.arrow("red", "ns")
d.arrow("ns", "ui")
d.arrow("ui", "ev", "next interaction", sa="b", sb="b", tb=0.12, via=[(595, 230), (32, 230)], color=GREY, dashed=True, lcolor="#475569")
d.text(45, 132, "{ type: \"newAnswer\",", size=10, color="#7c2d12", mono=True, anchor="start")
d.text(45, 146, "  payload: 2 }", size=10, color="#7c2d12", mono=True, anchor="start")
figs["reducer-flow"] = d

# 9. Router
d = D(680, 300)
d.box("url", 20, 15, 640, 40, "", "white")
segs = [("/app", 30, 80, "orange"), ("/recipes", 120, 100, "blue"), ("/42", 230, 60, "purple"), ("?servings=4", 300, 200, "green")]
for i, (s, x, w, c) in enumerate(segs):
    d.box(f"u{i}", x, 21, w, 28, "~" + s, c, r=5, fs=12)
d.text(590, 40, "← the URL", size=11, color="#64748b")
d.box("lay", 20, 110, 250, 175, "", "orange")
d.text(30, 128, "<AppLayout />  path=\"app\"", size=11, color="#7c2d12", anchor="start", mono=True)
d.box("side", 35, 140, 220, 130, "", "white")
d.text(45, 158, "<Sidebar />", size=11, color="#334155", anchor="start", mono=True)
d.box("out", 50, 170, 190, 85, "<Outlet />|renders the matching|child route here:|~<Recipe />  path=\"recipes/:id\"", "blue", fs=11.5)
d.box("par", 330, 125, 330, 60, "useParams()|~→ { id: \"42\" }", "purple")
d.box("sp", 330, 215, 330, 60, "useSearchParams()|~→ searchParams.get(\"servings\") === \"4\"", "green")
d.arrow("u0", "lay", "", sa="b", sb="t", tb=0.2, color=ORANGE)
d.arrow("u1", "out", "", sa="b", sb="r", via=[(170, 92), (292, 92), (292, 212.5)], color=BLUE)
d.arrow("u2", "par", "", sa="b", sb="t", tb=0.15, color=PURPLE, via=[(260, 72), (380, 72)])
d.arrow("u3", "sp", "", sa="b", sb="t", tb=0.85, color=GREEN, via=[(400, 62), (610, 62)])
figs["router"] = d

# 10. Context
d = D(680, 290)
d.region(10, 10, 320, 270, "WITHOUT CONTEXT: PROP DRILLING", RED)
d.region(350, 10, 320, 270, "WITH CONTEXT", GREEN)
names = ["<App />|~user", "<Layout />|passes user", "<Sidebar />|passes user", "<Avatar />|uses user"]
for i, n in enumerate(names):
    d.box(f"p{i}", 95, 35 + i * 62, 150, 44, n, "dark" if i == 0 else ("blue" if i == 3 else "grey"), fs=11.5)
for i in range(3):
    d.arrow(f"p{i}", f"p{i+1}", "~user={user}", color=RED)
d.box("prov", 400, 35, 220, 44, "<UserProvider value={user}>", "green", fs=11.5)
names2 = ["<Layout />", "<Sidebar />", "<Avatar />|~useContext(UserContext)"]
for i, n in enumerate(names2):
    d.box(f"q{i}", 435, 97 + i * 62, 150, 44, n, "blue" if i == 2 else "grey", fs=11.5)
d.arrow("prov", "q0"); d.arrow("q0", "q1"); d.arrow("q1", "q2")
d.arrow("prov", "q2", "direct", sa="r", sb="r", via=[(648, 57), (648, 243)], color=GREEN)
figs["context"] = d

# 11. Redux flow
d = D(680, 290)
d.box("ui", 20, 110, 150, 70, "Component|event handler", "blue")
d.box("mw", 255, 15, 170, 70, "Middleware (thunk)|async work, e.g. fetch", "purple")
d.box("api", 510, 15, 150, 70, "External API", "grey")
d.box("store", 255, 150, 170, 120, "", "dark")
d.text(340, 172, "STORE", size=12, color="#ffffff", weight="700")
d.box("r1", 270, 185, 140, 32, "accountReducer", "cyan", fs=11.5)
d.box("r2", 270, 225, 140, 32, "customerReducer", "cyan", fs=11.5)
d.box("st", 510, 185, 150, 70, "Global state|~{ account, customer }", "green")
d.arrow("ui", "mw", "~dispatch(thunk)", sa="t", sb="l", via=[(95, 50)], color=PURPLE)
d.arrow("mw", "api", "", both=True, color=GREY)
d.arrow("mw", "store", "~dispatch(action)", sa="b", sb="t", color=PURPLE)
d.arrow("ui", "store", "~dispatch(action)", sa="r", sb="l", ta=0.8, tb=0.4, color=BLUE, ly=8)
d.arrow("store", "st", "new state", sa="r", sb="l", ta=0.6)
d.arrow("st", "ui", "~useSelector() → re-render", sa="b", sb="b", via=[(585, 282), (95, 282)], color=GREEN, ly=0)
figs["redux-flow"] = d

# 12. React Query
d = D(680, 300)
d.box("c1", 15, 20, 175, 56, "<BookList />|~useQuery(['books'])", "blue", fs=11.5)
d.box("c2", 15, 96, 175, 56, "<ReadingStats />|~useQuery(['books'])", "blue", fs=11.5)
d.box("c3", 15, 200, 175, 66, "<DeleteButton />|~useMutation(deleteBook)", "orange", fs=11.5)
d.box("cache", 265, 20, 190, 160, "", "dark")
d.text(360, 42, "QUERY CACHE", size=12, color="#ffffff", weight="700")
d.box("k1", 280, 55, 160, 48, "['books']|fresh → serve from cache", "green", fs=11)
d.box("k2", 280, 115, 160, 48, "['books', 'reading', 1]|stale → refetch in bg", "orange", fs=11)
d.box("srv", 525, 60, 140, 80, "Server|Supabase / API", "grey")
d.arrow("c1", "cache", "", sa="r", sb="l", tb=0.25)
d.arrow("c2", "cache", "", sa="r", sb="l", tb=0.55)
d.arrow("cache", "srv", "fetch once,|deduplicated", sa="r", sb="l", ta=0.35, tb=0.3, color=GREY, lcolor="#475569")
d.arrow("srv", "cache", "data", sa="l", sb="r", ta=0.75, tb=0.6, color=GREEN)
d.arrow("c3", "srv", "1. mutate()", sa="r", sb="b", ta=0.3, via=[(595, 219.8)], color=ORANGE, lx=120)
d.arrow("c3", "cache", "2. onSuccess → invalidateQueries(['books'])", sa="r", sb="b", ta=0.8, via=[(360, 252.8)], color=ORANGE, lx=40, ly=16)
figs["react-query"] = d

# 13. Server vs client components
d = D(680, 300)
d.box("page", 260, 15, 160, 46, "page.js|Server", "dark")
d.box("hdr", 30, 105, 150, 46, "<Header />|Server", "dark")
d.box("list", 260, 105, 160, 46, "<PostList />|Server · awaits DB", "dark")
d.box("filt", 500, 105, 150, 46, "<Filter />|Client · onClick", "cyan")
d.box("card", 165, 200, 150, 46, "<PostCard />|Server", "dark")
d.box("res", 360, 200, 170, 46, "<LikeButton />|Client · useState", "cyan")
d.box("db", 30, 200, 100, 46, "Database", "grey")
d.arrow("page", "hdr"); d.arrow("page", "list"); d.arrow("page", "filt", "~props")
d.arrow("list", "card"); d.arrow("list", "res", "~serialisable props", lx=25)
d.arrow("list", "db", "", sa="b", sb="t", ta=0.1, via=[(276, 175), (80, 175)], color=GREY, dashed=True)
d.box("lg1", 20, 268, 14, 14, "", "dark", r=3); d.text(40, 280, "Server Component — runs on the server, sends 0 KB of JS", size=10.5, anchor="start", color="#334155")
d.box("lg2", 380, 268, 14, 14, "", "cyan", r=3); d.text(400, 280, "\"use client\" — hydrated & interactive", size=10.5, anchor="start", color="#334155")
figs["rsc"] = d

# 14. Where should state live
d = D(680, 430)
qs = ["Does it come from a server / API?", "Can it be computed from other state or props?", "Should the UI update when it changes?",
      "Is it needed by only one component?", "Is it needed by a few related components?"]
ans = ["Server state → React Query / Next.js", "Derive it during render (no state)", "Not really state → useRef",
       "Local state → useState in that component", "Lift it up to their closest common parent"]
for i, (q, a) in enumerate(zip(qs, ans)):
    y = 15 + i * 78
    d.box(f"q{i}", 20, y, 330, 48, q, "white", r=24, fs=12)
    d.box(f"a{i}", 430, y, 235, 48, a, "green", fs=11.5)
    d.arrow(f"q{i}", f"a{i}", "YES" if i != 2 else "NO", color=GREEN)
for i in range(4):
    d.arrow(f"q{i}", f"q{i+1}", "NO" if i != 2 else "YES", sa="b", sb="t", color=RED)
d.box("g", 430, 393, 235, 32, "Global state → Context / Redux / Zustand", "purple", fs=11)
d.line([(185, 375), (185, 409), (430, 409)], "NO — many components", color=PURPLE)
figs["state-placement"] = d

# 15. Re-render cascade
d = D(680, 260)
d.box("app", 270, 15, 140, 50, "<App />|⚡ state changed", "orange")
d.box("hd", 60, 105, 130, 44, "<Header />|re-renders", "orange", fs=12)
d.box("mn", 275, 105, 130, 44, "<Main />|re-renders", "orange", fs=12)
d.box("ar", 490, 105, 150, 44, "memo(<Archive />)|props same → SKIPPED", "grey", fs=11.5)
d.box("ls", 200, 195, 130, 44, "<List />|re-renders", "orange", fs=12)
d.box("ft", 350, 195, 130, 44, "<Footer />|re-renders", "orange", fs=12)
d.box("ai", 510, 195, 130, 44, "<ArchiveItem />|skipped too", "grey", fs=12)
for c in ["hd", "mn", "ar"]:
    d.arrow("app", c)
d.arrow("mn", "ls"); d.arrow("mn", "ft"); d.arrow("ar", "ai", color=GREY, dashed=True)
figs["rerender"] = d

# 16. Compound components
d = D(680, 250)
d.region(15, 15, 650, 225, "<Modal>  — owns openName state, shares open() / close() via ModalContext", PURPLE, "#faf8ff")
d.box("o", 40, 55, 270, 70, "<Modal.Open opens=\"product-form\">|clones its child and adds|~onClick={() => open(\"product-form\")}", "purple", fs=11.5)
d.box("w", 370, 55, 270, 70, "<Modal.Window name=\"product-form\">|renders only when open,|into document.body (portal)", "purple", fs=11.5)
d.box("btn", 90, 165, 170, 50, "<Button>|Add new product", "blue", fs=11.5)
d.box("frm", 420, 165, 170, 50, "<CreateProductForm />|gets onCloseModal", "blue", fs=11.5)
d.arrow("o", "btn", "child"); d.arrow("w", "frm", "child")
d.arrow("o", "w", "shared context", color=PURPLE, both=True)
figs["compound"] = d

# 17. Auth flow
d = D(680, 260)
d.box("lf", 15, 20, 140, 62, "<LoginForm />|email + password", "blue")
d.box("um", 185, 20, 140, 62, "useLogin()|~useMutation", "orange")
d.box("sb", 355, 20, 150, 62, "Supabase Auth|signInWithPassword", "grey")
d.box("ss", 535, 20, 130, 62, "Session saved|in localStorage", "green")
d.arrow("lf", "um"); d.arrow("um", "sb"); d.arrow("sb", "ss")
d.box("cache", 455, 150, 210, 62, "onSuccess:|~setQueryData(['user'], user)|~navigate('/dashboard')", "orange", fs=11.5)
d.arrow("ss", "cache", "", sa="b", sb="t", tb=0.7)
d.box("pr", 200, 150, 190, 62, "<ProtectedRoute>|~useUser() → isAuthenticated?", "dark", fs=12)
d.arrow("cache", "pr")
d.box("ok", 15, 135, 140, 40, "YES → render app", "green", fs=11.5)
d.box("no", 15, 195, 140, 40, "NO → /login", "red", fs=11.5)
d.arrow("pr", "ok", "", sa="l", sb="r", ta=0.3, color=GREEN)
d.arrow("pr", "no", "", sa="l", sb="r", ta=0.75, color=RED)
figs["auth-flow"] = d

# 18. Next.js request
d = D(680, 290)
d.text(10, 18, "FIRST VISIT", size=10.5, color=BLUE, anchor="start", weight="700")
steps = [("Browser|GET /account", "grey"), ("middleware / proxy|auth check", "purple"), ("Server Components|render, await data", "dark"),
         ("HTML streamed|Suspense → loading.js", "blue"), ("Hydration|client comps go live", "cyan")]
for i, (s, c) in enumerate(steps):
    d.box(f"s{i}", 10 + i * 136, 30, 120, 70, s, c, fs=11.5)
for i in range(4):
    d.arrow(f"s{i}", f"s{i+1}")
d.box("db", 278, 140, 120, 40, "Database / API", "grey", fs=11.5)
d.arrow("s2", "db", "", both=True, color=GREY)
d.text(10, 210, "LATER NAVIGATION  (<Link> click)", size=10.5, color=GREEN, anchor="start", weight="700")
steps2 = [("<Link href=\"/posts\">|click", "grey"), ("Server renders|only new segments", "dark"), ("RSC payload|(not full HTML)", "blue"), ("React merges it|layouts & state kept", "green")]
for i, (s, c) in enumerate(steps2):
    d.box(f"n{i}", 10 + i * 170, 222, 150, 60, s, c, fs=11.5)
for i in range(3):
    d.arrow(f"n{i}", f"n{i+1}")
figs["next-request"] = d

# 19. Quiz status machine
d = D(680, 230)
st = [("loading", 15, "grey"), ("ready", 200, "blue"), ("active", 385, "orange"), ("finished", 565, "green")]
for n, x, c in st:
    d.box(n, x, 80, 110, 56, n, c, fs=13)
d.box("error", 15, 175, 110, 44, "error", "red", fs=13)
d.arrow("loading", "ready", "~dataReceived", color=BLUE, ly=-14)
d.arrow("loading", "error", "~dataFailed", color=RED)
d.arrow("ready", "active", "~start", color=ORANGE, ly=-14)
d.arrow("active", "finished", "~finish", color=GREEN, ly=-14)
d.line([(415, 80), (415, 35), (465, 35), (465, 80)], "~newAnswer · nextQuestion · tick", color=ORANGE)
d.arrow("finished", "ready", "~restart", sa="b", sb="b", via=[(620, 175), (255, 175)], color=PURPLE)
figs["quiz-status"] = d

# 20. Immer
d = D(680, 230)
d.box("old", 15, 60, 170, 100, "Current state|~{ balance: 500,|~  loan: 0 }", "grey")
d.box("draft", 255, 40, 180, 140, "Draft (tracing paper)|~state.balance += 100|you write \"mutating\"|code here", "orange")
d.box("new", 505, 60, 160, 100, "New state|~{ balance: 600,|~  loan: 0 }", "green")
d.arrow("old", "draft", "Immer copies", color=GREY, lcolor="#475569")
d.arrow("draft", "new", "produces", color=GREEN)
d.text(100, 190, "original is never changed", size=10.5, color="#64748b", italic=True)
d.text(585, 190, "a brand-new object", size=10.5, color="#065f46", italic=True)
figs["immer"] = d

# 21. createSlice anatomy
d = D(680, 280)
d.box("in", 15, 20, 290, 240, "", "white")
d.text(160, 42, "You write: createSlice({ … })", size=12, color="#0f172a", weight="700")
d.box("i1", 35, 58, 250, 40, "~name: \"watchlist\"", "blue", fs=12)
d.box("i2", 35, 108, 250, 40, "~initialState: { movies: [] }", "blue", fs=12)
d.box("i3", 35, 158, 250, 84, "~reducers: {|~  addMovie(state, action) {…},|~  removeMovie(state, action) {…}|~}", "blue", fs=12)
d.box("o1", 395, 40, 270, 90, "slice.actions|~addMovie(x) →|~{ type: \"watchlist/addMovie\", payload: x }", "green", fs=12)
d.box("o2", 395, 160, 270, 80, "slice.reducer|one reducer function|→ add to configureStore", "purple", fs=12)
d.arrow("in", "o1", "generates", sa="r", sb="l", ta=0.32, color=GREEN)
d.arrow("in", "o2", "generates", sa="r", sb="l", ta=0.75, color=PURPLE)
figs["slice-anatomy"] = d

# 22. Thunk flow
d = D(680, 270)
d.box("c", 15, 30, 140, 64, "Component|~dispatch(fetchAddress())", "blue", fs=11.5)
d.box("t", 215, 30, 190, 64, "Thunk|async function", "purple")
d.box("api", 480, 30, 185, 64, "API / browser|geolocation, fetch", "grey")
d.box("s", 215, 175, 190, 72, "Store → reducers|update status & data", "dark")
d.box("ui", 15, 175, 140, 72, "UI re-renders|spinner → address", "green")
d.arrow("c", "t", "")
d.arrow("t", "api", "await", both=True, color=GREY, lcolor="#475569")
d.arrow("t", "s", "~1. pending", sa="b", sb="t", ta=0.2, tb=0.2, color=ORANGE, lx=-8)
d.arrow("t", "s", "~2. fulfilled / rejected", sa="b", sb="t", ta=0.75, tb=0.75, color=GREEN, lx=30)
d.arrow("s", "ui", "~useSelector")
figs["thunk-flow"] = d

# 23. Choosing a state tool
d = D(680, 300)
d.region(15, 15, 650, 130, "UI STATE (lives in the browser)", BLUE)
d.box("us", 35, 50, 140, 70, "useState|one component", "blue", fs=12)
d.box("ur", 190, 50, 140, 70, "useReducer|complex local", "blue", fs=12)
d.box("cx", 345, 50, 140, 70, "Context|shared, rarely changes", "purple", fs=12)
d.box("rx", 500, 50, 145, 70, "Redux / Zustand|shared, changes often", "orange", fs=12)
d.region(15, 165, 650, 120, "SERVER STATE AND URL STATE", GREEN)
d.box("rq", 35, 200, 290, 66, "React Query / RTK Query|fetch, cache, refetch, mutations", "green", fs=12)
d.box("url", 355, 200, 290, 66, "URL params|shareable state: filters, page, id", "grey", fs=12)
d.line([(35, 135), (645, 135)], "local  →  global", color=GREY, lcolor="#475569")
figs["state-tools"] = d

# 24. Import tree vs render tree
d = D(760, 380)
d.region(10, 10, 360, 320, "IMPORT TREE: which file imports which", GREY)
d.region(390, 10, 360, 320, "RENDER TREE: what is shown inside what", GREY)
d.box("ip", 135, 42, 110, 40, "Page.js", "dark", fs=12)
d.box("it", 25, 120, 100, 48, "Tabs.js|~\"use client\"", "cyan", fs=12)
d.box("ir", 140, 120, 100, 48, "Reviews.js|reads the DB", "dark", fs=12)
d.box("id", 255, 120, 100, 48, "Product.js", "dark", fs=12)
d.box("ia", 145, 205, 110, 48, "AddToCart.js|~\"use client\"", "cyan", fs=12)
d.box("ipr", 200, 280, 110, 40, "Price.js|no directive", "white", fs=12)
for c in ["it", "ir", "id"]:
    d.arrow("ip", c)
d.arrow("id", "ia", ta=0.25, tb=0.7); d.arrow("id", "ipr", ta=0.75, tb=0.8); d.arrow("ia", "ipr", tb=0.3)
d.box("rp", 515, 42, 110, 40, "<Page />", "dark", fs=12)
d.box("rt", 410, 120, 120, 40, "<Tabs>", "cyan", fs=12)
d.box("rr", 410, 205, 120, 48, "<Reviews />|passed as children", "dark", fs=11.5)
d.box("rd", 600, 120, 120, 40, "<Product />", "dark", fs=12)
d.box("rpr", 560, 205, 80, 48, "<Price />|server", "dark", fs=11.5)
d.box("ra", 652, 205, 88, 40, "<AddToCart />", "cyan", fs=11)
d.box("rpr2", 652, 280, 88, 42, "<Price />|client", "cyan", fs=11.5)
d.arrow("rp", "rt"); d.arrow("rp", "rd"); d.arrow("rt", "rr", color=ORANGE)
d.arrow("rd", "rpr"); d.arrow("rd", "ra"); d.arrow("ra", "rpr2")
d.box("l1", 20, 348, 14, 14, "", "dark", r=3); d.text(40, 360, "Server: code stays on the server", size=11, anchor="start", color="#334155")
d.box("l2", 265, 348, 14, 14, "", "cyan", r=3); d.text(285, 360, "Client: code is sent to the browser", size=11, anchor="start", color="#334155")
d.box("l3", 525, 348, 14, 14, "", "white", r=3); d.text(545, 360, "Shared: joins whoever imports it", size=11, anchor="start", color="#334155")
figs["import-vs-render"] = d

# 25. Static, cached and live parts of one page
d = D(700, 290)
d.region(15, 15, 300, 225, "THE PAGE", GREY)
d.box("s", 35, 45, 260, 46, "Heading and menu|static: plain JSX", "green", fs=12.5)
d.box("c", 35, 105, 260, 52, "Product list|~\"use cache\"", "blue", fs=12.5)
d.box("l", 35, 172, 260, 52, "Live stock|inside <Suspense>", "orange", fs=12.5, dashed=True)
d.box("shell", 470, 55, 210, 70, "Static shell|ready before the visit,|sent at once", "dark")
d.box("req", 470, 163, 210, 70, "At request time|runs for each visit,|streams in after", "orange")
d.arrow("s", "shell", "", sa="r", sb="l", tb=0.35, color=GREEN)
d.arrow("c", "shell", "", sa="r", sb="l", tb=0.7, color=BLUE)
d.arrow("l", "shell", "only the fallback", sa="r", sb="b", ta=0.2, tb=0.12, via=[(495, 182.4)][:0], color=GREY, dashed=True, lcolor="#475569")
d.arrow("l", "req", "", sa="r", sb="l", ta=0.7, tb=0.65, color=ORANGE)
d.text(350, 270, "Cached or static → in the shell.   Not cached → streamed.", size=12, color="#334155", weight="700")
figs["cache-page"] = d

for name, dd in figs.items():
    open(os.path.join(OUT, name + ".svg"), "w").write(dd.svg())
print(len(figs), "diagrams written")
