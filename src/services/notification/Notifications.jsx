import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { API } from "../../shared/api";
import { PermissionGuard } from "../../shared/auth";
import { usePageActions } from "../../shared/pageAccess";

const emptySend = { recipientType: "ROLE", recipientId: "", title: "", message: "", category: "GENERAL", channels: ["INAPP"], email: "", phone: "" };
const emptyEmailConfig = { host: "", port: "587", secure: false, user: "", password: "", fromAddress: "" };
const emptySmsConfig = { accountSid: "", authToken: "", fromNumber: "" };
const notifTabs = [
  { key: "overview", label: "Overview" },
  { key: "channels", label: "Channels" },
  { key: "send", label: "Send Notification" },
  { key: "logs", label: "Delivery Logs" },
  { key: "preferences", label: "My Preferences" }
];

function dateTime(value) {
  return value ? new Date(value).toLocaleString() : "-";
}

function statusClass(status) {
  return String(status || "").toUpperCase() === "SENT" ? "active" : String(status || "").toUpperCase() === "FAILED" ? "inactive" : "";
}

export default function Notifications() {
  const nav = useNavigate();
  const can = usePageActions();
  const { notifSection } = useParams();
  const [summary, setSummary] = useState({ total_notifications: 0, channelStats: [] });
  const [channels, setChannels] = useState([]);
  const [logs, setLogs] = useState([]);
  const [sendForm, setSendForm] = useState(emptySend);
  const [emailConfig, setEmailConfig] = useState(emptyEmailConfig);
  const [smsConfig, setSmsConfig] = useState(emptySmsConfig);
  const [emailActive, setEmailActive] = useState(false);
  const [smsActive, setSmsActive] = useState(false);
  const [preferences, setPreferences] = useState({ email_enabled: true, sms_enabled: true, inapp_enabled: true, email_address: "", phone_number: "" });
  const [activeTab, setActiveTab] = useState("overview");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);
  const notifTabKeys = notifTabs.map(tab => tab.key);

  const emailChannel = useMemo(() => channels.find(c => c.channel_code === "EMAIL"), [channels]);
  const smsChannel = useMemo(() => channels.find(c => c.channel_code === "SMS"), [channels]);

  function load() {
    setError("");
    return Promise.all([
      API.get("/api/notifications/summary").then(r => setSummary(r.data)),
      API.get("/api/notifications/channels").then(r => setChannels(r.data)),
      API.get("/api/notifications/logs").then(r => setLogs(r.data)),
      API.get("/api/notifications/preferences").then(r => setPreferences(r.data))
    ]).catch(err => setError(err.response?.data?.message || "Unable to load notification records"));
  }

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    setActiveTab(notifTabKeys.includes(notifSection) ? notifSection : "overview");
  }, [notifSection]);

  useEffect(() => {
    setEmailActive(emailChannel?.is_active || false);
    setSmsActive(smsChannel?.is_active || false);
  }, [emailChannel, smsChannel]);

  function openTab(tab) {
    setActiveTab(tab);
    nav(`/notifications/${tab}`);
  }

  function changeSend(e) {
    const { name, value } = e.target;
    setSendForm({ ...sendForm, [name]: value });
  }

  function toggleSendChannel(channel) {
    setSendForm(current => ({
      ...current,
      channels: current.channels.includes(channel) ? current.channels.filter(c => c !== channel) : [...current.channels, channel]
    }));
  }

  function changeEmailConfig(e) {
    const { name, value } = e.target;
    setEmailConfig({ ...emailConfig, [name]: value });
  }

  function changeSmsConfig(e) {
    const { name, value } = e.target;
    setSmsConfig({ ...smsConfig, [name]: value });
  }

  function changePreferences(e) {
    const { name, value, type, checked } = e.target;
    setPreferences({ ...preferences, [name]: type === "checkbox" ? checked : value });
  }

  async function submitSend(e) {
    e.preventDefault();
    if (!can("CREATE")) return setError("You do not have permission to do this.");
    setLoading(true);
    setError("");
    setNotice("");
    try {
      await API.post("/api/notifications/send", sendForm);
      setSendForm(emptySend);
      setNotice("Notification sent");
      await load();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to send notification");
    } finally {
      setLoading(false);
    }
  }

  async function saveEmailChannel(e) {
    e.preventDefault();
    if (!can("EDIT")) return setError("You do not have permission to do this.");
    setLoading(true);
    setError("");
    setNotice("");
    try {
      await API.put("/api/notifications/channels/EMAIL", { providerCode: "SMTP", isActive: emailActive, config: emailConfig });
      setEmailConfig(emptyEmailConfig);
      setNotice("Email channel saved");
      await load();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to save email channel");
    } finally {
      setLoading(false);
    }
  }

  async function saveSmsChannel(e) {
    e.preventDefault();
    if (!can("EDIT")) return setError("You do not have permission to do this.");
    setLoading(true);
    setError("");
    setNotice("");
    try {
      await API.put("/api/notifications/channels/SMS", { providerCode: "TWILIO", isActive: smsActive, config: smsConfig });
      setSmsConfig(emptySmsConfig);
      setNotice("SMS channel saved");
      await load();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to save SMS channel");
    } finally {
      setLoading(false);
    }
  }

  async function savePreferences(e) {
    e.preventDefault();
    if (!can("EDIT")) return setError("You do not have permission to do this.");
    setLoading(true);
    setError("");
    setNotice("");
    try {
      await API.put("/api/notifications/preferences", {
        emailEnabled: preferences.email_enabled,
        smsEnabled: preferences.sms_enabled,
        inappEnabled: preferences.inapp_enabled,
        emailAddress: preferences.email_address,
        phoneNumber: preferences.phone_number
      });
      setNotice("Preferences saved");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to save preferences");
    } finally {
      setLoading(false);
    }
  }

  function WorkspaceHead({ title, description }) {
    return (
      <div className="finance-section-head">
        <div>
          <h3>{title}</h3>
          <p>{description}</p>
        </div>
      </div>
    );
  }

  return (
    <PermissionGuard permission="NOTIFICATION_VIEW">
      <section className="builder-page finance-page">
        <div className="builder-hero finance-hero">
          <div>
            <p className="eyebrow">Digital University Kerala</p>
            <h2>Notification Centre</h2>
            <p>Configure email and SMS channels, send notifications, and review delivery logs across email, SMS, and in-app.</p>
          </div>
          <div className="builder-stats">
            <div><span>Total Notifications</span><strong>{summary.total_notifications || 0}</strong></div>
            <div><span>Email Channel</span><strong>{emailChannel?.is_active ? "Active" : "Not configured"}</strong></div>
            <div><span>SMS Channel</span><strong>{smsChannel?.is_active ? "Active" : "Not configured"}</strong></div>
          </div>
        </div>

        {error && <p className="card error">{error}</p>}
        {notice && <p className="card success">{notice}</p>}

        <div className="finance-content">
          <div className="card finance-filterbar">
            {notifTabs.map(tab => (
              <button key={tab.key} type="button" className={activeTab === tab.key ? "" : "secondary"} onClick={() => openTab(tab.key)}>{tab.label}</button>
            ))}
          </div>

          {activeTab === "overview" && (
            <div className="finance-overview">
              <div className="grid grid3">
                <div className="card metric"><span>Total Notifications</span><strong>{summary.total_notifications || 0}</strong></div>
                <div className="card metric"><span>Email</span><strong>{emailChannel?.is_active ? "Configured" : "Stub only"}</strong></div>
                <div className="card metric"><span>SMS</span><strong>{smsChannel?.is_active ? "Configured" : "Stub only"}</strong></div>
              </div>
              <div className="card table-card">
                <div className="admin-card-title"><div><h3>Delivery Stats by Channel</h3><p>Counts grouped by channel and status</p></div></div>
                <div className="table-wrap">
                  <table>
                    <thead><tr><th>Channel</th><th>Status</th><th>Count</th></tr></thead>
                    <tbody>{(summary.channelStats || []).map((row, index) => <tr key={index}><td>{row.channel}</td><td><span className={`status-badge ${statusClass(row.status)}`}>{row.status}</span></td><td>{row.count}</td></tr>)}</tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === "channels" && (
            <>
              <form className="card builder-form" onSubmit={saveEmailChannel}>
                <WorkspaceHead title="Email Channel (SMTP)" description="Save SMTP credentials to send real email. Leave blank and inactive to keep it stub-only and log deliveries only." />
                <div className="builder-fields finance-fields">
                  <div><label>SMTP Host</label><input name="host" value={emailConfig.host} onChange={changeEmailConfig} placeholder={emailChannel?.config?.host || "smtp.example.com"} /></div>
                  <div><label>SMTP Port</label><input name="port" value={emailConfig.port} onChange={changeEmailConfig} /></div>
                  <div><label>SMTP User</label><input name="user" value={emailConfig.user} onChange={changeEmailConfig} placeholder={emailChannel?.config?.user || ""} /></div>
                  <div><label>SMTP Password</label><input type="password" name="password" value={emailConfig.password} onChange={changeEmailConfig} placeholder={emailChannel?.config?.has_password ? "Leave blank to keep existing" : ""} /></div>
                  <div><label>From Address</label><input name="fromAddress" value={emailConfig.fromAddress} onChange={changeEmailConfig} placeholder={emailChannel?.config?.fromAddress || ""} /></div>
                  <label className="toggle-field"><input type="checkbox" checked={emailActive} onChange={e => setEmailActive(e.target.checked)} /><span>{emailActive ? "Active" : "Inactive"}</span></label>
                </div>
                <div className="actions"><button disabled={loading || !can("EDIT")}>Save Email Channel</button></div>
              </form>

              <form className="card builder-form" onSubmit={saveSmsChannel}>
                <WorkspaceHead title="SMS Channel" description="Save provider credentials (Twilio-compatible REST API) to send real SMS. Leave inactive to keep it stub-only." />
                <div className="builder-fields finance-fields">
                  <div><label>Account SID</label><input name="accountSid" value={smsConfig.accountSid} onChange={changeSmsConfig} placeholder={smsChannel?.config?.accountSid || ""} /></div>
                  <div><label>Auth Token</label><input type="password" name="authToken" value={smsConfig.authToken} onChange={changeSmsConfig} placeholder={smsChannel?.config?.has_auth_token ? "Leave blank to keep existing" : ""} /></div>
                  <div><label>From Number</label><input name="fromNumber" value={smsConfig.fromNumber} onChange={changeSmsConfig} placeholder={smsChannel?.config?.fromNumber || ""} /></div>
                  <label className="toggle-field"><input type="checkbox" checked={smsActive} onChange={e => setSmsActive(e.target.checked)} /><span>{smsActive ? "Active" : "Inactive"}</span></label>
                </div>
                <div className="actions"><button disabled={loading || !can("EDIT")}>Save SMS Channel</button></div>
              </form>
            </>
          )}

          {activeTab === "send" && (
            <form className="card builder-form" onSubmit={submitSend}>
              <WorkspaceHead title="Send Notification" description="Send to a role, a specific user, or broadcast to everyone across the selected channels." />
              <div className="builder-fields finance-fields">
                <div><label>Recipient Type</label><select name="recipientType" value={sendForm.recipientType} onChange={changeSend}><option value="ROLE">Role</option><option value="USER">User</option><option value="BROADCAST">Broadcast (everyone)</option></select></div>
                {sendForm.recipientType !== "BROADCAST" && (
                  <div><label>{sendForm.recipientType === "ROLE" ? "Role Code" : "User ID"}</label><input name="recipientId" value={sendForm.recipientId} onChange={changeSend} placeholder={sendForm.recipientType === "ROLE" ? "e.g. FINANCE_OFFICER" : "e.g. 4"} /></div>
                )}
                <div><label>Category</label><input name="category" value={sendForm.category} onChange={changeSend} /></div>
                <div><label>Title</label><input name="title" value={sendForm.title} onChange={changeSend} /></div>
                <div className="full-width"><label>Message</label><textarea name="message" value={sendForm.message} onChange={changeSend} rows={3} /></div>
                <div>
                  <label>Channels</label>
                  <div className="actions">
                    {["INAPP", "EMAIL", "SMS"].map(channel => (
                      <label key={channel} className="toggle-field"><input type="checkbox" checked={sendForm.channels.includes(channel)} onChange={() => toggleSendChannel(channel)} /><span>{channel}</span></label>
                    ))}
                  </div>
                </div>
                {sendForm.channels.includes("EMAIL") && <div><label>Recipient Email</label><input name="email" value={sendForm.email} onChange={changeSend} /></div>}
                {sendForm.channels.includes("SMS") && <div><label>Recipient Phone</label><input name="phone" value={sendForm.phone} onChange={changeSend} /></div>}
              </div>
              <div className="actions"><button disabled={loading || !can("CREATE")}>{loading ? "Sending..." : "Send Notification"}</button></div>
            </form>
          )}

          {activeTab === "logs" && (
            <div className="card table-card">
              <div className="admin-card-title"><div><h3>Delivery Logs</h3><p>{logs.length} recent delivery attempts</p></div><button type="button" className="secondary" onClick={load}>Refresh</button></div>
              <div className="table-wrap">
                <table>
                  <thead><tr><th>ID</th><th>Title</th><th>Channel</th><th>Recipient</th><th>Status</th><th>Detail</th><th>When</th></tr></thead>
                  <tbody>{logs.map(row => <tr key={row.log_id}><td>{row.log_id}</td><td>{row.title}</td><td>{row.channel}</td><td>{row.recipient_address || `${row.recipient_type}${row.recipient_id ? `:${row.recipient_id}` : ""}`}</td><td><span className={`status-badge ${statusClass(row.status)}`}>{row.status}</span></td><td>{row.response_detail}</td><td>{dateTime(row.created_on)}</td></tr>)}</tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === "preferences" && (
            <form className="card builder-form" onSubmit={savePreferences}>
              <WorkspaceHead title="My Notification Preferences" description="Control which channels are used to reach you personally." />
              <div className="builder-fields finance-fields">
                <label className="toggle-field"><input type="checkbox" name="inapp_enabled" checked={preferences.inapp_enabled} onChange={changePreferences} /><span>In-app</span></label>
                <label className="toggle-field"><input type="checkbox" name="email_enabled" checked={preferences.email_enabled} onChange={changePreferences} /><span>Email</span></label>
                <label className="toggle-field"><input type="checkbox" name="sms_enabled" checked={preferences.sms_enabled} onChange={changePreferences} /><span>SMS</span></label>
                <div><label>Email Address</label><input name="email_address" value={preferences.email_address || ""} onChange={changePreferences} /></div>
                <div><label>Phone Number</label><input name="phone_number" value={preferences.phone_number || ""} onChange={changePreferences} /></div>
              </div>
              <div className="actions"><button disabled={loading || !can("EDIT")}>Save Preferences</button></div>
            </form>
          )}
        </div>
      </section>
    </PermissionGuard>
  );
}
