import { useState, useEffect, useCallback, createContext, useContext } from "react";

// ── Config ────────────────────────────────────────────────────────────────────
const API_BASE = "http://localhost:5000/api";

// ── API Helper ────────────────────────────────────────────────────────────────
const api = async (endpoint, options = {}, token = null) => {
  const headers = { "Content-Type": "application/json" };
  if (token) headers["Authorization"] = `Bearer ${token}`;
  const res = await fetch(`${API_BASE}${endpoint}`, { ...options, headers });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Request failed");
  return data;
};

// ── Auth Context ──────────────────────────────────────────────────────────────
const AuthContext = createContext(null);
const useAuth = () => useContext(AuthContext);

function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem("troski_token"));
  const [driver, setDriver] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (token) {
      api("/auth/me", {}, token)
        .then(d => setDriver(d.driver))
        .catch(() => { setToken(null); localStorage.removeItem("troski_token"); })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, [token]);

  const login = async (phone, password) => {
    const data = await api("/auth/login", { method: "POST", body: JSON.stringify({ phone, password }) });
    setToken(data.token);
    setDriver(data.driver);
    localStorage.setItem("troski_token", data.token);
    return data;
  };

  const logout = async () => {
    try { await api("/auth/logout", { method: "POST" }, token); } catch (_) {}
    setToken(null); setDriver(null);
    localStorage.removeItem("troski_token");
  };

  return (
    <AuthContext.Provider value={{ token, driver, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

// ── Colours ───────────────────────────────────────────────────────────────────
const C = {
  navy: "#0D1B2A", navyLight: "#1B2E42", gold: "#F5A623", goldDim: "#C4841C",
  green: "#2ECC71", red: "#E74C3C", white: "#FFFFFF", grey: "#8A99AA",
  greyLight: "#B0BEC5", card: "#162030",
};

// ── Shared UI ─────────────────────────────────────────────────────────────────
const Spinner = ({ size = 24, color = C.gold }) => (
  <div style={{ width: size, height: size, border: `3px solid ${color}33`, borderTop: `3px solid ${color}`, borderRadius: "50%", animation: "spin 0.8s linear infinite" }} />
);

const ErrorMsg = ({ msg, onRetry }) => (
  <div style={{ padding: 16, textAlign: "center" }}>
    <p style={{ color: C.red, fontSize: 13, marginBottom: 8 }}>⚠ {msg}</p>
    {onRetry && <button onClick={onRetry} style={{ background: C.gold, border: "none", borderRadius: 8, padding: "8px 16px", color: C.navy, fontWeight: 700, cursor: "pointer", fontSize: 13 }}>Retry</button>}
  </div>
);

const EmptyState = ({ icon, msg }) => (
  <div style={{ padding: 32, textAlign: "center" }}>
    <div style={{ fontSize: 32, marginBottom: 8 }}>{icon}</div>
    <p style={{ color: C.grey, fontSize: 13 }}>{msg}</p>
  </div>
);

// ── Login Screen ──────────────────────────────────────────────────────────────
function LoginScreen() {
  const { login } = useAuth();
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async () => {
    if (!phone || !password) return setError("Enter phone and password.");
    setLoading(true); setError("");
    try { await login(phone, password); }
    catch (e) { setError(e.message); }
    finally { setLoading(false); }
  };

  const inp = { width: "100%", background: C.card, border: "1px solid #1e3048", borderRadius: 12, padding: "14px 16px", color: C.white, fontSize: 15, outline: "none", boxSizing: "border-box" };

  return (
    <div style={{ padding: "60px 24px 24px" }}>
      <div style={{ marginBottom: 36 }}>
        <h1 style={{ color: C.gold, fontSize: 36, fontWeight: 800 }}>Troski</h1>
        <p style={{ color: C.grey, fontSize: 14, marginTop: 4 }}>Driver Portal · Adinkra Express</p>
      </div>
      <p style={{ color: C.white, fontSize: 22, fontWeight: 700, marginBottom: 24 }}>Welcome back 👋</p>
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <div>
          <p style={{ color: C.grey, fontSize: 12, marginBottom: 6, fontWeight: 600 }}>PHONE NUMBER</p>
          <input style={inp} value={phone} placeholder="0244000001" onChange={e => setPhone(e.target.value)} onKeyDown={e => e.key === "Enter" && handleLogin()} />
        </div>
        <div>
          <p style={{ color: C.grey, fontSize: 12, marginBottom: 6, fontWeight: 600 }}>PASSWORD</p>
          <input style={inp} type="password" value={password} placeholder="••••••••" onChange={e => setPassword(e.target.value)} onKeyDown={e => e.key === "Enter" && handleLogin()} />
        </div>
        {error && <p style={{ color: C.red, fontSize: 13 }}>⚠ {error}</p>}
        <button onClick={handleLogin} disabled={loading} style={{ background: `linear-gradient(135deg, ${C.gold}, ${C.goldDim})`, border: "none", borderRadius: 14, padding: 16, color: C.navy, fontWeight: 800, fontSize: 16, cursor: "pointer", marginTop: 8, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
          {loading ? <Spinner size={20} color={C.navy} /> : "Login"}
        </button>
      </div>
      <p style={{ color: C.grey, fontSize: 12, textAlign: "center", marginTop: 24 }}>Test: 0244000001 / password123</p>
    </div>
  );
}

// ── Toast ─────────────────────────────────────────────────────────────────────
function Toast({ msg, onClose }) {
  useEffect(() => { const t = setTimeout(onClose, 3500); return () => clearTimeout(t); }, []);
  return (
    <div style={{ position: "fixed", top: 20, left: "50%", transform: "translateX(-50%)", background: C.green, color: C.white, padding: "12px 24px", borderRadius: 12, fontWeight: 700, fontSize: 14, zIndex: 1000, boxShadow: "0 8px 32px rgba(46,204,113,0.4)", whiteSpace: "nowrap", animation: "slideDown 0.3s ease" }}>
      ✓ {msg}
    </div>
  );
}

// ── Transaction Row ───────────────────────────────────────────────────────────
function TxRow({ tx }) {
  const icons = { momo: "📱", qr: "▣", ussd: "#", cash: "💵" };
  const time = new Date(tx.createdAt).toLocaleTimeString("en-GH", { hour: "2-digit", minute: "2-digit" });
  return (
    <div style={{ background: C.card, borderRadius: 12, padding: "12px 16px", marginBottom: 8, display: "flex", justifyContent: "space-between", alignItems: "center", border: "1px solid #1e3048" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <div style={{ width: 36, height: 36, borderRadius: 10, background: tx.status === "success" ? C.green + "22" : C.gold + "22", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16 }}>
          {icons[tx.method] || "💳"}
        </div>
        <div>
          <p style={{ color: C.white, fontSize: 13, fontWeight: 600 }}>{tx.route || "Payment"}</p>
          <p style={{ color: C.grey, fontSize: 11 }}>{time} · {tx.method?.toUpperCase()}</p>
        </div>
      </div>
      <div style={{ textAlign: "right" }}>
        <p style={{ color: tx.status === "success" ? C.green : C.gold, fontSize: 15, fontWeight: 700 }}>+GHS {tx.amount?.toFixed(2)}</p>
        <p style={{ color: C.grey, fontSize: 10, textTransform: "uppercase" }}>{tx.status}</p>
      </div>
    </div>
  );
}

// ── Home Screen ───────────────────────────────────────────────────────────────
function HomeScreen({ setScreen, toast }) {
  const { token, driver, logout } = useAuth();
  const [summary, setSummary] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const [s, t] = await Promise.all([api("/earnings/summary", {}, token), api("/transactions?limit=3", {}, token)]);
      setSummary(s.summary); setTransactions(t.transactions);
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }, [token]);

  useEffect(() => { load(); }, [load]);

  const toggleStatus = async () => {
    try { const d = await api("/drivers/status", { method: "PATCH" }, token); toast(d.message); }
    catch (_) { toast("Failed to update status"); }
  };

  const initials = driver?.name?.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase() || "??";
  const todayTotal = summary?.today?.total || 0;
  const todayTrips = summary?.today?.trips || 0;
  const weekTotal = summary?.week?.total || 0;

  if (loading) return <div style={{ padding: 40, display: "flex", justifyContent: "center" }}><Spinner /></div>;
  if (error) return <ErrorMsg msg={error} onRetry={load} />;

  return (
    <div>
      <div style={{ padding: "16px 24px 0", display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <p style={{ color: C.grey, fontSize: 13 }}>Good morning,</p>
          <h2 style={{ color: C.white, fontSize: 22, fontWeight: 700 }}>{driver?.name?.split(" ")[0]} 👋</h2>
        </div>
        <button onClick={logout} style={{ width: 44, height: 44, borderRadius: "50%", background: `linear-gradient(135deg, ${C.gold}, ${C.goldDim})`, border: "none", cursor: "pointer", fontSize: 15, fontWeight: 700, color: C.navy }} title="Tap to logout">{initials}</button>
      </div>

      <div style={{ padding: "20px 24px 0" }}>
        <div style={{ background: `linear-gradient(135deg, ${C.gold}, ${C.goldDim})`, borderRadius: 20, padding: "24px 24px 20px", position: "relative", overflow: "hidden" }}>
          <div style={{ position: "absolute", right: -20, top: -20, width: 120, height: 120, borderRadius: "50%", background: "rgba(255,255,255,0.1)" }} />
          <p style={{ color: "rgba(0,0,0,0.6)", fontSize: 13, fontWeight: 600, marginBottom: 6 }}>TODAY'S EARNINGS</p>
          <h1 style={{ color: C.navy, fontSize: 40, fontWeight: 800, letterSpacing: -1 }}>GHS {todayTotal.toFixed(2)}</h1>
          <div style={{ display: "flex", gap: 20, marginTop: 16 }}>
            {[["TRIPS", todayTrips], ["AVG/TRIP", `GHS ${todayTrips > 0 ? (todayTotal / todayTrips).toFixed(2) : "0.00"}`], ["THIS WEEK", `GHS ${weekTotal.toFixed(0)}`]].map(([label, val], i) => (
              <div key={i} style={{ display: "flex", gap: 20, alignItems: "center" }}>
                {i > 0 && <div style={{ width: 1, height: 28, background: "rgba(0,0,0,0.15)" }} />}
                <div><p style={{ color: "rgba(0,0,0,0.5)", fontSize: 11 }}>{label}</p><p style={{ color: C.navy, fontSize: 16, fontWeight: 700 }}>{val}</p></div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div style={{ padding: "20px 24px 0" }}>
        <p style={{ color: C.grey, fontSize: 12, fontWeight: 600, marginBottom: 12, letterSpacing: 1 }}>QUICK ACTIONS</p>
        <div style={{ display: "flex", gap: 12 }}>
          {[{ label: "Show QR", icon: "▣", action: () => setScreen("qr") }, { label: "History", icon: "☰", action: () => setScreen("history") }, { label: driver?.isOnline ? "Go Offline" : "Go Online", icon: driver?.isOnline ? "◉" : "○", action: toggleStatus }].map(btn => (
            <button key={btn.label} onClick={btn.action} style={{ flex: 1, background: C.card, border: "1px solid #1e3048", borderRadius: 14, padding: "14px 8px", cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
              <span style={{ fontSize: 20, color: C.gold }}>{btn.icon}</span>
              <span style={{ color: C.greyLight, fontSize: 11, fontWeight: 600 }}>{btn.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div style={{ padding: "20px 24px 0" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <p style={{ color: C.grey, fontSize: 12, fontWeight: 600, letterSpacing: 1 }}>RECENT</p>
          <button onClick={() => setScreen("history")} style={{ background: "none", border: "none", color: C.gold, fontSize: 12, cursor: "pointer", fontWeight: 600 }}>See all →</button>
        </div>
        {transactions.length === 0 ? <EmptyState icon="📭" msg="No transactions yet today" /> : transactions.map(tx => <TxRow key={tx._id} tx={tx} />)}
      </div>
    </div>
  );
}

// ── QR Screen ─────────────────────────────────────────────────────────────────
function QRScreen() {
  const { token, driver } = useAuth();
  const [qrData, setQrData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try { setQrData(await api("/drivers/qr", {}, token)); }
    catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }, [token]);

  useEffect(() => { load(); }, [load]);

  return (
    <div style={{ padding: "20px 24px" }}>
      <h2 style={{ color: C.white, fontSize: 22, fontWeight: 700, marginBottom: 4 }}>Your QR Code</h2>
      <p style={{ color: C.grey, fontSize: 13, marginBottom: 24 }}>Passengers scan this to pay their fare</p>
      {loading && <div style={{ display: "flex", justifyContent: "center", padding: 40 }}><Spinner /></div>}
      {error && <ErrorMsg msg={error} onRetry={load} />}
      {qrData && (
        <>
          <div style={{ background: C.card, borderRadius: 20, padding: 28, display: "flex", flexDirection: "column", alignItems: "center", border: "1px solid #1e3048", gap: 16 }}>
            <div style={{ background: C.white, padding: 12, borderRadius: 12 }}>
              <img src={qrData.qrCodeUrl} alt="QR Code" style={{ width: 140, height: 140, display: "block" }} />
            </div>
            <div style={{ textAlign: "center" }}>
              <p style={{ color: C.white, fontSize: 16, fontWeight: 700 }}>{driver?.name}</p>
              <p style={{ color: C.grey, fontSize: 12 }}>{driver?.vehicleType} · {driver?.route || "All Routes"}</p>
              <p style={{ color: C.gold, fontSize: 12, fontWeight: 600, marginTop: 4 }}>{qrData.troskiId}</p>
            </div>
          </div>
          <div style={{ marginTop: 20, display: "flex", flexDirection: "column", gap: 10 }}>
            <p style={{ color: C.grey, fontSize: 12, fontWeight: 600, letterSpacing: 1 }}>ALSO ACCEPT VIA</p>
            {[{ method: "USSD", detail: `Dial *714*1*${qrData.troskiId?.split("-")[2] || "XXXX"}#`, icon: "#" }, { method: "MTN MoMo", detail: driver?.momoProvider === "mtn" ? `Send to ${driver?.momoNumber}` : "0543785981", icon: "📱" }, { method: "Vodafone Cash", detail: driver?.momoProvider === "vodafone" ? `Send to ${driver?.momoNumber}` : "0503199295", icon: "💳" }].map(item => (
              <div key={item.method} style={{ background: C.card, borderRadius: 12, padding: "14px 16px", display: "flex", alignItems: "center", gap: 12, border: "1px solid #1e3048" }}>
                <span style={{ fontSize: 20 }}>{item.icon}</span>
                <div><p style={{ color: C.white, fontSize: 13, fontWeight: 600 }}>{item.method}</p><p style={{ color: C.grey, fontSize: 12 }}>{item.detail}</p></div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

// ── History Screen ────────────────────────────────────────────────────────────
function HistoryScreen() {
  const { token } = useAuth();
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);

  const load = useCallback(async (p = 1) => {
    setLoading(true); setError("");
    try {
      const data = await api(`/transactions?page=${p}&limit=15`, {}, token);
      setTransactions(data.transactions); setPages(data.pages); setTotal(data.total); setPage(p);
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }, [token]);

  useEffect(() => { load(); }, [load]);

  const btnStyle = (disabled) => ({ background: disabled ? "#1e3048" : C.gold, border: "none", borderRadius: 8, padding: "8px 16px", color: disabled ? C.grey : C.navy, fontWeight: 700, cursor: disabled ? "not-allowed" : "pointer", fontSize: 13 });

  return (
    <div style={{ padding: "20px 24px" }}>
      <h2 style={{ color: C.white, fontSize: 22, fontWeight: 700, marginBottom: 4 }}>History</h2>
      <p style={{ color: C.grey, fontSize: 13, marginBottom: 20 }}>{total} transaction{total !== 1 ? "s" : ""} total</p>
      {loading && <div style={{ display: "flex", justifyContent: "center", padding: 40 }}><Spinner /></div>}
      {error && <ErrorMsg msg={error} onRetry={() => load()} />}
      {!loading && !error && transactions.length === 0 && <EmptyState icon="📭" msg="No transactions yet. Start accepting payments!" />}
      {!loading && transactions.map(tx => <TxRow key={tx._id} tx={tx} />)}
      {pages > 1 && (
        <div style={{ display: "flex", justifyContent: "center", gap: 12, marginTop: 16, alignItems: "center" }}>
          <button onClick={() => load(page - 1)} disabled={page === 1} style={btnStyle(page === 1)}>← Prev</button>
          <span style={{ color: C.grey, fontSize: 13 }}>{page} / {pages}</span>
          <button onClick={() => load(page + 1)} disabled={page === pages} style={btnStyle(page === pages)}>Next →</button>
        </div>
      )}
    </div>
  );
}

// ── Earnings Screen ───────────────────────────────────────────────────────────
function EarningsScreen() {
  const { token } = useAuth();
  const [summary, setSummary] = useState(null);
  const [daily, setDaily] = useState([]);
  const [methods, setMethods] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const [s, d, m] = await Promise.all([api("/earnings/summary", {}, token), api("/earnings/daily?days=7", {}, token), api("/earnings/methods", {}, token)]);
      setSummary(s.summary); setDaily(d.breakdown); setMethods(m.breakdown);
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }, [token]);

  useEffect(() => { load(); }, [load]);

  const methodColors = { momo: "#FFD700", qr: C.green, ussd: "#3498DB", cash: C.grey };
  const maxDaily = Math.max(...daily.map(d => d.total), 1);
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  if (loading) return <div style={{ padding: 40, display: "flex", justifyContent: "center" }}><Spinner /></div>;
  if (error) return <ErrorMsg msg={error} onRetry={load} />;

  return (
    <div style={{ padding: "20px 24px" }}>
      <h2 style={{ color: C.white, fontSize: 22, fontWeight: 700, marginBottom: 4 }}>Earnings</h2>
      <p style={{ color: C.grey, fontSize: 13, marginBottom: 20 }}>Your financial overview</p>

      <div style={{ background: C.card, borderRadius: 16, padding: 20, border: "1px solid #1e3048", marginBottom: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 16 }}>
          <div><p style={{ color: C.grey, fontSize: 11, letterSpacing: 1 }}>THIS WEEK</p><p style={{ color: C.white, fontSize: 28, fontWeight: 800 }}>GHS {summary?.week?.total?.toFixed(2) || "0.00"}</p></div>
          <div style={{ textAlign: "right" }}><p style={{ color: C.green, fontSize: 13, fontWeight: 700 }}>{summary?.week?.trips || 0} trips</p><p style={{ color: C.grey, fontSize: 11 }}>this week</p></div>
        </div>
        {daily.length > 0 ? (
          <div style={{ display: "flex", alignItems: "flex-end", gap: 6, height: 80 }}>
            {daily.map((d, i) => {
              const date = new Date(d._id.year, d._id.month - 1, d._id.day);
              return (
                <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
                  <div style={{ width: "100%", height: `${(d.total / maxDaily) * 68}px`, background: i === daily.length - 1 ? C.gold : C.gold + "55", borderRadius: "4px 4px 0 0", minHeight: 4 }} />
                  <span style={{ fontSize: 9, color: C.grey }}>{days[date.getDay()]}</span>
                </div>
              );
            })}
          </div>
        ) : <EmptyState icon="📊" msg="No data yet" />}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 16 }}>
        {[
          { label: "Today", value: `GHS ${summary?.today?.total?.toFixed(2) || "0.00"}`, sub: `${summary?.today?.trips || 0} trips` },
          { label: "This Month", value: `GHS ${summary?.month?.total?.toFixed(2) || "0.00"}`, sub: `${summary?.month?.trips || 0} trips` },
          { label: "All Time", value: `GHS ${summary?.allTime?.total?.toFixed(2) || "0.00"}`, sub: `${summary?.allTime?.trips || 0} trips` },
          { label: "Avg / Trip", value: summary?.allTime?.trips > 0 ? `GHS ${(summary.allTime.total / summary.allTime.trips).toFixed(2)}` : "—", sub: "lifetime avg" },
        ].map(s => (
          <div key={s.label} style={{ background: C.card, borderRadius: 14, padding: 16, border: "1px solid #1e3048" }}>
            <p style={{ color: C.grey, fontSize: 11, marginBottom: 4 }}>{s.label.toUpperCase()}</p>
            <p style={{ color: C.white, fontSize: 18, fontWeight: 800 }}>{s.value}</p>
            <p style={{ color: C.grey, fontSize: 11, marginTop: 2 }}>{s.sub}</p>
          </div>
        ))}
      </div>

      {methods.length > 0 && (
        <div style={{ background: C.card, borderRadius: 16, padding: 20, border: "1px solid #1e3048" }}>
          <p style={{ color: C.grey, fontSize: 11, letterSpacing: 1, marginBottom: 14 }}>PAYMENT METHODS</p>
          {methods.map(m => (
            <div key={m.method} style={{ marginBottom: 12 }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                <span style={{ color: C.white, fontSize: 12, fontWeight: 600, textTransform: "uppercase" }}>{m.method}</span>
                <span style={{ color: C.grey, fontSize: 12 }}>{m.percentage}% · GHS {m.total?.toFixed(2)}</span>
              </div>
              <div style={{ height: 6, background: "#1e3048", borderRadius: 3, overflow: "hidden" }}>
                <div style={{ height: "100%", width: `${m.percentage}%`, background: methodColors[m.method] || C.grey, borderRadius: 3 }} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Notifications Screen ──────────────────────────────────────────────────────
function NotificationsScreen() {
  const { token } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try { const d = await api("/notifications", {}, token); setNotifications(d.notifications); setUnreadCount(d.unreadCount); }
    catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }, [token]);

  useEffect(() => { load(); }, [load]);

  const markAllRead = async () => {
    try { await api("/notifications/read-all", { method: "PATCH" }, token); setNotifications(n => n.map(x => ({ ...x, isRead: true }))); setUnreadCount(0); }
    catch (_) {}
  };

  const typeIcon = { payment_received: "✓", payment_failed: "✗", system: "ℹ", promo: "🎁" };
  const typeColor = { payment_received: C.green, payment_failed: C.red, system: C.gold, promo: "#9B59B6" };

  return (
    <div style={{ padding: "20px 24px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
        <h2 style={{ color: C.white, fontSize: 22, fontWeight: 700 }}>Notifications</h2>
        {unreadCount > 0 && <button onClick={markAllRead} style={{ background: "none", border: "none", color: C.gold, fontSize: 12, fontWeight: 600, cursor: "pointer" }}>Mark all read</button>}
      </div>
      <p style={{ color: C.grey, fontSize: 13, marginBottom: 20 }}>{unreadCount > 0 ? `${unreadCount} unread` : "All caught up"}</p>
      {loading && <div style={{ display: "flex", justifyContent: "center", padding: 40 }}><Spinner /></div>}
      {error && <ErrorMsg msg={error} onRetry={load} />}
      {!loading && notifications.length === 0 && <EmptyState icon="🔔" msg="No notifications yet" />}
      {!loading && notifications.map(n => (
        <div key={n._id} style={{ background: n.isRead ? C.card : C.navyLight, borderRadius: 14, padding: "14px 16px", marginBottom: 8, border: `1px solid ${n.isRead ? "#1e3048" : C.gold + "44"}`, display: "flex", gap: 12, alignItems: "flex-start" }}>
          <div style={{ width: 36, height: 36, borderRadius: 10, flexShrink: 0, background: (typeColor[n.type] || C.gold) + "22", display: "flex", alignItems: "center", justifyContent: "center", color: typeColor[n.type] || C.gold, fontWeight: 700, fontSize: 16 }}>{typeIcon[n.type] || "•"}</div>
          <div style={{ flex: 1 }}>
            <p style={{ color: C.white, fontSize: 13, fontWeight: 600 }}>{n.title}</p>
            <p style={{ color: C.grey, fontSize: 12, marginTop: 2 }}>{n.message}</p>
            <p style={{ color: C.grey, fontSize: 10, marginTop: 4 }}>{new Date(n.createdAt).toLocaleString("en-GH", { dateStyle: "medium", timeStyle: "short" })}</p>
          </div>
          {!n.isRead && <div style={{ width: 8, height: 8, borderRadius: "50%", background: C.gold, flexShrink: 0, marginTop: 4 }} />}
        </div>
      ))}
    </div>
  );
}

// ── App Shell ─────────────────────────────────────────────────────────────────
function AppShell() {
  const { driver, loading } = useAuth();
  const [screen, setScreen] = useState("home");
  const [toastMsg, setToastMsg] = useState(null);
  const toast = (msg) => setToastMsg(msg);

  const navItems = [
    { id: "home", icon: "⊙", label: "Home" },
    { id: "qr", icon: "▣", label: "QR Code" },
    { id: "history", icon: "☰", label: "History" },
    { id: "earnings", icon: "◈", label: "Earnings" },
    { id: "notifications", icon: "🔔", label: "Alerts" },
  ];

  if (loading) return (
    <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "100vh", background: C.navy }}>
      <div style={{ textAlign: "center" }}><h2 style={{ color: C.gold, fontSize: 28, fontWeight: 800, marginBottom: 16 }}>Troski</h2><Spinner size={32} /></div>
    </div>
  );

  return (
    <div style={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "100vh", background: "#080E17", fontFamily: "'Segoe UI', system-ui, sans-serif" }}>
      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes slideDown { from { opacity:0; transform:translateX(-50%) translateY(-16px); } to { opacity:1; transform:translateX(-50%) translateY(0); } }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        input { color: #fff; }
        input::placeholder { color: #8A99AA; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-thumb { background: #2a3a4a; border-radius: 4px; }
      `}</style>

      {toastMsg && <Toast msg={toastMsg} onClose={() => setToastMsg(null)} />}

      <div style={{ width: 375, minHeight: 720, maxHeight: 860, background: C.navy, borderRadius: 40, overflow: "hidden", display: "flex", flexDirection: "column", boxShadow: "0 32px 80px rgba(0,0,0,0.8), 0 0 0 1px #1e2e40", position: "relative" }}>
        <div style={{ background: C.navy, padding: "12px 24px 8px", display: "flex", justifyContent: "space-between" }}>
          <span style={{ color: C.white, fontSize: 13, fontWeight: 600 }}>{new Date().toLocaleTimeString("en-GH", { hour: "2-digit", minute: "2-digit" })}</span>
          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
            <div style={{ width: 8, height: 8, borderRadius: "50%", background: driver?.isOnline ? C.green : C.grey }} />
            <span style={{ color: C.greyLight, fontSize: 11 }}>{driver?.isOnline ? "Online" : "Offline"}</span>
          </div>
        </div>

        <div style={{ flex: 1, overflowY: "auto", paddingBottom: driver ? 80 : 0 }}>
          {!driver ? <LoginScreen /> : (
            <>
              {screen === "home" && <HomeScreen setScreen={setScreen} toast={toast} />}
              {screen === "qr" && <QRScreen />}
              {screen === "history" && <HistoryScreen />}
              {screen === "earnings" && <EarningsScreen />}
              {screen === "notifications" && <NotificationsScreen />}
            </>
          )}
        </div>

        {driver && (
          <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, background: C.navyLight, borderTop: "1px solid #1e3048", display: "flex", padding: "10px 0 16px" }}>
            {navItems.map(item => (
              <button key={item.id} onClick={() => setScreen(item.id)} style={{ flex: 1, background: "none", border: "none", cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
                <span style={{ fontSize: 18, color: screen === item.id ? C.gold : C.grey }}>{item.icon}</span>
                <span style={{ fontSize: 9, fontWeight: 600, color: screen === item.id ? C.gold : C.grey }}>{item.label}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function App() {
  return <AuthProvider><AppShell /></AuthProvider>;
}
