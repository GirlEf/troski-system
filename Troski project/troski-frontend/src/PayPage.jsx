import { useState, useEffect, useRef } from "react";
import { useSearchParams } from "react-router-dom";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const C = {
  bg:      "#0F0800",
  surface: "#1A1005",
  elevated:"#251808",
  border:  "#38250E",
  orange:  "#F97316",
  green:   "#22C55E",
  red:     "#EF4444",
  text:    "#FFF8EF",
  muted:   "#9A8272",
  white:   "#FFFFFF",
};

// Detect network from Ghana phone prefix
const detectNetwork = (phone) => {
  const p = phone.replace(/\s/g, "").replace(/^\+233/, "0");
  if (/^0(24|25|53|54|55|59)/.test(p)) return "mtn";
  if (/^0(20|50)/.test(p))             return "vodafone";
  if (/^0(26|27|56|57)/.test(p))       return "airteltigo";
  return null;
};

const NETWORKS = {
  mtn:        { label: "MTN MoMo",       color: "#FFD700", prefix: "024 / 054 / 055" },
  vodafone:   { label: "Telecel Cash",   color: "#E60000", prefix: "020 / 050" },
  airteltigo: { label: "AirtelTigo Money", color: "#FF6600", prefix: "026 / 056 / 057" },
};

const Spinner = ({ size = 24, color = C.orange }) => (
  <div style={{ width: size, height: size, border: `2px solid ${color}22`, borderTop: `2px solid ${color}`, borderRadius: "50%", animation: "spin 0.7s linear infinite", flexShrink: 0 }} />
);

export default function PayPage() {
  const [params] = useSearchParams();
  const troskiId = params.get("id");

  const [driver, setDriver]       = useState(null);
  const [driverErr, setDriverErr] = useState("");

  const [phone, setPhone]         = useState("");
  const [network, setNetwork]     = useState(null);
  const [amount, setAmount]       = useState("");
  const [step, setStep]           = useState("enter"); // enter | pending | success | failed
  const [error, setError]         = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [paidAmount, setPaidAmount] = useState(null);

  const pollRef = useRef(null);
  const refRef  = useRef(null);

  // Fetch driver info on load
  useEffect(() => {
    if (!troskiId) { setDriverErr("Invalid payment link."); return; }
    fetch(`${API}/payments/driver/${troskiId}`)
      .then(r => r.json())
      .then(d => { if (d.success) setDriver(d.driver); else setDriverErr(d.message); })
      .catch(() => setDriverErr("Could not load driver info. Check your connection."));
  }, [troskiId]);

  // Auto-detect network when phone changes
  useEffect(() => {
    const detected = detectNetwork(phone);
    if (detected) setNetwork(detected);
  }, [phone]);

  // Poll payment status every 3s while pending
  useEffect(() => {
    if (step !== "pending") { clearInterval(pollRef.current); return; }
    pollRef.current = setInterval(async () => {
      try {
        const r = await fetch(`${API}/payments/status/${refRef.current}`);
        const d = await r.json();
        if (d.status === "success") { clearInterval(pollRef.current); setPaidAmount(d.amount); setStep("success"); }
        if (d.status === "failed")  { clearInterval(pollRef.current); setError("Payment was declined or timed out."); setStep("failed"); }
      } catch (_) {}
    }, 3000);
    return () => clearInterval(pollRef.current);
  }, [step]);

  const handlePay = async () => {
    if (!amount || parseFloat(amount) <= 0) return setError("Enter a valid amount.");
    if (!phone || phone.length < 10)        return setError("Enter a valid 10-digit phone number.");
    if (!network)                           return setError("Select your mobile money network.");
    setSubmitting(true); setError("");
    try {
      const r = await fetch(`${API}/payments/initiate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ troskiId, passengerPhone: phone.replace(/\s/g,""), network, amount: parseFloat(amount), route: driver?.route }),
      });
      const d = await r.json();
      if (!d.success) throw new Error(d.message);
      refRef.current = d.reference;
      setStep("pending");
    } catch (e) {
      setError(e.message);
    } finally {
      setSubmitting(false);
    }
  };

  const reset = () => { setStep("enter"); setPhone(""); setAmount(""); setNetwork(null); setError(""); };

  // ── Loading driver ──
  if (!driver && !driverErr) return (
    <Page>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16, padding: 40 }}>
        <Spinner size={32} />
        <p style={{ color: C.muted, fontSize: 14 }}>Loading payment info...</p>
      </div>
    </Page>
  );

  if (driverErr) return (
    <Page>
      <div style={{ textAlign: "center", padding: 40 }}>
        <div style={{ fontSize: 48, marginBottom: 16 }}>⚠️</div>
        <p style={{ color: C.red, fontSize: 15, fontWeight: 600 }}>{driverErr}</p>
      </div>
    </Page>
  );

  // ── Success ──
  if (step === "success") return (
    <Page>
      <div style={{ textAlign: "center", padding: "32px 0 24px" }}>
        <div style={{ width: 72, height: 72, borderRadius: "50%", background: C.green + "20", border: `2px solid ${C.green}40`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 32, margin: "0 auto 20px" }}>✓</div>
        <h2 style={{ color: C.green, fontSize: 24, fontWeight: 800, marginBottom: 6 }}>Payment Successful!</h2>
        <p style={{ color: C.muted, fontSize: 14, marginBottom: 28 }}>Thank you for using Troski</p>
        <div style={{ background: C.elevated, borderRadius: 14, padding: 20, textAlign: "left", marginBottom: 24 }}>
          <InfoRow label="Driver"   value={driver.name} />
          <InfoRow label="Amount"   value={`₵${parseFloat(paidAmount || amount).toFixed(2)}`} highlight />
          <InfoRow label="Network"  value={NETWORKS[network]?.label} />
          <InfoRow label="Troski ID" value={troskiId} last />
        </div>
        <button onClick={reset} style={btnStyle(C.elevated, C.text, C.border)}>Pay Again</button>
      </div>
    </Page>
  );

  // ── Failed ──
  if (step === "failed") return (
    <Page>
      <div style={{ textAlign: "center", padding: "32px 0 24px" }}>
        <div style={{ fontSize: 48, marginBottom: 16 }}>❌</div>
        <h2 style={{ color: C.red, fontSize: 22, fontWeight: 800, marginBottom: 8 }}>Payment Failed</h2>
        <p style={{ color: C.muted, fontSize: 14, marginBottom: 28 }}>{error}</p>
        <button onClick={reset} style={btnStyle(C.orange)}>Try Again</button>
      </div>
    </Page>
  );

  // ── Pending ──
  if (step === "pending") return (
    <Page>
      <div style={{ textAlign: "center", padding: "32px 0 24px" }}>
        <Spinner size={48} />
        <h2 style={{ color: C.text, fontSize: 20, fontWeight: 800, marginTop: 24, marginBottom: 8 }}>Check your phone</h2>
        <p style={{ color: C.muted, fontSize: 14, marginBottom: 4 }}>A MoMo prompt has been sent to</p>
        <p style={{ color: C.orange, fontSize: 18, fontWeight: 700, marginBottom: 28 }}>{phone}</p>
        <div style={{ background: C.elevated, borderRadius: 14, padding: 20, textAlign: "left", marginBottom: 24 }}>
          <InfoRow label="Driver"  value={driver.name} />
          <InfoRow label="Amount"  value={`₵${parseFloat(amount).toFixed(2)}`} highlight />
          <InfoRow label="Network" value={NETWORKS[network]?.label} last />
        </div>
        <p style={{ color: C.muted, fontSize: 12 }}>Waiting for your approval...</p>
      </div>
    </Page>
  );

  // ── Enter amount & phone ──
  return (
    <Page>
      {/* Driver card */}
      <div style={{ background: `linear-gradient(135deg, ${C.orange}, #B94208)`, borderRadius: 16, padding: "20px 20px 18px", marginBottom: 24, position: "relative", overflow: "hidden" }}>
        <div style={{ position: "absolute", right: -20, top: -20, width: 100, height: 100, borderRadius: "50%", background: "rgba(255,255,255,0.08)" }} />
        <p style={{ color: "rgba(0,0,0,0.5)", fontSize: 11, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 6 }}>Paying</p>
        <p style={{ color: C.bg, fontSize: 22, fontWeight: 900, marginBottom: 2 }}>{driver.name}</p>
        <p style={{ color: "rgba(0,0,0,0.5)", fontSize: 13 }}>{driver.route || driver.vehicleType}</p>
      </div>

      {/* Amount */}
      <div style={{ marginBottom: 20 }}>
        <Label>Fare amount (GHS)</Label>
        <div style={{ position: "relative" }}>
          <span style={{ position: "absolute", left: 16, top: "50%", transform: "translateY(-50%)", color: C.orange, fontSize: 22, fontWeight: 800 }}>₵</span>
          <input
            type="number" min="0.50" step="0.50" placeholder="0.00" value={amount}
            onChange={e => setAmount(e.target.value)}
            style={{ width: "100%", background: C.elevated, border: `1px solid ${C.border}`, borderRadius: 12, padding: "16px 16px 16px 40px", color: C.text, fontSize: 24, fontWeight: 800, outline: "none", boxSizing: "border-box" }}
          />
        </div>
        <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
          {[2, 3, 5, 10].map(p => (
            <button key={p} onClick={() => setAmount(String(p))} style={{ flex: 1, background: amount == p ? C.orange : C.elevated, border: `1px solid ${amount == p ? C.orange : C.border}`, borderRadius: 8, padding: "9px 0", color: amount == p ? C.bg : C.text, fontWeight: 700, fontSize: 14, cursor: "pointer" }}>₵{p}</button>
          ))}
        </div>
      </div>

      {/* Phone number */}
      <div style={{ marginBottom: 16 }}>
        <Label>Your MoMo phone number</Label>
        <input
          type="tel" placeholder="0244 000 000" value={phone}
          onChange={e => setPhone(e.target.value)}
          style={{ width: "100%", background: C.elevated, border: `1px solid ${C.border}`, borderRadius: 12, padding: "14px 16px", color: C.text, fontSize: 16, outline: "none", boxSizing: "border-box" }}
        />
      </div>

      {/* Network selector */}
      <div style={{ marginBottom: 24 }}>
        <Label>Mobile money network</Label>
        <div style={{ display: "flex", gap: 8 }}>
          {Object.entries(NETWORKS).map(([key, net]) => {
            const active = network === key;
            return (
              <button key={key} onClick={() => setNetwork(key)} style={{ flex: 1, background: active ? net.color + "20" : C.elevated, border: `2px solid ${active ? net.color : C.border}`, borderRadius: 10, padding: "10px 4px", cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
                <span style={{ color: active ? net.color : C.muted, fontSize: 11, fontWeight: 700 }}>{net.label.split(" ")[0]}</span>
                <span style={{ color: C.muted, fontSize: 9 }}>{net.prefix}</span>
              </button>
            );
          })}
        </div>
      </div>

      {error && <p style={{ color: C.red, fontSize: 13, marginBottom: 14, padding: "10px 14px", background: C.red + "12", borderRadius: 8 }}>{error}</p>}

      <button
        onClick={handlePay} disabled={submitting || !amount || !phone || !network}
        style={{ width: "100%", background: submitting || !amount || !phone || !network ? C.elevated : `linear-gradient(135deg, ${C.orange}, #B94208)`, border: "none", borderRadius: 12, padding: "16px 0", color: submitting || !amount || !phone || !network ? C.muted : C.bg, fontWeight: 800, fontSize: 17, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 10, boxShadow: amount && phone && network ? `0 8px 24px ${C.orange}40` : "none", transition: "all 0.2s" }}
      >
        {submitting ? <><Spinner size={20} color={C.bg} /> Sending prompt...</> : "Pay Now →"}
      </button>

      <p style={{ color: C.muted, fontSize: 11, textAlign: "center", marginTop: 16 }}>
        You will receive a USSD prompt on your phone to approve payment
      </p>
    </Page>
  );
}

// ── Shared components ─────────────────────────────────────────────────────────
function Page({ children }) {
  return (
    <div style={{ minHeight: "100vh", background: C.bg, display: "flex", justifyContent: "center", alignItems: "flex-start", padding: "24px 16px 40px", fontFamily: "'Inter','Segoe UI',system-ui,sans-serif" }}>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } } * { box-sizing: border-box; margin: 0; padding: 0; } input { color: #FFF8EF; font-family: inherit; } input::placeholder { color: #503618; }`}</style>
      <div style={{ width: "100%", maxWidth: 400, background: C.surface, borderRadius: 24, padding: 24, boxShadow: `0 32px 80px rgba(0,0,0,0.6), 0 0 0 1px ${C.border}` }}>
        <div style={{ textAlign: "center", marginBottom: 24 }}>
          <span style={{ fontSize: 28, fontWeight: 900, color: C.orange, letterSpacing: -1 }}>Troski</span>
          <p style={{ color: C.muted, fontSize: 11, marginTop: 2 }}>Passenger Payment</p>
        </div>
        {children}
      </div>
    </div>
  );
}

function Label({ children }) {
  return <p style={{ color: C.muted, fontSize: 11, fontWeight: 700, letterSpacing: "0.07em", textTransform: "uppercase", marginBottom: 8 }}>{children}</p>;
}

function InfoRow({ label, value, highlight, last }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingBottom: last ? 0 : 12, marginBottom: last ? 0 : 12, borderBottom: last ? "none" : `1px solid ${C.border}` }}>
      <span style={{ color: C.muted, fontSize: 13 }}>{label}</span>
      <span style={{ color: highlight ? C.orange : C.text, fontSize: 13, fontWeight: highlight ? 800 : 600 }}>{value}</span>
    </div>
  );
}

function btnStyle(bg, color = C.bg, border) {
  return { width: "100%", background: bg, border: border ? `1px solid ${border}` : "none", borderRadius: 12, padding: "14px 0", color, fontWeight: 700, fontSize: 15, cursor: "pointer" };
}
