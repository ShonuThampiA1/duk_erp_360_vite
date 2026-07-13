import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { API } from "../shared/api";

function timeAgo(value) {
  if (!value) return "";
  const seconds = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 1000));
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

export default function NotificationBell() {
  const nav = useNavigate();
  const boxRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(false);

  function loadCount() {
    API.get("/api/notifications/unread-count").then(r => setCount(r.data.count)).catch(() => {});
  }

  function loadItems() {
    setLoading(true);
    API.get("/api/notifications")
      .then(r => setItems(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    loadCount();
    const interval = setInterval(loadCount, 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    function onClickOutside(event) {
      if (boxRef.current && !boxRef.current.contains(event.target)) setOpen(false);
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  function toggleOpen() {
    const next = !open;
    setOpen(next);
    if (next) loadItems();
  }

  async function markRead(id) {
    await API.post(`/api/notifications/${id}/read`).catch(() => {});
    setItems(current => current.map(item => (item.notification_id === id ? { ...item, is_read: true } : item)));
    loadCount();
  }

  async function markAllRead() {
    await API.post("/api/notifications/read-all").catch(() => {});
    setItems(current => current.map(item => ({ ...item, is_read: true })));
    setCount(0);
  }

  return (
    <div className="notif-bell" ref={boxRef}>
      <button type="button" className="notif-bell-trigger" onClick={toggleOpen} aria-label="Notifications">
        <span aria-hidden="true">🔔</span>
        {count > 0 && <span className="notif-badge">{count > 99 ? "99+" : count}</span>}
      </button>

      {open && (
        <div className="notif-dropdown">
          <div className="notif-dropdown-head">
            <strong>Notifications</strong>
            <button type="button" className="link-button" onClick={markAllRead} disabled={!count}>Mark all read</button>
          </div>
          <div className="notif-dropdown-body">
            {loading && <div className="notif-empty">Loading...</div>}
            {!loading && items.length === 0 && <div className="notif-empty">No notifications yet</div>}
            {!loading && items.map(item => (
              <div key={item.notification_id} className={`notif-item${item.is_read ? "" : " unread"}`} onClick={() => !item.is_read && markRead(item.notification_id)}>
                <div className="notif-item-title">
                  <span>{item.title}</span>
                  <span className="notif-item-time">{timeAgo(item.created_on)}</span>
                </div>
                <p>{item.message}</p>
              </div>
            ))}
          </div>
          <div className="notif-dropdown-foot">
            <button type="button" className="link-button" onClick={() => { setOpen(false); nav("/notifications"); }}>View all</button>
          </div>
        </div>
      )}
    </div>
  );
}
