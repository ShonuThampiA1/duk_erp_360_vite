import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { API } from "../../shared/api";
import { PermissionGuard } from "../../shared/auth";
import { usePageActions } from "../../shared/pageAccess";

const emptyDemand = { studentId: "", feeCategoryId: "", referenceType: "SEMESTER", referenceId: "", amount: "" };
const emptyDemoPayment = { studentId: "1", feeCategoryId: "", referenceId: `DEMO-${Date.now()}`, amount: "100" };
const emptyPayment = { invoiceId: "", transactionNo: "", amount: "" };
const emptyCategory = { categoryCode: "", categoryName: "", isActive: true };
const emptyFineCategory = { fineCode: "", fineName: "", isActive: true };
const emptyGateway = {
  providerCode: "RAZORPAY_HDFC",
  providerName: "Razorpay HDFC Bank Partner",
  mode: "TEST",
  publicKey: "",
  secretKey: "",
  webhookSecret: "",
  checkoutUrl: "",
  currency: "INR",
  isActive: true
};
const financeTabs = [
  { key: "overview", label: "Overview" },
  { key: "categories", label: "Fee Categories" },
  { key: "fine-categories", label: "Fine Categories" },
  { key: "gateways", label: "Payment Gateways" },
  { key: "demo-payment", label: "Demo Payment" },
  { key: "demands", label: "Fee Demands" },
  { key: "invoices", label: "Invoices" },
  { key: "transactions", label: "Transactions" },
  { key: "ledger", label: "Student Ledger" }
];

function money(value) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(Number(value || 0));
}

function dateTime(value) {
  return value ? new Date(value).toLocaleString() : "-";
}

function statusClass(status) {
  return ["PAID", "SUCCESS", "ACTIVE"].includes(String(status || "").toUpperCase()) ? "active" : "inactive";
}

function includesText(row, query) {
  if (!query) return true;
  return Object.values(row).some(value => String(value ?? "").toLowerCase().includes(query));
}

function loadRazorpayCheckout() {
  if (window.Razorpay) return Promise.resolve(true);
  return new Promise((resolve, reject) => {
    const existing = document.querySelector("script[data-razorpay-checkout]");
    if (existing) {
      existing.addEventListener("load", () => resolve(true), { once: true });
      existing.addEventListener("error", () => reject(new Error("Unable to load Razorpay Checkout")), { once: true });
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.dataset.razorpayCheckout = "true";
    script.onload = () => resolve(true);
    script.onerror = () => reject(new Error("Unable to load Razorpay Checkout"));
    document.body.appendChild(script);
  });
}

export default function Payments() {
  const nav = useNavigate();
  const can = usePageActions();
  const { financeSection } = useParams();
  const [summary, setSummary] = useState({});
  const [categories, setCategories] = useState([]);
  const [fineCategories, setFineCategories] = useState([]);
  const [gateways, setGateways] = useState([]);
  const [demands, setDemands] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [ledger, setLedger] = useState([]);
  const [ledgerStudentId, setLedgerStudentId] = useState("1");
  const [demandForm, setDemandForm] = useState(emptyDemand);
  const [demoPaymentForm, setDemoPaymentForm] = useState(emptyDemoPayment);
  const [paymentForm, setPaymentForm] = useState(emptyPayment);
  const [categoryForm, setCategoryForm] = useState(emptyCategory);
  const [fineCategoryForm, setFineCategoryForm] = useState(emptyFineCategory);
  const [gatewayForm, setGatewayForm] = useState(emptyGateway);
  const [editingCategory, setEditingCategory] = useState(null);
  const [editingFineCategory, setEditingFineCategory] = useState(null);
  const [editingGateway, setEditingGateway] = useState(null);
  const [checkoutPreview, setCheckoutPreview] = useState(null);
  const [activeTab, setActiveTab] = useState("overview");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const financeTabKeys = financeTabs.map(tab => tab.key);

  const pendingInvoices = useMemo(
    () => invoices.filter(invoice => String(invoice.invoice_status || "").toUpperCase() !== "PAID"),
    [invoices]
  );

  const filteredCategories = categories.filter(row => includesText(row, query));
  const filteredFineCategories = fineCategories.filter(row => includesText(row, query));
  const filteredGateways = gateways.filter(row => includesText(row, query));
  const filteredDemands = demands.filter(row => {
    const status = String(row.demand_status || "PENDING").toUpperCase();
    return includesText(row, query) && (statusFilter === "ALL" || status === statusFilter);
  });
  const filteredInvoices = invoices.filter(row => {
    const status = String(row.invoice_status || "PENDING").toUpperCase();
    return includesText(row, query) && (statusFilter === "ALL" || status === statusFilter);
  });
  const filteredTransactions = transactions.filter(row => includesText(row, query));
  const filteredLedger = ledger.filter(row => includesText(row, query));

  function tabCount(tab) {
    if (tab === "categories") return categories.length;
    if (tab === "fine-categories") return fineCategories.length;
    if (tab === "gateways") return gateways.length;
    if (tab === "demo-payment") return "";
    if (tab === "demands") return Number(summary.total_demands || 0);
    if (tab === "invoices") return pendingInvoices.length;
    if (tab === "transactions") return Number(summary.transaction_count || transactions.length || 0);
    if (tab === "ledger") return ledger.length;
    return "";
  }

  function load() {
    setError("");
    return Promise.all([
      API.get("/api/payments/summary").then(r => setSummary(r.data)),
      API.get("/api/payments/categories").then(r => {
        setCategories(r.data);
        setSummary(current => ({ ...current, category_count: r.data.length }));
      }),
      API.get("/api/payments/fine-categories").then(r => {
        setFineCategories(r.data);
        setSummary(current => ({ ...current, fine_category_count: r.data.length }));
      }),
      API.get("/api/payments/gateways").then(r => {
        setGateways(r.data);
        setSummary(current => ({ ...current, gateway_count: r.data.length }));
      }),
      API.get("/api/payments/demands").then(r => setDemands(r.data)),
      API.get("/api/payments/invoices").then(r => setInvoices(r.data)),
      API.get("/api/payments/transactions").then(r => setTransactions(r.data))
    ]).catch(err => setError(err.response?.data?.message || "Unable to load finance records"));
  }

  function loadLedger(id = ledgerStudentId) {
    if (!id) return setLedger([]);
    return API.get(`/api/payments/student/${id}/ledger`)
      .then(r => setLedger(r.data))
      .catch(err => setError(err.response?.data?.message || "Unable to load ledger"));
  }

  useEffect(() => {
    load();
    loadLedger();
  }, []);

  useEffect(() => {
    setActiveTab(financeTabKeys.includes(financeSection) ? financeSection : "overview");
  }, [financeSection]);

  function openTab(tab) {
    setActiveTab(tab);
    nav(`/finance/${tab}`);
  }

  function changeDemand(e) {
    setDemandForm({ ...demandForm, [e.target.name]: e.target.value });
  }

  function changeDemoPayment(e) {
    setDemoPaymentForm({ ...demoPaymentForm, [e.target.name]: e.target.value });
  }

  function changePayment(e) {
    const next = { ...paymentForm, [e.target.name]: e.target.value };
    if (e.target.name === "invoiceId") {
      const invoice = invoices.find(row => String(row.invoice_id) === String(e.target.value));
      next.amount = invoice?.invoice_amount || invoice?.demand_amount || "";
      next.transactionNo = next.transactionNo || `DUK-${Date.now()}`;
    }
    setPaymentForm(next);
  }

  function changeCategory(e) {
    const { name, value, type, checked } = e.target;
    setCategoryForm({ ...categoryForm, [name]: type === "checkbox" ? checked : value });
  }

  function changeFineCategory(e) {
    const { name, value, type, checked } = e.target;
    setFineCategoryForm({ ...fineCategoryForm, [name]: type === "checkbox" ? checked : value });
  }

  function changeGateway(e) {
    const { name, value, type, checked } = e.target;
    setGatewayForm({ ...gatewayForm, [name]: type === "checkbox" ? checked : value });
  }

  function editCategory(category) {
    setEditingCategory(category.fee_category_id);
    setCategoryForm({
      categoryCode: category.category_code || "",
      categoryName: category.category_name || "",
      isActive: category.is_active !== false
    });
    setError("");
    setActiveTab("categories");
  }

  function resetCategory() {
    setCategoryForm(emptyCategory);
    setEditingCategory(null);
    setError("");
  }

  function editFineCategory(category) {
    setEditingFineCategory(category.fine_category_id);
    setFineCategoryForm({
      fineCode: category.fine_code || "",
      fineName: category.fine_name || "",
      isActive: category.is_active !== false
    });
    setError("");
    openTab("fine-categories");
  }

  function resetFineCategory() {
    setFineCategoryForm(emptyFineCategory);
    setEditingFineCategory(null);
    setError("");
  }

  function editGateway(gateway) {
    setEditingGateway(gateway.gateway_config_id);
    setGatewayForm({
      providerCode: gateway.provider_code || "",
      providerName: gateway.provider_name || "",
      mode: gateway.mode || "TEST",
      publicKey: gateway.public_key || "",
      secretKey: "",
      webhookSecret: "",
      checkoutUrl: gateway.checkout_url || "",
      currency: gateway.currency || "INR",
      isActive: gateway.is_active !== false
    });
    setError("");
    openTab("gateways");
  }

  function resetGateway() {
    setGatewayForm(emptyGateway);
    setEditingGateway(null);
    setCheckoutPreview(null);
    setError("");
  }

  async function createDemand(e) {
    e.preventDefault();
    if (!can("CREATE")) return setError("You do not have permission to do this.");
    setLoading(true);
    setError("");
    try {
      await API.post("/api/payments/demands", demandForm);
      setDemandForm(emptyDemand);
      openTab("demands");
      await load();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to create fee demand");
    } finally {
      setLoading(false);
    }
  }

  async function ensureDemoCategory() {
    const existing = categories.find(category => String(category.category_code || "").toUpperCase() === "DEMO_PAYMENT");
    if (existing) return existing;
    const r = await API.post("/api/payments/categories", {
      categoryCode: "DEMO_PAYMENT",
      categoryName: "Demo Payment",
      isActive: true
    });
    return r.data;
  }

  async function startDemoPayment(e) {
    e.preventDefault();
    if (!can("CREATE")) return setError("You do not have permission to do this.");
    setLoading(true);
    setError("");
    setCheckoutPreview(null);
    try {
      const selectedCategory = categories.find(category => String(category.fee_category_id) === String(demoPaymentForm.feeCategoryId));
      const demoCategory = selectedCategory || await ensureDemoCategory();
      const r = await API.post("/api/payments/demands", {
        studentId: demoPaymentForm.studentId,
        feeCategoryId: demoCategory.fee_category_id,
        referenceType: demoCategory.category_code || "DEMO_PAYMENT",
        referenceId: demoPaymentForm.referenceId || `DEMO-${Date.now()}`,
        amount: demoPaymentForm.amount
      });
      await load();
      await startGatewayCheckout(r.data.invoice);
      setDemoPaymentForm({ ...emptyDemoPayment, referenceId: `DEMO-${Date.now()}` });
    } catch (err) {
      setError(err.response?.data?.message || "Unable to start demo payment");
      setLoading(false);
    }
  }

  async function postPayment(e) {
    e.preventDefault();
    if (!can("CREATE")) return setError("You do not have permission to do this.");
    setLoading(true);
    setError("");
    try {
      await API.post("/api/payments/pay", paymentForm);
      setPaymentForm(emptyPayment);
      openTab("transactions");
      await load();
      await loadLedger();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to post payment");
    } finally {
      setLoading(false);
    }
  }

  async function saveCategory(e) {
    e.preventDefault();
    if (editingCategory ? !can("EDIT") : !can("CREATE")) return setError("You do not have permission to do this.");
    setLoading(true);
    setError("");
    try {
      if (editingCategory) await API.put(`/api/payments/categories/${editingCategory}`, categoryForm);
      else await API.post("/api/payments/categories", categoryForm);
      resetCategory();
      openTab("categories");
      await load();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to save fee category");
    } finally {
      setLoading(false);
    }
  }

  async function removeCategory(id) {
    if (!can("DELETE")) return setError("You do not have permission to do this.");
    if (!confirm("Delete this fee category?")) return;
    setError("");
    try {
      await API.delete(`/api/payments/categories/${id}`);
      await load();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to delete fee category");
    }
  }

  async function saveFineCategory(e) {
    e.preventDefault();
    if (editingFineCategory ? !can("EDIT") : !can("CREATE")) return setError("You do not have permission to do this.");
    setLoading(true);
    setError("");
    try {
      if (editingFineCategory) await API.put(`/api/payments/fine-categories/${editingFineCategory}`, fineCategoryForm);
      else await API.post("/api/payments/fine-categories", fineCategoryForm);
      resetFineCategory();
      openTab("fine-categories");
      await load();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to save fine category");
    } finally {
      setLoading(false);
    }
  }

  async function removeFineCategory(id) {
    if (!can("DELETE")) return setError("You do not have permission to do this.");
    if (!confirm("Delete this fine category?")) return;
    setError("");
    try {
      await API.delete(`/api/payments/fine-categories/${id}`);
      await load();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to delete fine category");
    }
  }

  async function saveGateway(e) {
    e.preventDefault();
    if (editingGateway ? !can("EDIT") : !can("CREATE")) return setError("You do not have permission to do this.");
    setLoading(true);
    setError("");
    try {
      const payload = { ...gatewayForm, providerCode: gatewayForm.providerCode.toUpperCase() };
      if (editingGateway) await API.put(`/api/payments/gateways/${editingGateway}`, payload);
      else await API.post("/api/payments/gateways", payload);
      resetGateway();
      openTab("gateways");
      await load();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to save payment gateway");
    } finally {
      setLoading(false);
    }
  }

  async function removeGateway(id) {
    if (!can("DELETE")) return setError("You do not have permission to do this.");
    if (!confirm("Delete this payment gateway configuration?")) return;
    setError("");
    try {
      await API.delete(`/api/payments/gateways/${id}`);
      await load();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to delete payment gateway");
    }
  }

  async function startGatewayCheckout(invoice) {
    if (!can("CREATE")) return setError("You do not have permission to do this.");
    const gateway = gateways.find(row => row.is_active !== false);
    if (!gateway) {
      setError("Configure an active payment gateway before starting checkout");
      openTab("gateways");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const r = await API.post("/api/payments/gateway/checkout", {
        invoiceId: invoice.invoice_id,
        gatewayConfigId: gateway.gateway_config_id
      });
      setCheckoutPreview(r.data);
      if (r.data.checkoutProvider === "RAZORPAY" && r.data.checkoutOptions) {
        await loadRazorpayCheckout();
        const checkout = new window.Razorpay({
          ...r.data.checkoutOptions,
          handler: async response => {
            setLoading(true);
            try {
              await API.post("/api/payments/gateway/confirm", {
                invoiceId: r.data.invoiceId,
                gatewayConfigId: gateway.gateway_config_id,
                razorpayOrderId: response.razorpay_order_id,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature
              });
              openTab("transactions");
              await load();
              await loadLedger();
            } catch (err) {
              setError(err.response?.data?.message || "Unable to confirm Razorpay payment");
            } finally {
              setLoading(false);
            }
          },
          modal: {
            ondismiss: () => setLoading(false)
          }
        });
        checkout.open();
        return;
      }
      if (r.data.checkoutUrl) window.open(r.data.checkoutUrl, "_blank", "noopener,noreferrer");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to initialize payment gateway checkout");
    } finally {
      setLoading(false);
    }
  }

  function WorkspaceHead({ title, description, children }) {
    return (
      <div className="finance-section-head">
        <div>
          <h3>{title}</h3>
          <p>{description}</p>
        </div>
        {children}
      </div>
    );
  }

  return (
    <PermissionGuard permission="PAYMENT_VIEW">
      <section className="builder-page finance-page">
        <div className="builder-hero finance-hero">
          <div>
            <p className="eyebrow">Digital University Kerala</p>
            <h2>Finance Officer Dashboard</h2>
            <p>Manage fee and fine categories, student demands, invoices, collections, and ledger review from one finance workspace.</p>
          </div>
          <div className="builder-stats">
            <div><span>Total Demand</span><strong>{money(summary.total_demand)}</strong></div>
            <div><span>Pending</span><strong>{money(summary.pending_demand)}</strong></div>
            <div><span>Today</span><strong>{money(summary.collected_today)}</strong></div>
          </div>
        </div>

        {error && <p className="card error">{error}</p>}

        <div className="finance-content">
          <div className="card finance-context">
            <div>
              <span>Pending invoices</span>
              <strong>{pendingInvoices.length}</strong>
            </div>
            <div>
              <span>Ledger student</span>
              <strong>{ledgerStudentId || "-"}</strong>
            </div>
            <div>
              <span>Active workspace</span>
              <strong>{financeTabs.find(tab => tab.key === activeTab)?.label || "Overview"}</strong>
            </div>
          </div>

            {activeTab !== "overview" && (
              <div className="card finance-filterbar">
                <input value={query} onChange={e => setQuery(e.target.value.toLowerCase())} placeholder="Search current section" />
                {(activeTab === "demands" || activeTab === "invoices") && (
                  <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
                    <option value="ALL">All status</option>
                    <option value="PENDING">Pending</option>
                    <option value="PAID">Paid</option>
                    <option value="CANCELLED">Cancelled</option>
                  </select>
                )}
                <button type="button" className="secondary" onClick={() => { setQuery(""); setStatusFilter("ALL"); load(); }}>Refresh</button>
              </div>
            )}

            {activeTab === "overview" && (
              <div className="finance-overview">
                <div className="grid grid3">
                  <div className="card metric"><span>Fee Categories</span><strong>{categories.length} configured</strong></div>
                  <div className="card metric"><span>Fine Categories</span><strong>{fineCategories.length} configured</strong></div>
                  <div className="card metric"><span>Gateways</span><strong>{gateways.filter(row => row.is_active !== false).length} active</strong></div>
                </div>
                <div className="finance-quick-actions">
                  <button type="button" onClick={() => openTab("demo-payment")}>Demo Payment</button>
                  <button type="button" onClick={() => openTab("categories")}>Manage Categories</button>
                  <button type="button" onClick={() => openTab("fine-categories")}>Manage Fines</button>
                  <button type="button" onClick={() => openTab("gateways")}>Payment Gateways</button>
                  <button type="button" onClick={() => openTab("demands")}>Create Demand</button>
                  <button type="button" onClick={() => openTab("invoices")}>Post Payment</button>
                  <button type="button" className="secondary" onClick={() => openTab("ledger")}>Open Ledger</button>
                </div>
              </div>
            )}

            {activeTab === "categories" && (
              <>
                <form className="card builder-form" onSubmit={saveCategory}>
                  <WorkspaceHead title={editingCategory ? "Edit Fee Category" : "Create Fee Category"} description="Maintain category codes used for demands, invoices, and ledgers." />
                  <div className="builder-fields finance-fields">
                    <div><label>Category Code</label><input name="categoryCode" value={categoryForm.categoryCode} onChange={changeCategory} /></div>
                    <div><label>Category Name</label><input name="categoryName" value={categoryForm.categoryName} onChange={changeCategory} /></div>
                    <label className="toggle-field"><input type="checkbox" name="isActive" checked={categoryForm.isActive} onChange={changeCategory} /><span>{categoryForm.isActive ? "Active" : "Inactive"}</span></label>
                  </div>
                  <div className="actions">
                    <button disabled={loading || (editingCategory ? !can("EDIT") : !can("CREATE"))}>{editingCategory ? "Update Category" : "Create Category"}</button>
                    {editingCategory && <button type="button" className="secondary" onClick={resetCategory}>Cancel</button>}
                  </div>
                </form>
                <div className="card table-card">
                  <div className="admin-card-title"><div><h3>Fee Categories</h3><p>{filteredCategories.length} visible records</p></div></div>
                  <div className="table-wrap"><table><thead><tr><th>ID</th><th>Code</th><th>Name</th><th>Status</th><th>Actions</th></tr></thead><tbody>{filteredCategories.map(row => <tr key={row.fee_category_id}><td>{row.fee_category_id}</td><td>{row.category_code}</td><td>{row.category_name}</td><td><span className={`status-badge ${row.is_active !== false ? "active" : "inactive"}`}>{row.is_active !== false ? "Active" : "Inactive"}</span></td><td><div className="actions"><button type="button" className="secondary" disabled={!can("EDIT")} onClick={() => editCategory(row)}>Edit</button><button type="button" className="danger" disabled={!can("DELETE")} onClick={() => removeCategory(row.fee_category_id)}>Delete</button></div></td></tr>)}</tbody></table></div>
                </div>
              </>
            )}

            {activeTab === "fine-categories" && (
              <>
                <form className="card builder-form" onSubmit={saveFineCategory}>
                  <WorkspaceHead title={editingFineCategory ? "Edit Fine Category" : "Create Fine Category"} description="Maintain fine codes used for penalties, late fees, and finance rules." />
                  <div className="builder-fields finance-fields">
                    <div><label>Fine Code</label><input name="fineCode" value={fineCategoryForm.fineCode} onChange={changeFineCategory} /></div>
                    <div><label>Fine Name</label><input name="fineName" value={fineCategoryForm.fineName} onChange={changeFineCategory} /></div>
                    <label className="toggle-field"><input type="checkbox" name="isActive" checked={fineCategoryForm.isActive} onChange={changeFineCategory} /><span>{fineCategoryForm.isActive ? "Active" : "Inactive"}</span></label>
                  </div>
                  <div className="actions">
                    <button disabled={loading || (editingFineCategory ? !can("EDIT") : !can("CREATE"))}>{editingFineCategory ? "Update Fine Category" : "Create Fine Category"}</button>
                    {editingFineCategory && <button type="button" className="secondary" onClick={resetFineCategory}>Cancel</button>}
                  </div>
                </form>
                <div className="card table-card">
                  <div className="admin-card-title"><div><h3>Fine Categories</h3><p>{filteredFineCategories.length} visible records</p></div></div>
                  <div className="table-wrap"><table><thead><tr><th>ID</th><th>Code</th><th>Name</th><th>Status</th><th>Actions</th></tr></thead><tbody>{filteredFineCategories.map(row => <tr key={row.fine_category_id}><td>{row.fine_category_id}</td><td>{row.fine_code}</td><td>{row.fine_name}</td><td><span className={`status-badge ${row.is_active !== false ? "active" : "inactive"}`}>{row.is_active !== false ? "Active" : "Inactive"}</span></td><td><div className="actions"><button type="button" className="secondary" disabled={!can("EDIT")} onClick={() => editFineCategory(row)}>Edit</button><button type="button" className="danger" disabled={!can("DELETE")} onClick={() => removeFineCategory(row.fine_category_id)}>Delete</button></div></td></tr>)}</tbody></table></div>
                </div>
              </>
            )}

            {activeTab === "gateways" && (
              <>
                <form className="card builder-form" onSubmit={saveGateway}>
                  <WorkspaceHead title={editingGateway ? "Edit Payment Gateway" : "Configure Payment Gateway"} description="Store provider keys and checkout settings used by online invoice payments." />
                  <div className="builder-fields finance-fields">
                    <div><label>Provider Code</label><input name="providerCode" value={gatewayForm.providerCode} onChange={changeGateway} /></div>
                    <div><label>Provider Name</label><input name="providerName" value={gatewayForm.providerName} onChange={changeGateway} /></div>
                    <div><label>Mode</label><select name="mode" value={gatewayForm.mode} onChange={changeGateway}><option value="TEST">Test</option><option value="LIVE">Live</option></select></div>
                    <div><label>Currency</label><input name="currency" value={gatewayForm.currency} onChange={changeGateway} /></div>
                    <div><label>Public Key</label><input name="publicKey" value={gatewayForm.publicKey} onChange={changeGateway} /></div>
                    <div><label>Secret Key</label><input type="password" name="secretKey" value={gatewayForm.secretKey} onChange={changeGateway} placeholder={editingGateway ? "Leave blank to keep existing" : ""} /></div>
                    <div><label>Webhook Secret</label><input type="password" name="webhookSecret" value={gatewayForm.webhookSecret} onChange={changeGateway} placeholder={editingGateway ? "Leave blank to keep existing" : ""} /></div>
                    <div><label>Checkout URL</label><input name="checkoutUrl" value={gatewayForm.checkoutUrl} onChange={changeGateway} placeholder="Optional hosted checkout URL" /></div>
                    <label className="toggle-field"><input type="checkbox" name="isActive" checked={gatewayForm.isActive} onChange={changeGateway} /><span>{gatewayForm.isActive ? "Active" : "Inactive"}</span></label>
                  </div>
                  <div className="actions">
                    <button disabled={loading || (editingGateway ? !can("EDIT") : !can("CREATE"))}>{editingGateway ? "Update Gateway" : "Save Gateway"}</button>
                    {editingGateway && <button type="button" className="secondary" onClick={resetGateway}>Cancel</button>}
                  </div>
                </form>

                {checkoutPreview && (
                  <div className="card finance-context">
                    <div><span>Checkout Order</span><strong>{checkoutPreview.orderId}</strong></div>
                    <div><span>Provider</span><strong>{checkoutPreview.providerName}</strong></div>
                    <div><span>Amount</span><strong>{money(checkoutPreview.amount)}</strong></div>
                  </div>
                )}

                <div className="card table-card">
                  <div className="admin-card-title"><div><h3>Payment Gateways</h3><p>{filteredGateways.length} visible records</p></div></div>
                  <div className="table-wrap"><table><thead><tr><th>ID</th><th>Provider</th><th>Mode</th><th>Currency</th><th>Keys</th><th>Status</th><th>Actions</th></tr></thead><tbody>{filteredGateways.map(row => <tr key={row.gateway_config_id}><td>{row.gateway_config_id}</td><td>{row.provider_code} - {row.provider_name}</td><td>{row.mode}</td><td>{row.currency}</td><td>{row.has_secret_key ? "Secret saved" : "No secret"} / {row.public_key ? "Public saved" : "No public"}</td><td><span className={`status-badge ${row.is_active !== false ? "active" : "inactive"}`}>{row.is_active !== false ? "Active" : "Inactive"}</span></td><td><div className="actions"><button type="button" className="secondary" disabled={!can("EDIT")} onClick={() => editGateway(row)}>Edit</button><button type="button" className="danger" disabled={!can("DELETE")} onClick={() => removeGateway(row.gateway_config_id)}>Delete</button></div></td></tr>)}</tbody></table></div>
                </div>
              </>
            )}

            {activeTab === "demo-payment" && (
              <>
                <form className="card builder-form" onSubmit={startDemoPayment}>
                  <WorkspaceHead title="Demo Payment" description="Create a sample invoice and open Razorpay HDFC checkout for finance officer testing." />
                  <div className="builder-fields finance-fields">
                    <div><label>Student ID</label><input name="studentId" value={demoPaymentForm.studentId} onChange={changeDemoPayment} /></div>
                    <div><label>Payment Category</label><select name="feeCategoryId" value={demoPaymentForm.feeCategoryId} onChange={changeDemoPayment}><option value="">Demo Payment</option>{categories.filter(c => c.is_active !== false).map(category => <option key={category.fee_category_id} value={category.fee_category_id}>{category.category_code ? `${category.category_code} - ` : ""}{category.category_name}</option>)}</select></div>
                    <div><label>Reference ID</label><input name="referenceId" value={demoPaymentForm.referenceId} onChange={changeDemoPayment} /></div>
                    <div><label>Amount</label><input type="number" min="1" step="0.01" name="amount" value={demoPaymentForm.amount} onChange={changeDemoPayment} /></div>
                  </div>
                  <div className="actions">
                    <button disabled={loading || !can("CREATE")}>{loading ? "Starting..." : "Start Demo Payment"}</button>
                    <button type="button" className="secondary" onClick={() => openTab("gateways")}>Gateway Setup</button>
                  </div>
                </form>

                {checkoutPreview && (
                  <div className="card finance-context">
                    <div><span>Demo Order</span><strong>{checkoutPreview.orderId}</strong></div>
                    <div><span>Invoice</span><strong>{checkoutPreview.invoiceNo}</strong></div>
                    <div><span>Amount</span><strong>{money(checkoutPreview.amount)}</strong></div>
                  </div>
                )}

                <div className="card table-card">
                  <div className="admin-card-title"><div><h3>Recent Demo Invoices</h3><p>Sample payments created from the demo page.</p></div></div>
                  <div className="table-wrap"><table><thead><tr><th>Invoice</th><th>Student</th><th>Amount</th><th>Status</th><th>Checkout</th></tr></thead><tbody>{invoices.filter(row => row.category_code === "DEMO_PAYMENT").slice(0, 10).map(row => <tr key={row.invoice_id}><td>{row.invoice_no}</td><td>{row.student_id}</td><td>{money(row.invoice_amount)}</td><td><span className={`status-badge ${statusClass(row.invoice_status)}`}>{row.invoice_status}</span></td><td>{String(row.invoice_status || "").toUpperCase() === "PAID" ? "-" : <button type="button" className="secondary" disabled={loading || !can("CREATE")} onClick={() => startGatewayCheckout(row)}>Checkout</button>}</td></tr>)}</tbody></table></div>
                </div>
              </>
            )}

            {activeTab === "demands" && (
              <>
                <form className="card builder-form" onSubmit={createDemand}>
                  <WorkspaceHead title="Create Fee Demand" description="Raise a new demand and invoice for a student account." />
                  <div className="builder-fields finance-fields">
                    <div><label>Student ID</label><input name="studentId" value={demandForm.studentId} onChange={changeDemand} /></div>
                    <div><label>Fee Category</label><select name="feeCategoryId" value={demandForm.feeCategoryId} onChange={changeDemand}><option value="">Select category</option>{categories.filter(c => c.is_active !== false).map(category => <option key={category.fee_category_id} value={category.fee_category_id}>{category.category_code ? `${category.category_code} - ` : ""}{category.category_name}</option>)}</select></div>
                    <div><label>Reference Type</label><input name="referenceType" value={demandForm.referenceType} onChange={changeDemand} /></div>
                    <div><label>Reference ID</label><input name="referenceId" value={demandForm.referenceId} onChange={changeDemand} /></div>
                    <div><label>Amount</label><input type="number" min="0" step="0.01" name="amount" value={demandForm.amount} onChange={changeDemand} /></div>
                  </div>
                  <div className="actions"><button disabled={loading || !can("CREATE")}>Create Demand</button></div>
                </form>
                <div className="card table-card">
                  <div className="admin-card-title"><div><h3>Fee Demands</h3><p>{filteredDemands.length} visible records</p></div></div>
                  <div className="table-wrap"><table><thead><tr><th>ID</th><th>Student</th><th>Category</th><th>Reference</th><th>Amount</th><th>Status</th></tr></thead><tbody>{filteredDemands.map(row => <tr key={row.demand_id}><td>{row.demand_id}</td><td>{row.student_id}</td><td>{row.category_code ? `${row.category_code} - ` : ""}{row.category_name}</td><td>{row.reference_type} {row.reference_id || ""}</td><td>{money(row.amount)}</td><td><span className={`status-badge ${statusClass(row.demand_status)}`}>{row.demand_status || "PENDING"}</span></td></tr>)}</tbody></table></div>
                </div>
              </>
            )}

            {activeTab === "invoices" && (
              <>
                <form className="card builder-form" onSubmit={postPayment}>
                  <WorkspaceHead title="Post Payment" description="Select a pending invoice and record the received amount." />
                  <div className="builder-fields finance-fields">
                    <div><label>Invoice</label><select name="invoiceId" value={paymentForm.invoiceId} onChange={changePayment}><option value="">Select pending invoice</option>{pendingInvoices.map(invoice => <option key={invoice.invoice_id} value={invoice.invoice_id}>{invoice.invoice_no} | Student {invoice.student_id} | {money(invoice.invoice_amount)}</option>)}</select></div>
                    <div><label>Transaction No</label><input name="transactionNo" value={paymentForm.transactionNo} onChange={changePayment} /></div>
                    <div><label>Amount</label><input type="number" min="0" step="0.01" name="amount" value={paymentForm.amount} onChange={changePayment} /></div>
                  </div>
                  <div className="actions"><button disabled={loading || !can("CREATE")}>Post Payment</button></div>
                </form>
                <div className="card table-card">
                  <div className="admin-card-title"><div><h3>Invoices</h3><p>{filteredInvoices.length} visible records</p></div></div>
                  <div className="table-wrap"><table><thead><tr><th>ID</th><th>Invoice No</th><th>Student</th><th>Category</th><th>Amount</th><th>Status</th><th>Gateway</th></tr></thead><tbody>{filteredInvoices.map(row => <tr key={row.invoice_id}><td>{row.invoice_id}</td><td>{row.invoice_no}</td><td>{row.student_id}</td><td>{row.category_name}</td><td>{money(row.invoice_amount)}</td><td><span className={`status-badge ${statusClass(row.invoice_status)}`}>{row.invoice_status}</span></td><td>{String(row.invoice_status || "").toUpperCase() === "PAID" ? "-" : <button type="button" className="secondary" disabled={loading || !can("CREATE")} onClick={() => startGatewayCheckout(row)}>Checkout</button>}</td></tr>)}</tbody></table></div>
                </div>
              </>
            )}

            {activeTab === "transactions" && (
              <div className="card table-card">
                <div className="admin-card-title"><div><h3>Transactions</h3><p>{filteredTransactions.length} visible payment records</p></div></div>
                <div className="table-wrap"><table><thead><tr><th>ID</th><th>Transaction</th><th>Invoice</th><th>Student</th><th>Amount</th><th>Status</th><th>Paid On</th></tr></thead><tbody>{filteredTransactions.map(row => <tr key={row.payment_id}><td>{row.payment_id}</td><td>{row.transaction_no}</td><td>{row.invoice_no}</td><td>{row.student_id}</td><td>{money(row.amount)}</td><td><span className={`status-badge ${statusClass(row.payment_status)}`}>{row.payment_status}</span></td><td>{dateTime(row.paid_on)}</td></tr>)}</tbody></table></div>
              </div>
            )}

            {activeTab === "ledger" && (
              <div className="card table-card">
                <div className="admin-card-title">
                  <div><h3>Student Ledger</h3><p>Review debit and credit movement for a student.</p></div>
                  <div className="ledger-search"><input value={ledgerStudentId} onChange={e => setLedgerStudentId(e.target.value)} placeholder="Student ID" /><button type="button" onClick={() => loadLedger()}>Load</button></div>
                </div>
                <div className="table-wrap"><table><thead><tr><th>ID</th><th>Type</th><th>Category</th><th>Amount</th><th>Transaction</th><th>Narration</th></tr></thead><tbody>{filteredLedger.map(row => <tr key={row.ledger_id}><td>{row.ledger_id}</td><td><span className={`status-badge ${row.entry_type === "CREDIT" ? "active" : "inactive"}`}>{row.entry_type}</span></td><td>{row.fee_category_code}</td><td>{money(row.amount)}</td><td>{row.transaction_no || "-"}</td><td>{row.narration}</td></tr>)}</tbody></table></div>
              </div>
            )}
          </div>
      </section>
    </PermissionGuard>
  );
}
