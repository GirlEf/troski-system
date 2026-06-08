import { useState, useEffect, useCallback, createContext, useContext, useRef } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";

// ── Config ────────────────────────────────────────────────────────────────────
const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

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

  const register = async (fields) => {
    const data = await api("/auth/register", { method: "POST", body: JSON.stringify(fields) });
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
    <AuthContext.Provider value={{ token, driver, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

// ── Colours ───────────────────────────────────────────────────────────────────
const C = {
  bg:        "#0F0800",
  surface:   "#1A1005",
  elevated:  "#251808",
  border:    "#38250E",
  borderHi:  "#503618",
  amber:     "#F97316",
  amberDim:  "#C2540A",
  amberHi:   "#FB923C",
  green:     "#22C55E",
  red:       "#EF4444",
  blue:      "#60A5FA",
  yellow:    "#FCD34D",
  text:      "#FFF8EF",
  muted:     "#9A8272",
  dim:       "#3D2C18",
  white:     "#FFFFFF",
  // legacy aliases
  navy:      "#0F0800",
  navyLight: "#251808",
  gold:      "#F97316",
  goldDim:   "#C2540A",
  grey:      "#9A8272",
  greyLight: "#BCA898",
  card:      "#1A1005",
};

// ── Shared UI ─────────────────────────────────────────────────────────────────
const Spinner = ({ size = 24, color = C.amber }) => (
  <div style={{ width: size, height: size, border: `2px solid ${color}22`, borderTop: `2px solid ${color}`, borderRadius: "50%", animation: "spin 0.7s linear infinite" }} />
);

const ErrorMsg = ({ msg, onRetry }) => (
  <div style={{ padding: "24px 16px", textAlign: "center" }}>
    <p style={{ color: C.muted, fontSize: 13, marginBottom: 12 }}>{msg}</p>
    {onRetry && <button onClick={onRetry} style={{ background: C.elevated, border: `1px solid ${C.border}`, borderRadius: 6, padding: "8px 20px", color: C.text, fontWeight: 600, cursor: "pointer", fontSize: 13 }}>Retry</button>}
  </div>
);

const EmptyState = ({ icon, msg }) => (
  <div style={{ padding: "40px 16px", textAlign: "center" }}>
    <div style={{ fontSize: 28, marginBottom: 10, opacity: 0.4 }}>{icon}</div>
    <p style={{ color: C.muted, fontSize: 13 }}>{msg}</p>
  </div>
);

// ── Login Screen ──────────────────────────────────────────────────────────────
function LoginScreen() {
  const { login, register } = useAuth();
  const [tab, setTab] = useState("login"); // login | register
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Login fields
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");

  // Register fields
  const [reg, setReg] = useState({ name: "", phone: "", password: "", momoNumber: "", momoProvider: "mtn", vehicleType: "trotro", route: "", licencePlate: "" });
  const setF = (k, v) => setReg(r => ({ ...r, [k]: v }));

  const handleLogin = async () => {
    if (!phone || !password) return setError("Enter phone and password.");
    setLoading(true); setError("");
    try { await login(phone, password); }
    catch (e) { setError(e.message); }
    finally { setLoading(false); }
  };

  const handleRegister = async () => {
    if (!reg.name || !reg.phone || !reg.password || !reg.momoNumber)
      return setError("Name, phone, password and MoMo number are required.");
    if (reg.password.length < 6) return setError("Password must be at least 6 characters.");
    setLoading(true); setError("");
    try { await register(reg); }
    catch (e) { setError(e.message); }
    finally { setLoading(false); }
  };

  const inp = { width: "100%", background: C.elevated, border: `1px solid ${C.border}`, borderRadius: 10, padding: "14px 16px", color: C.text, fontSize: 15, outline: "none", boxSizing: "border-box" };
  const sel = { ...inp, appearance: "none" };
  const label = (txt) => <p style={{ color: C.muted, fontSize: 11, marginBottom: 7, fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase" }}>{txt}</p>;

  return (
    <div style={{ padding: "48px 24px 32px", maxHeight: "100vh", overflowY: "auto" }}>
      <div style={{ marginBottom: 40 }}>
        <div style={{ fontSize: 40, fontWeight: 900, color: C.amber, letterSpacing: -2, lineHeight: 1, marginBottom: 8 }}>Troski</div>
        <p style={{ color: C.muted, fontSize: 14 }}>Driver app · Adinkra Express</p>
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", background: C.elevated, borderRadius: 10, padding: 3, marginBottom: 28, gap: 3 }}>
        {["login", "register"].map(t => (
          <button key={t} onClick={() => { setTab(t); setError(""); }} style={{ flex: 1, background: tab === t ? C.amber : "none", border: "none", borderRadius: 8, padding: "9px 0", fontWeight: 700, fontSize: 13, cursor: "pointer", color: tab === t ? C.bg : C.muted, transition: "all 0.2s" }}>
            {t === "login" ? "Sign in" : "Register"}
          </button>
        ))}
      </div>

      {tab === "login" ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div>{label("Phone number")}<input style={inp} value={phone} placeholder="0244000001" onChange={e => setPhone(e.target.value)} onKeyDown={e => e.key === "Enter" && handleLogin()} /></div>
          <div>{label("Password")}<input style={inp} type="password" value={password} placeholder="••••••••" onChange={e => setPassword(e.target.value)} onKeyDown={e => e.key === "Enter" && handleLogin()} /></div>
          {error && <p style={{ color: C.red, fontSize: 13, padding: "8px 12px", background: C.red + "12", borderRadius: 6, borderLeft: `3px solid ${C.red}` }}>{error}</p>}
          <button onClick={handleLogin} disabled={loading} style={{ background: `linear-gradient(135deg, ${C.amber}, ${C.amberDim})`, border: "none", borderRadius: 10, padding: "15px 0", color: C.bg, fontWeight: 800, fontSize: 16, cursor: "pointer", marginTop: 4, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, boxShadow: `0 8px 24px ${C.amber}40` }}>
            {loading ? <Spinner size={18} color={C.bg} /> : "Sign in →"}
          </button>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div>{label("Full name")}<input style={inp} value={reg.name} placeholder="Kwaku Nkrumah" onChange={e => setF("name", e.target.value)} /></div>
          <div>{label("Phone number")}<input style={inp} value={reg.phone} placeholder="0244000001" onChange={e => setF("phone", e.target.value)} /></div>
          <div>{label("Password")}<input style={inp} type="password" value={reg.password} placeholder="Min. 6 characters" onChange={e => setF("password", e.target.value)} /></div>
          <div style={{ height: 1, background: C.border, margin: "4px 0" }} />
          <div>{label("MoMo number")}<input style={inp} value={reg.momoNumber} placeholder="0244000001" onChange={e => setF("momoNumber", e.target.value)} /></div>
          <div>
            {label("MoMo provider")}
            <select style={sel} value={reg.momoProvider} onChange={e => setF("momoProvider", e.target.value)}>
              <option value="mtn">MTN MoMo</option>
              <option value="vodafone">Vodafone Cash</option>
              <option value="airteltigo">AirtelTigo Money</option>
            </select>
          </div>
          <div>
            {label("Vehicle type")}
            <select style={sel} value={reg.vehicleType} onChange={e => setF("vehicleType", e.target.value)}>
              <option value="trotro">Trotro</option>
              <option value="taxi">Taxi</option>
              <option value="bus">Bus</option>
              <option value="okada">Okada</option>
            </select>
          </div>
          <div>{label("Route (optional)")}<input style={inp} value={reg.route} placeholder="e.g. Madina → Circle" onChange={e => setF("route", e.target.value)} /></div>
          <div>{label("Licence plate (optional)")}<input style={inp} value={reg.licencePlate} placeholder="e.g. GR-1234-24" onChange={e => setF("licencePlate", e.target.value)} /></div>
          {error && <p style={{ color: C.red, fontSize: 13, padding: "8px 12px", background: C.red + "12", borderRadius: 6, borderLeft: `3px solid ${C.red}` }}>{error}</p>}
          <button onClick={handleRegister} disabled={loading} style={{ background: `linear-gradient(135deg, ${C.amber}, ${C.amberDim})`, border: "none", borderRadius: 10, padding: "15px 0", color: C.bg, fontWeight: 800, fontSize: 16, cursor: "pointer", marginTop: 4, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, boxShadow: `0 8px 24px ${C.amber}40` }}>
            {loading ? <Spinner size={18} color={C.bg} /> : "Create account →"}
          </button>
        </div>
      )}
    </div>
  );
}

// ── Toast ─────────────────────────────────────────────────────────────────────
function Toast({ msg, onClose }) {
  useEffect(() => { const t = setTimeout(onClose, 3000); return () => clearTimeout(t); }, []);
  return (
    <div style={{ position: "fixed", top: 24, left: "50%", transform: "translateX(-50%)", background: C.amber, color: C.bg, padding: "11px 20px", borderRadius: 24, fontWeight: 700, fontSize: 13, zIndex: 1000, boxShadow: `0 12px 32px ${C.amber}50`, whiteSpace: "nowrap", animation: "slideDown 0.25s ease" }}>
      {msg}
    </div>
  );
}

// ── Transaction Row ───────────────────────────────────────────────────────────
function TxRow({ tx }) {
  const methodLabel = { momo: "MoMo", qr: "QR Scan", ussd: "USSD", cash: "Cash" };
  const methodIcon = { momo: "📱", qr: "▣", ussd: "#", cash: "💵" };
  const time = new Date(tx.createdAt).toLocaleTimeString("en-GH", { hour: "2-digit", minute: "2-digit" });
  const isSuccess = tx.status === "success";
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 0", borderBottom: `1px solid ${C.border}` }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <div style={{ width: 38, height: 38, borderRadius: 12, background: C.elevated, border: `1px solid ${C.border}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, flexShrink: 0 }}>
          {methodIcon[tx.method] || "💳"}
        </div>
        <div>
          <p style={{ color: C.text, fontSize: 13, fontWeight: 600 }}>{tx.route || "Payment"}</p>
          <p style={{ color: C.muted, fontSize: 11, marginTop: 2 }}>{time} · {methodLabel[tx.method] || tx.method}</p>
        </div>
      </div>
      <p style={{ color: isSuccess ? C.green : C.amber, fontSize: 15, fontWeight: 800 }}>+₵{tx.amount?.toFixed(2)}</p>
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

  const shareReport = () => {
    const date = new Date().toLocaleDateString("en-GH", { weekday: "long", year: "numeric", month: "long", day: "numeric" });
    const avg = todayTrips > 0 ? (todayTotal / todayTrips).toFixed(2) : "0.00";
    const text = `📊 Troski Daily Report\n${date}\n\nDriver: ${driver?.name}\nRoute: ${driver?.route || "All Routes"}\n\n✅ Today\n   Earnings: ₵${todayTotal.toFixed(2)}\n   Trips: ${todayTrips}\n   Avg/trip: ₵${avg}\n\n📅 This week: ₵${weekTotal.toFixed(2)}\n\nSent from Troski Driver App`;
    if (navigator.share) navigator.share({ title: "Troski Daily Report", text });
    else { navigator.clipboard?.writeText(text); toast("Report copied to clipboard!"); }
  };

  const initials = driver?.name?.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase() || "??";
  const todayTotal = summary?.today?.total || 0;
  const todayTrips = summary?.today?.trips || 0;
  const weekTotal = summary?.week?.total || 0;

  if (loading) return <div style={{ padding: 40, display: "flex", justifyContent: "center" }}><Spinner /></div>;
  if (error) return <ErrorMsg msg={error} onRetry={load} />;

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  return (
    <div style={{ animation: "fadeUp 0.3s ease" }}>
      {/* Header */}
      <div style={{ padding: "12px 20px 16px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <p style={{ color: C.muted, fontSize: 12 }}>{greeting}</p>
          <h2 style={{ color: C.text, fontSize: 22, fontWeight: 800, marginTop: 1, letterSpacing: -0.5 }}>{driver?.name?.split(" ")[0]} 👋</h2>
        </div>
        <button onClick={() => setScreen("profile")} style={{ width: 42, height: 42, borderRadius: 14, background: `linear-gradient(135deg, ${C.amber}, ${C.amberDim})`, border: "none", cursor: "pointer", fontSize: 15, fontWeight: 800, color: C.bg, boxShadow: `0 4px 14px ${C.amber}50` }} title="Profile">{initials}</button>
      </div>

      {/* Gradient earnings hero */}
      <div style={{ margin: "0 16px", borderRadius: 20, padding: "24px 22px 20px", background: `linear-gradient(135deg, ${C.amber} 0%, #E05A0A 60%, #B94208 100%)`, position: "relative", overflow: "hidden", boxShadow: `0 16px 40px ${C.amber}40` }}>
        <div style={{ position: "absolute", right: -30, top: -30, width: 140, height: 140, borderRadius: "50%", background: "rgba(255,255,255,0.08)" }} />
        <div style={{ position: "absolute", right: 20, bottom: -40, width: 100, height: 100, borderRadius: "50%", background: "rgba(255,255,255,0.05)" }} />
        <p style={{ color: "rgba(0,0,0,0.55)", fontSize: 11, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 6 }}>Today's earnings</p>
        <div style={{ display: "flex", alignItems: "baseline", gap: 4, marginBottom: 18 }}>
          <span style={{ color: "rgba(0,0,0,0.5)", fontSize: 26, fontWeight: 700 }}>₵</span>
          <span style={{ color: C.bg, fontSize: 52, fontWeight: 900, letterSpacing: -3, lineHeight: 1 }}>{todayTotal.toFixed(2)}</span>
        </div>
        <div style={{ display: "flex", gap: 16 }}>
          {[["Trips today", todayTrips], ["Avg/trip", `₵${todayTrips > 0 ? (todayTotal / todayTrips).toFixed(2) : "0.00"}`], ["This week", `₵${weekTotal.toFixed(0)}`]].map(([lbl, val], i) => (
            <div key={i}>
              <p style={{ color: "rgba(0,0,0,0.45)", fontSize: 10, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em" }}>{lbl}</p>
              <p style={{ color: C.bg, fontSize: 15, fontWeight: 700, marginTop: 2 }}>{val}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Quick actions */}
      <div style={{ padding: "18px 16px 0" }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          {[
            { label: "Show QR Code", sub: "Let passengers pay", action: () => setScreen("qr"), icon: "▣", color: C.blue },
            { label: "Fare Calculator", sub: "GPRTU rates", action: () => setScreen("fare"), icon: "🧮", color: C.yellow },
            { label: "Daily Report", sub: "Share earnings", action: shareReport, icon: "📊", color: C.green },
            { label: driver?.isOnline ? "Go Offline" : "Go Online", sub: driver?.isOnline ? "You're active" : "Start accepting", action: toggleStatus, icon: driver?.isOnline ? "◉" : "○", color: driver?.isOnline ? C.green : C.muted },
          ].map(btn => (
            <button key={btn.label} onClick={btn.action} style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 14, padding: "14px 14px 12px", cursor: "pointer", textAlign: "left" }}>
              <span style={{ fontSize: 22, display: "block", marginBottom: 8 }}>{btn.icon}</span>
              <p style={{ color: C.text, fontSize: 13, fontWeight: 700 }}>{btn.label}</p>
              <p style={{ color: C.muted, fontSize: 10, marginTop: 2 }}>{btn.sub}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Recent */}
      <div style={{ padding: "20px 20px 0" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <p style={{ color: C.text, fontSize: 14, fontWeight: 700 }}>Recent payments</p>
          <button onClick={() => setScreen("history")} style={{ background: "none", border: "none", color: C.amber, fontSize: 12, cursor: "pointer", fontWeight: 600 }}>See all →</button>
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
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try { setQrData(await api("/drivers/qr", {}, token)); }
    catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }, [token]);

  useEffect(() => { load(); }, [load]);

  const shareQR = () => {
    const payUrl = `${window.location.origin}/pay?id=${qrData?.troskiId}`;
    const text = `Pay ${driver?.name} via Troski\n\nScan QR or open: ${payUrl}`;
    if (navigator.share) {
      navigator.share({ title: `Pay ${driver?.name}`, text, url: payUrl });
    } else {
      navigator.clipboard.writeText(payUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div style={{ padding: "20px 24px" }}>
      <h2 style={{ color: C.text, fontSize: 20, fontWeight: 600, marginBottom: 4 }}>Your QR Code</h2>
      <p style={{ color: C.muted, fontSize: 13, marginBottom: 24 }}>Passengers scan this to pay their fare</p>
      {loading && <div style={{ display: "flex", justifyContent: "center", padding: 40 }}><Spinner /></div>}
      {error && <ErrorMsg msg={error} onRetry={load} />}
      {qrData && (
        <>
          <div style={{ background: `linear-gradient(145deg, ${C.surface}, ${C.elevated})`, borderRadius: 20, padding: 24, display: "flex", flexDirection: "column", alignItems: "center", border: `1px solid ${C.border}`, gap: 16, boxShadow: `0 8px 32px rgba(0,0,0,0.4)` }}>
            <div style={{ background: C.white, padding: 14, borderRadius: 16, boxShadow: "0 4px 20px rgba(0,0,0,0.3)" }}>
              <img src={qrData.qrCodeUrl} alt="QR Code" style={{ width: 160, height: 160, display: "block" }} />
            </div>
            <div style={{ textAlign: "center" }}>
              <p style={{ color: C.text, fontSize: 17, fontWeight: 800 }}>{driver?.name}</p>
              <p style={{ color: C.muted, fontSize: 12, marginTop: 4 }}>{driver?.vehicleType} · {driver?.route || "All Routes"}</p>
              <div style={{ display: "inline-block", background: C.amber + "20", border: `1px solid ${C.amber}40`, borderRadius: 20, padding: "4px 12px", marginTop: 8 }}>
                <p style={{ color: C.amber, fontSize: 11, fontWeight: 700, letterSpacing: "0.08em" }}>{qrData.troskiId}</p>
              </div>
            </div>
          </div>
          <button
            onClick={shareQR}
            style={{ width: "100%", marginTop: 16, background: copied ? C.green + "18" : C.elevated, border: `1px solid ${copied ? C.green + "44" : C.border}`, borderRadius: 8, padding: "13px 0", color: copied ? C.green : C.text, fontWeight: 600, fontSize: 14, cursor: "pointer", transition: "all 0.2s" }}
          >
            {copied ? "✓ Link copied!" : "Share QR / Copy Link"}
          </button>

          <div style={{ marginTop: 20 }}>
            <p style={{ color: C.muted, fontSize: 11, letterSpacing: "0.06em", textTransform: "uppercase", marginBottom: 12 }}>Also accept via</p>
            {[{ method: "USSD", detail: `Dial *714*1*${qrData.troskiId?.split("-")[2] || "XXXX"}#` }, { method: "MTN MoMo", detail: driver?.mtnMomoNumber ? `Send to ${driver.mtnMomoNumber}` : "Not configured" }, { method: "Vodafone Cash", detail: driver?.vodafoneMomoNumber ? `Send to ${driver.vodafoneMomoNumber}` : "Not configured" }].map(item => (
              <div key={item.method} style={{ padding: "12px 0", borderBottom: `1px solid ${C.border}`, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <p style={{ color: C.text, fontSize: 13, fontWeight: 500 }}>{item.method}</p>
                <p style={{ color: C.muted, fontSize: 12 }}>{item.detail}</p>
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

  const btnStyle = (disabled) => ({ background: disabled ? C.elevated : C.surface, border: `1px solid ${C.border}`, borderRadius: 6, padding: "7px 16px", color: disabled ? C.dim : C.text, fontWeight: 500, cursor: disabled ? "not-allowed" : "pointer", fontSize: 13 });

  return (
    <div style={{ padding: "20px 24px" }}>
      <h2 style={{ color: C.text, fontSize: 20, fontWeight: 600, marginBottom: 4 }}>History</h2>
      <p style={{ color: C.muted, fontSize: 13, marginBottom: 20 }}>{total} transaction{total !== 1 ? "s" : ""}</p>
      {loading && <div style={{ display: "flex", justifyContent: "center", padding: 40 }}><Spinner /></div>}
      {error && <ErrorMsg msg={error} onRetry={() => load()} />}
      {!loading && !error && transactions.length === 0 && <EmptyState icon="📭" msg="No transactions yet" />}
      {!loading && transactions.map(tx => <TxRow key={tx._id} tx={tx} />)}
      {pages > 1 && (
        <div style={{ display: "flex", justifyContent: "center", gap: 10, marginTop: 20, alignItems: "center" }}>
          <button onClick={() => load(page - 1)} disabled={page === 1} style={btnStyle(page === 1)}>← Prev</button>
          <span style={{ color: C.muted, fontSize: 12 }}>{page} / {pages}</span>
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
      <h2 style={{ color: C.text, fontSize: 20, fontWeight: 600, marginBottom: 4 }}>Earnings</h2>
      <p style={{ color: C.muted, fontSize: 13, marginBottom: 20 }}>Your financial overview</p>

      {/* Weekly chart card */}
      <div style={{ background: C.surface, borderRadius: 12, padding: 20, border: `1px solid ${C.border}`, marginBottom: 14 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20 }}>
          <div>
            <p style={{ color: C.muted, fontSize: 11, textTransform: "uppercase", letterSpacing: "0.06em" }}>This week</p>
            <p style={{ color: C.text, fontSize: 26, fontWeight: 700, marginTop: 4 }}>₵{summary?.week?.total?.toFixed(2) || "0.00"}</p>
          </div>
          <span style={{ color: C.green, fontSize: 12, fontWeight: 500, background: C.green + "18", padding: "4px 10px", borderRadius: 20 }}>{summary?.week?.trips || 0} trips</span>
        </div>
        {daily.length > 0 ? (
          <div style={{ display: "flex", alignItems: "flex-end", gap: 5, height: 72 }}>
            {daily.map((d, i) => {
              const date = new Date(d._id.year, d._id.month - 1, d._id.day);
              const isToday = i === daily.length - 1;
              return (
                <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 5 }}>
                  <div style={{ width: "100%", height: `${(d.total / maxDaily) * 56}px`, background: isToday ? C.amber : C.border, borderRadius: "3px 3px 0 0", minHeight: 3, transition: "height 0.3s" }} />
                  <span style={{ fontSize: 9, color: isToday ? C.amber : C.muted, fontWeight: isToday ? 600 : 400 }}>{days[date.getDay()]}</span>
                </div>
              );
            })}
          </div>
        ) : <EmptyState icon="📊" msg="No data yet" />}
      </div>

      {/* Stats grid */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 14 }}>
        {[
          { label: "Today", value: `₵${summary?.today?.total?.toFixed(2) || "0.00"}`, sub: `${summary?.today?.trips || 0} trips` },
          { label: "This month", value: `₵${summary?.month?.total?.toFixed(2) || "0.00"}`, sub: `${summary?.month?.trips || 0} trips` },
          { label: "All time", value: `₵${summary?.allTime?.total?.toFixed(2) || "0.00"}`, sub: `${summary?.allTime?.trips || 0} trips` },
          { label: "Avg / trip", value: summary?.allTime?.trips > 0 ? `₵${(summary.allTime.total / summary.allTime.trips).toFixed(2)}` : "—", sub: "lifetime" },
        ].map(s => (
          <div key={s.label} style={{ background: C.surface, borderRadius: 10, padding: "14px 16px", border: `1px solid ${C.border}` }}>
            <p style={{ color: C.muted, fontSize: 11, textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 6 }}>{s.label}</p>
            <p style={{ color: C.text, fontSize: 17, fontWeight: 600 }}>{s.value}</p>
            <p style={{ color: C.muted, fontSize: 11, marginTop: 2 }}>{s.sub}</p>
          </div>
        ))}
      </div>

      {/* Payment methods */}
      {methods.length > 0 && (
        <div style={{ background: C.surface, borderRadius: 12, padding: "16px 20px", border: `1px solid ${C.border}` }}>
          <p style={{ color: C.muted, fontSize: 11, textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 16 }}>By method</p>
          {methods.map(m => (
            <div key={m.method} style={{ marginBottom: 14 }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                <span style={{ color: C.text, fontSize: 13, fontWeight: 500, textTransform: "capitalize" }}>{m.method}</span>
                <span style={{ color: C.muted, fontSize: 12 }}>{m.percentage}% · ₵{m.total?.toFixed(2)}</span>
              </div>
              <div style={{ height: 3, background: C.border, borderRadius: 2, overflow: "hidden" }}>
                <div style={{ height: "100%", width: `${m.percentage}%`, background: methodColors[m.method] || C.dim, borderRadius: 2 }} />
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
        <h2 style={{ color: C.text, fontSize: 20, fontWeight: 600 }}>Notifications</h2>
        {unreadCount > 0 && <button onClick={markAllRead} style={{ background: "none", border: "none", color: C.amber, fontSize: 12, fontWeight: 500, cursor: "pointer" }}>Mark all read</button>}
      </div>
      <p style={{ color: C.muted, fontSize: 13, marginBottom: 20 }}>{unreadCount > 0 ? `${unreadCount} unread` : "All caught up"}</p>
      {loading && <div style={{ display: "flex", justifyContent: "center", padding: 40 }}><Spinner /></div>}
      {error && <ErrorMsg msg={error} onRetry={load} />}
      {!loading && notifications.length === 0 && <EmptyState icon="🔔" msg="No notifications yet" />}
      {!loading && notifications.map(n => (
        <div key={n._id} style={{ padding: "13px 0", borderBottom: `1px solid ${C.border}`, display: "flex", gap: 12, alignItems: "flex-start" }}>
          <div style={{ width: 6, height: 6, borderRadius: "50%", background: n.isRead ? C.dim : (typeColor[n.type] || C.amber), flexShrink: 0, marginTop: 5 }} />
          <div style={{ flex: 1 }}>
            <p style={{ color: C.text, fontSize: 13, fontWeight: 500 }}>{n.title}</p>
            <p style={{ color: C.muted, fontSize: 12, marginTop: 3 }}>{n.message}</p>
            <p style={{ color: C.dim, fontSize: 10, marginTop: 5 }}>{new Date(n.createdAt).toLocaleString("en-GH", { dateStyle: "medium", timeStyle: "short" })}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Seat Tracker Screen ───────────────────────────────────────────────────────
function SeatsScreen() {
  const { driver } = useAuth();

  const capacityMap = { trotro: 14, bus: 30, taxi: 4, okada: 1 };
  const capacity = capacityMap[driver?.vehicleType] || 14;

  const [seats, setSeats] = useState(() => Array(capacity).fill(false));
  const [tripCount, setTripCount] = useState(1);
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerStart, setTimerStart] = useState(null);
  const [elapsed, setElapsed] = useState(0);

  const paidCount = seats.filter(Boolean).length;
  const unpaidCount = capacity - paidCount;

  useEffect(() => {
    if (!timerRunning) return;
    const id = setInterval(() => setElapsed(Date.now() - timerStart), 1000);
    return () => clearInterval(id);
  }, [timerRunning, timerStart]);

  const startTimer = () => { setTimerStart(Date.now() - elapsed); setTimerRunning(true); };
  const stopTimer = () => setTimerRunning(false);
  const resetTimer = () => { setTimerRunning(false); setElapsed(0); setTimerStart(null); };

  const fmtTime = (ms) => {
    const s = Math.floor(ms / 1000);
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    return h > 0 ? `${h}:${String(m).padStart(2,"0")}:${String(sec).padStart(2,"0")}` : `${m}:${String(sec).padStart(2,"0")}`;
  };

  const toggle = (i) => setSeats(s => s.map((v, idx) => idx === i ? !v : v));

  const newTrip = () => {
    setSeats(Array(capacity).fill(false));
    setTripCount(t => t + 1);
    resetTimer();
  };

  return (
    <div style={{ padding: "20px 24px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
        <h2 style={{ color: C.text, fontSize: 20, fontWeight: 600 }}>Seat Tracker</h2>
        <span style={{ color: C.muted, fontSize: 12, background: C.elevated, padding: "3px 10px", borderRadius: 20, border: `1px solid ${C.border}` }}>Trip #{tripCount}</span>
      </div>
      <p style={{ color: C.muted, fontSize: 13, marginBottom: 16 }}>Tap a seat to mark as paid</p>

      {/* Trip Timer */}
      <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 10, padding: "14px 16px", marginBottom: 16, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div>
          <p style={{ color: C.muted, fontSize: 10, textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 4 }}>Trip Timer</p>
          <p style={{ color: timerRunning ? C.amber : C.text, fontSize: 24, fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>{fmtTime(elapsed)}</p>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          {!timerRunning ? (
            <button onClick={startTimer} style={{ background: C.amber, border: "none", borderRadius: 7, padding: "8px 16px", color: C.bg, fontWeight: 600, fontSize: 13, cursor: "pointer" }}>Start</button>
          ) : (
            <button onClick={stopTimer} style={{ background: C.elevated, border: `1px solid ${C.border}`, borderRadius: 7, padding: "8px 16px", color: C.text, fontWeight: 600, fontSize: 13, cursor: "pointer" }}>Pause</button>
          )}
          {elapsed > 0 && <button onClick={resetTimer} style={{ background: C.elevated, border: `1px solid ${C.border}`, borderRadius: 7, padding: "8px 12px", color: C.muted, fontSize: 13, cursor: "pointer" }}>↺</button>}
        </div>
      </div>

      {/* Summary */}
      <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
        {[{ label: "Paid", val: paidCount, color: C.green }, { label: "Unpaid", val: unpaidCount, color: C.red }, { label: "Total", val: capacity, color: C.muted }].map(s => (
          <div key={s.label} style={{ flex: 1, background: C.surface, border: `1px solid ${C.border}`, borderRadius: 10, padding: "12px 0", textAlign: "center" }}>
            <p style={{ color: s.color, fontSize: 22, fontWeight: 700 }}>{s.val}</p>
            <p style={{ color: C.muted, fontSize: 10, marginTop: 3, textTransform: "uppercase", letterSpacing: "0.05em" }}>{s.label}</p>
          </div>
        ))}
      </div>

      {/* Seat Grid */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8, marginBottom: 20 }}>
        {seats.map((paid, i) => (
          <button
            key={i}
            onClick={() => toggle(i)}
            style={{
              background: paid ? C.green + "20" : C.elevated,
              border: `1px solid ${paid ? C.green + "60" : C.border}`,
              borderRadius: 8,
              padding: "12px 0",
              cursor: "pointer",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 5,
              transition: "all 0.12s",
            }}
          >
            <span style={{ color: paid ? C.green : C.muted, fontSize: 11, fontWeight: paid ? 700 : 400 }}>{paid ? "✓" : i + 1}</span>
            {!paid && <span style={{ color: C.dim, fontSize: 9 }}>{i + 1}</span>}
          </button>
        ))}
      </div>

      {/* New Trip */}
      <button
        onClick={newTrip}
        style={{ width: "100%", background: C.elevated, border: `1px solid ${C.border}`, borderRadius: 8, padding: "13px 0", color: C.text, fontWeight: 500, fontSize: 14, cursor: "pointer" }}
      >
        New Trip — Reset All Seats
      </button>
    </div>
  );
}

// ── Fuel Tracker Screen ───────────────────────────────────────────────────────
function FuelScreen() {
  const [entries, setEntries] = useState(() => JSON.parse(localStorage.getItem("troski_fuel") || "[]"));
  const [form, setForm] = useState({ liters: "", costGhs: "", station: "" });
  const [showForm, setShowForm] = useState(false);

  const save = (next) => { setEntries(next); localStorage.setItem("troski_fuel", JSON.stringify(next)); };

  const addEntry = () => {
    if (!form.liters || !form.costGhs) return;
    const next = [{ id: Date.now(), date: new Date().toISOString(), liters: parseFloat(form.liters), costGhs: parseFloat(form.costGhs), station: form.station }, ...entries];
    save(next);
    setForm({ liters: "", costGhs: "", station: "" });
    setShowForm(false);
  };

  const deleteEntry = (id) => save(entries.filter(e => e.id !== id));

  const todayStr = new Date().toDateString();
  const weekAgo = Date.now() - 7 * 24 * 3600 * 1000;
  const todayFuel = entries.filter(e => new Date(e.date).toDateString() === todayStr).reduce((s, e) => s + e.costGhs, 0);
  const weekFuel = entries.filter(e => new Date(e.date).getTime() >= weekAgo).reduce((s, e) => s + e.costGhs, 0);
  const totalLiters = entries.filter(e => new Date(e.date).getTime() >= weekAgo).reduce((s, e) => s + e.liters, 0);

  const inp = { width: "100%", background: C.elevated, border: `1px solid ${C.border}`, borderRadius: 8, padding: "11px 14px", color: C.text, fontSize: 14, outline: "none", boxSizing: "border-box" };

  return (
    <div style={{ padding: "20px 24px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
        <h2 style={{ color: C.text, fontSize: 20, fontWeight: 600 }}>Fuel Tracker</h2>
        <button onClick={() => setShowForm(f => !f)} style={{ background: showForm ? C.elevated : C.amber, border: `1px solid ${showForm ? C.border : "transparent"}`, borderRadius: 7, padding: "7px 14px", color: showForm ? C.text : C.bg, fontWeight: 600, fontSize: 13, cursor: "pointer" }}>
          {showForm ? "Cancel" : "+ Add"}
        </button>
      </div>
      <p style={{ color: C.muted, fontSize: 13, marginBottom: 20 }}>Track fuel costs against your earnings</p>

      {showForm && (
        <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 10, padding: 16, marginBottom: 16, display: "flex", flexDirection: "column", gap: 10 }}>
          <input style={inp} placeholder="Litres filled (e.g. 20)" type="number" value={form.liters} onChange={e => setForm(f => ({ ...f, liters: e.target.value }))} />
          <input style={inp} placeholder="Cost in GHS (e.g. 150)" type="number" value={form.costGhs} onChange={e => setForm(f => ({ ...f, costGhs: e.target.value }))} />
          <input style={inp} placeholder="Station name (optional)" value={form.station} onChange={e => setForm(f => ({ ...f, station: e.target.value }))} />
          <button onClick={addEntry} style={{ background: C.amber, border: "none", borderRadius: 8, padding: "12px 0", color: C.bg, fontWeight: 700, fontSize: 14, cursor: "pointer" }}>Save Entry</button>
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, marginBottom: 20 }}>
        {[{ label: "Today", val: `₵${todayFuel.toFixed(2)}` }, { label: "This week", val: `₵${weekFuel.toFixed(2)}` }, { label: "Litres (7d)", val: totalLiters.toFixed(1) }].map(s => (
          <div key={s.label} style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 10, padding: "12px 10px", textAlign: "center" }}>
            <p style={{ color: C.red, fontSize: 15, fontWeight: 700 }}>{s.val}</p>
            <p style={{ color: C.muted, fontSize: 9, textTransform: "uppercase", letterSpacing: "0.05em", marginTop: 3 }}>{s.label}</p>
          </div>
        ))}
      </div>

      {entries.length === 0 && <EmptyState icon="⛽" msg="No fuel entries yet — tap + Add to log a fill-up" />}
      {entries.map(e => (
        <div key={e.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 0", borderBottom: `1px solid ${C.border}` }}>
          <div>
            <p style={{ color: C.text, fontSize: 13, fontWeight: 500 }}>{e.station || "Fuel fill-up"}</p>
            <p style={{ color: C.muted, fontSize: 11, marginTop: 2 }}>{new Date(e.date).toLocaleDateString("en-GH", { day: "numeric", month: "short" })} · {e.liters}L</p>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <p style={{ color: C.red, fontSize: 14, fontWeight: 600 }}>₵{e.costGhs.toFixed(2)}</p>
            <button onClick={() => deleteEntry(e.id)} style={{ background: "none", border: "none", color: C.dim, fontSize: 16, cursor: "pointer", padding: 4 }}>×</button>
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Fare Calculator Screen ────────────────────────────────────────────────────
const GHANA_ROUTES = [
  { from: "Madina", to: "Circle", fare: 3.50 },
  { from: "Legon", to: "Circle", fare: 3.00 },
  { from: "Adenta", to: "Circle", fare: 4.00 },
  { from: "Achimota", to: "Circle", fare: 2.50 },
  { from: "Dome", to: "Circle", fare: 4.00 },
  { from: "Pokuase", to: "Circle", fare: 6.00 },
  { from: "Amasaman", to: "Circle", fare: 7.00 },
  { from: "Spintex", to: "Circle", fare: 4.00 },
  { from: "Tema", to: "Circle", fare: 5.50 },
  { from: "Ashaiman", to: "Circle", fare: 5.00 },
  { from: "Nungua", to: "Circle", fare: 4.00 },
  { from: "Teshie", to: "Circle", fare: 3.50 },
  { from: "Kasoa", to: "Circle", fare: 5.00 },
  { from: "Weija", to: "Circle", fare: 4.50 },
  { from: "Ablekuma", to: "Circle", fare: 3.00 },
  { from: "Lapaz", to: "Circle", fare: 2.50 },
  { from: "Ofankor", to: "Circle", fare: 5.00 },
  { from: "Kumasi", to: "Accra", fare: 35.00 },
  { from: "Takoradi", to: "Accra", fare: 30.00 },
  { from: "Cape Coast", to: "Accra", fare: 20.00 },
  { from: "Koforidua", to: "Accra", fare: 15.00 },
  { from: "Ho", to: "Accra", fare: 22.00 },
  { from: "Tamale", to: "Accra", fare: 55.00 },
];

function FareScreen() {
  const [search, setSearch] = useState("");
  const [distKm, setDistKm] = useState("");
  const [tab, setTab] = useState("routes");

  const filtered = GHANA_ROUTES.filter(r =>
    r.from.toLowerCase().includes(search.toLowerCase()) ||
    r.to.toLowerCase().includes(search.toLowerCase())
  );

  const ratePerKm = 0.42;
  const customFare = distKm ? (parseFloat(distKm) * ratePerKm).toFixed(2) : null;

  const inp = { width: "100%", background: C.elevated, border: `1px solid ${C.border}`, borderRadius: 8, padding: "11px 14px", color: C.text, fontSize: 14, outline: "none", boxSizing: "border-box" };

  return (
    <div style={{ padding: "20px 24px" }}>
      <h2 style={{ color: C.text, fontSize: 20, fontWeight: 600, marginBottom: 4 }}>Fare Calculator</h2>
      <p style={{ color: C.muted, fontSize: 13, marginBottom: 20 }}>GPRTU standard rates · 2024</p>

      <div style={{ display: "flex", borderBottom: `1px solid ${C.border}`, marginBottom: 20, gap: 20 }}>
        {[["routes", "Routes"], ["custom", "Custom"]].map(([id, label]) => (
          <button key={id} onClick={() => setTab(id)} style={{ background: "none", border: "none", borderBottom: `2px solid ${tab === id ? C.amber : "transparent"}`, padding: "0 0 10px", fontWeight: 600, fontSize: 13, cursor: "pointer", color: tab === id ? C.text : C.muted, marginBottom: -1 }}>
            {label}
          </button>
        ))}
      </div>

      {tab === "routes" ? (
        <>
          <input style={{ ...inp, marginBottom: 14 }} placeholder="Search route (e.g. Madina, Tema...)" value={search} onChange={e => setSearch(e.target.value)} />
          {filtered.length === 0 && <EmptyState icon="🔍" msg="No matching route found" />}
          {filtered.map((r, i) => (
            <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 0", borderBottom: `1px solid ${C.border}` }}>
              <div>
                <p style={{ color: C.text, fontSize: 13, fontWeight: 500 }}>{r.from} → {r.to}</p>
              </div>
              <span style={{ color: C.amber, fontSize: 16, fontWeight: 700 }}>₵{r.fare.toFixed(2)}</span>
            </div>
          ))}
        </>
      ) : (
        <div>
          <p style={{ color: C.muted, fontSize: 12, marginBottom: 8 }}>Enter distance to calculate fare at ₵{ratePerKm}/km</p>
          <input style={{ ...inp, marginBottom: 16 }} placeholder="Distance in km (e.g. 12)" type="number" value={distKm} onChange={e => setDistKm(e.target.value)} />
          {customFare && (
            <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 12, padding: 24, textAlign: "center" }}>
              <p style={{ color: C.muted, fontSize: 12, marginBottom: 8 }}>Estimated fare for {distKm} km</p>
              <p style={{ color: C.amber, fontSize: 40, fontWeight: 800 }}>₵{customFare}</p>
              <p style={{ color: C.muted, fontSize: 11, marginTop: 8 }}>Based on GPRTU rate of ₵{ratePerKm}/km</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── Profile Screen ─────────────────────────────────────────────────────────────
function ProfileScreen({ toast }) {
  const { token, driver, logout } = useAuth();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ route: driver?.route || "", momoNumber: driver?.momoNumber || "", momoProvider: driver?.momoProvider || "mtn" });
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      await api("/drivers/profile", { method: "PATCH", body: JSON.stringify(form) }, token);
      toast("Profile updated!");
      setEditing(false);
    } catch (e) {
      toast(e.message || "Could not save — check your connection");
    } finally { setSaving(false); }
  };

  const row = (label, value) => (
    <div style={{ padding: "13px 0", borderBottom: `1px solid ${C.border}`, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
      <p style={{ color: C.muted, fontSize: 12 }}>{label}</p>
      <p style={{ color: C.text, fontSize: 13, fontWeight: 500 }}>{value || "—"}</p>
    </div>
  );

  const inp = { width: "100%", background: C.elevated, border: `1px solid ${C.border}`, borderRadius: 8, padding: "11px 14px", color: C.text, fontSize: 14, outline: "none", boxSizing: "border-box" };
  const sel = { ...inp, appearance: "none" };
  const lbl = (t) => <p style={{ color: C.muted, fontSize: 11, marginBottom: 6, fontWeight: 500, letterSpacing: "0.05em", textTransform: "uppercase" }}>{t}</p>;

  return (
    <div style={{ padding: "20px 24px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
        <h2 style={{ color: C.text, fontSize: 20, fontWeight: 600 }}>Profile</h2>
        <button onClick={() => setEditing(e => !e)} style={{ background: "none", border: "none", color: C.amber, fontSize: 13, fontWeight: 500, cursor: "pointer" }}>
          {editing ? "Cancel" : "Edit"}
        </button>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 24, padding: "16px 0", borderBottom: `1px solid ${C.border}` }}>
        <div style={{ width: 52, height: 52, borderRadius: 10, background: C.amber + "22", border: `1px solid ${C.amber + "44"}`, display: "flex", alignItems: "center", justifyContent: "center", color: C.amber, fontSize: 18, fontWeight: 700 }}>
          {driver?.name?.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase()}
        </div>
        <div>
          <p style={{ color: C.text, fontSize: 16, fontWeight: 600 }}>{driver?.name}</p>
          <p style={{ color: C.muted, fontSize: 12, marginTop: 2 }}>{driver?.phone}</p>
        </div>
      </div>

      {!editing ? (
        <>
          {row("Vehicle type", driver?.vehicleType)}
          {row("Licence plate", driver?.licencePlate)}
          {row("Route", driver?.route)}
          {row("MoMo number", driver?.momoNumber)}
          {row("MoMo provider", driver?.momoProvider?.toUpperCase())}
        </>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div>{lbl("Route")}<input style={inp} value={form.route} placeholder="e.g. Madina → Circle" onChange={e => setForm(f => ({ ...f, route: e.target.value }))} /></div>
          <div>{lbl("MoMo number")}<input style={inp} value={form.momoNumber} placeholder="0244000000" onChange={e => setForm(f => ({ ...f, momoNumber: e.target.value }))} /></div>
          <div>
            {lbl("MoMo provider")}
            <select style={sel} value={form.momoProvider} onChange={e => setForm(f => ({ ...f, momoProvider: e.target.value }))}>
              <option value="mtn">MTN MoMo</option>
              <option value="vodafone">Vodafone Cash</option>
              <option value="airteltigo">AirtelTigo Money</option>
            </select>
          </div>
          <button onClick={save} disabled={saving} style={{ background: C.amber, border: "none", borderRadius: 8, padding: "13px 0", color: C.bg, fontWeight: 700, fontSize: 14, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
            {saving ? <Spinner size={16} color={C.bg} /> : "Save changes"}
          </button>
        </div>
      )}

      <button onClick={logout} style={{ width: "100%", marginTop: 32, background: C.elevated, border: `1px solid ${C.border}`, borderRadius: 8, padding: "13px 0", color: C.red, fontWeight: 600, fontSize: 14, cursor: "pointer" }}>
        Sign out
      </button>
    </div>
  );
}

// ── More Screen ────────────────────────────────────────────────────────────────
function MoreScreen({ setScreen }) {
  const items = [
    { icon: "⛽", label: "Fuel Tracker", sub: "Log fuel costs", screen: "fuel", accent: "#F97316" },
    { icon: "🧮", label: "Fare Calc", sub: "GPRTU rates", screen: "fare", accent: "#FCD34D" },
    { icon: "☰", label: "History", sub: "All transactions", screen: "history", accent: "#60A5FA" },
    { icon: "👤", label: "Profile", sub: "Edit your details", screen: "profile", accent: "#A78BFA" },
    { icon: "🔔", label: "Alerts", sub: "Notifications", screen: "notifications", accent: "#F87171" },
    { icon: "📊", label: "Earnings", sub: "Financial overview", screen: "earnings", accent: "#34D399" },
  ];
  return (
    <div style={{ padding: "20px 20px" }}>
      <h2 style={{ color: C.text, fontSize: 22, fontWeight: 800, marginBottom: 4, letterSpacing: -0.5 }}>More</h2>
      <p style={{ color: C.muted, fontSize: 13, marginBottom: 20 }}>Tools & settings</p>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
        {items.map(item => (
          <button key={item.screen} onClick={() => setScreen(item.screen)} style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 16, padding: "18px 16px 16px", cursor: "pointer", textAlign: "left", display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={{ width: 40, height: 40, borderRadius: 12, background: item.accent + "20", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20 }}>{item.icon}</div>
            <div>
              <p style={{ color: C.text, fontSize: 14, fontWeight: 700 }}>{item.label}</p>
              <p style={{ color: C.muted, fontSize: 11, marginTop: 3 }}>{item.sub}</p>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

// ── Map Screen ────────────────────────────────────────────────────────────────
function AutoCenter({ pos }) {
  const map = useMap();
  const firstRef = useRef(true);
  useEffect(() => {
    if (!pos) return;
    if (firstRef.current) { map.setView(pos, 16); firstRef.current = false; }
  }, [pos, map]);
  return null;
}

const driverPinIcon = L.divIcon({
  className: "",
  html: `<div style="width:20px;height:20px;background:#F97316;border:3px solid #fff;border-radius:50%;box-shadow:0 2px 12px rgba(249,115,22,0.6)"></div>`,
  iconSize: [18, 18],
  iconAnchor: [9, 9],
  popupAnchor: [0, -12],
});

function MapScreen() {
  const { driver } = useAuth();
  const [pos, setPos] = useState(null);
  const [accuracy, setAccuracy] = useState(null);
  const [speed, setSpeed] = useState(null);
  const [gpsError, setGpsError] = useState("");
  const [mapRef, setMapRef] = useState(null);
  const ACCRA = [5.6037, -0.187];

  useEffect(() => {
    if (!navigator.geolocation) {
      setGpsError("GPS is not supported on this device.");
      return;
    }
    const id = navigator.geolocation.watchPosition(
      ({ coords }) => {
        setPos([coords.latitude, coords.longitude]);
        setAccuracy(Math.round(coords.accuracy));
        setSpeed(coords.speed != null ? Math.round(coords.speed * 3.6) : null);
        setGpsError("");
      },
      (err) => {
        if (err.code === 1) setGpsError("Location access denied — tap your browser's lock icon and allow location.");
        else setGpsError("Unable to get GPS signal. Make sure location is enabled.");
      },
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 15000 }
    );
    return () => navigator.geolocation.clearWatch(id);
  }, []);

  const centerOnMe = () => {
    if (pos && mapRef) mapRef.flyTo(pos, 16, { duration: 0.8 });
  };

  return (
    <div>
      <div style={{ padding: "20px 24px 14px" }}>
        <h2 style={{ color: C.text, fontSize: 20, fontWeight: 600, marginBottom: 4 }}>My Location</h2>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <p style={{ color: gpsError ? C.red : pos ? C.green : C.muted, fontSize: 12 }}>
            {gpsError || (pos ? `GPS active · ±${accuracy}m` : "Acquiring GPS signal...")}
          </p>
          {speed != null && (
            <span style={{ background: speed > 80 ? C.red + "20" : C.amber + "20", border: `1px solid ${speed > 80 ? C.red + "50" : C.amber + "50"}`, color: speed > 80 ? C.red : C.amber, fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 20 }}>
              {speed} km/h
            </span>
          )}
        </div>
      </div>

      <div style={{ position: "relative", height: 400, margin: "0 0 16px" }}>
        <MapContainer
          center={pos || ACCRA}
          zoom={14}
          ref={setMapRef}
          style={{ height: "100%", width: "100%" }}
          zoomControl={true}
          scrollWheelZoom={true}
        >
          <TileLayer
            attribution='&copy; <a href="https://openstreetmap.org">OSM</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <AutoCenter pos={pos} />
          {pos && (
            <Marker position={pos} icon={driverPinIcon}>
              <Popup>
                <div style={{ textAlign: "center", minWidth: 120 }}>
                  <strong>{driver?.name || "Driver"}</strong><br />
                  <span style={{ fontSize: 11, color: "#666" }}>{driver?.route || driver?.vehicleType || "Troski"}</span>
                </div>
              </Popup>
            </Marker>
          )}
        </MapContainer>

        <button
          onClick={centerOnMe}
          title="Center on my location"
          style={{ position: "absolute", bottom: 12, right: 12, zIndex: 1000, width: 40, height: 40, borderRadius: "50%", background: C.surface, border: `1px solid ${C.border}`, color: pos ? C.amber : C.muted, fontSize: 20, cursor: pos ? "pointer" : "default", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 2px 8px rgba(0,0,0,0.4)" }}
        >
          ⊕
        </button>
      </div>

      {pos && (
        <div style={{ padding: "0 24px 20px", display: "flex", gap: 10 }}>
          {[
            { label: "Latitude", value: pos[0].toFixed(5) },
            { label: "Longitude", value: pos[1].toFixed(5) },
            { label: "Accuracy", value: `±${accuracy}m` },
          ].map(s => (
            <div key={s.label} style={{ flex: 1, background: C.surface, border: `1px solid ${C.border}`, borderRadius: 10, padding: "10px 12px" }}>
              <p style={{ color: C.muted, fontSize: 9, textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 4 }}>{s.label}</p>
              <p style={{ color: C.text, fontSize: 12, fontWeight: 600 }}>{s.value}</p>
            </div>
          ))}
        </div>
      )}

      {!pos && !gpsError && (
        <div style={{ padding: "0 24px 20px", display: "flex", justifyContent: "center" }}>
          <Spinner size={20} />
        </div>
      )}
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
    { id: "home",     icon: "⊙", label: "Home"    },
    { id: "seats",    icon: "🪑", label: "Seats"   },
    { id: "map",      icon: "◎", label: "Map"     },
    { id: "qr",       icon: "▣", label: "QR"      },
    { id: "earnings", icon: "◈", label: "Earnings" },
    { id: "more",     icon: "⋯", label: "More"    },
  ];

  if (loading) return (
    <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "100vh", background: C.bg }}>
      <div style={{ textAlign: "center" }}>
        <div style={{ fontSize: 36, fontWeight: 900, color: C.amber, letterSpacing: -1, marginBottom: 20 }}>Troski</div>
        <Spinner size={24} />
      </div>
    </div>
  );

  return (
    <div style={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "100vh", background: "#060300", fontFamily: "'Inter', 'Segoe UI', system-ui, sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:ital,opsz,wght@0,14..32,400;0,14..32,500;0,14..32,600;0,14..32,700;0,14..32,800;0,14..32,900&display=swap');
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes slideDown { from { opacity:0; transform:translateX(-50%) translateY(-14px); } to { opacity:1; transform:translateX(-50%) translateY(0); } }
        @keyframes fadeUp { from { opacity:0; transform:translateY(8px); } to { opacity:1; transform:translateY(0); } }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        input, select { color: #FFF8EF; font-family: inherit; }
        input::placeholder { color: #503618; }
        select option { background: #1A1005; }
        ::-webkit-scrollbar { width: 0px; }
        button { font-family: inherit; }
      `}</style>

      {toastMsg && <Toast msg={toastMsg} onClose={() => setToastMsg(null)} />}

      <div style={{ width: 390, minHeight: 750, maxHeight: 880, background: C.bg, borderRadius: 44, overflow: "hidden", display: "flex", flexDirection: "column", boxShadow: "0 60px 120px rgba(249,115,22,0.15), 0 0 0 1px #38250E", position: "relative" }}>

        {/* Status bar */}
        <div style={{ background: C.bg, padding: "16px 28px 8px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ color: C.muted, fontSize: 12, fontWeight: 500 }}>{new Date().toLocaleTimeString("en-GH", { hour: "2-digit", minute: "2-digit" })}</span>
          {driver && (
            <div style={{ display: "flex", gap: 6, alignItems: "center", background: driver?.isOnline ? C.green + "18" : C.dim + "60", padding: "3px 10px", borderRadius: 20 }}>
              <div style={{ width: 5, height: 5, borderRadius: "50%", background: driver?.isOnline ? C.green : C.muted }} />
              <span style={{ color: driver?.isOnline ? C.green : C.muted, fontSize: 10, fontWeight: 600 }}>{driver?.isOnline ? "Online" : "Offline"}</span>
            </div>
          )}
        </div>

        <div style={{ flex: 1, overflowY: "auto", paddingBottom: driver ? 80 : 0 }}>
          {!driver ? <LoginScreen /> : (
            <>
              {screen === "home"          && <HomeScreen setScreen={setScreen} toast={toast} />}
              {screen === "seats"         && <SeatsScreen />}
              {screen === "map"           && <MapScreen />}
              {screen === "qr"            && <QRScreen />}
              {screen === "history"       && <HistoryScreen />}
              {screen === "earnings"      && <EarningsScreen />}
              {screen === "notifications" && <NotificationsScreen />}
              {screen === "fuel"          && <FuelScreen />}
              {screen === "fare"          && <FareScreen />}
              {screen === "profile"       && <ProfileScreen toast={toast} />}
              {screen === "more"          && <MoreScreen setScreen={setScreen} />}
            </>
          )}
        </div>

        {/* Bottom nav */}
        {driver && (
          <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, background: C.surface, borderTop: `1px solid ${C.border}`, display: "flex", padding: "8px 4px 20px" }}>
            {navItems.map(item => {
              const active = screen === item.id;
              return (
                <button key={item.id} onClick={() => setScreen(item.id)} style={{ flex: 1, background: "none", border: "none", cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", gap: 4, padding: "4px 0", position: "relative" }}>
                  {active && <div style={{ position: "absolute", top: -8, left: "50%", transform: "translateX(-50%)", width: 20, height: 2, background: C.amber, borderRadius: 2 }} />}
                  <span style={{ fontSize: 16, filter: active ? "none" : "grayscale(1)", opacity: active ? 1 : 0.4 }}>{item.icon}</span>
                  <span style={{ fontSize: 9, fontWeight: active ? 700 : 400, color: active ? C.amber : C.muted }}>{item.label}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default function App() {
  return <AuthProvider><AppShell /></AuthProvider>;
}
