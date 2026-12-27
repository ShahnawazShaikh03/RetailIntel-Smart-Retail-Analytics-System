import { useCallback, useEffect, useState } from "react";
import { Boxes, Pencil, Plus, Trash2, X } from "lucide-react";
import { EmptyState, ErrorState, LoadingState } from "../components/LoadingState";
import { PageHeader } from "../components/PageHeader";
import { api, getErrorMessage } from "../services/api";
import { currency, number } from "../utils/format";

const blankProduct = { name: "", sku: "", category: "", price: "", stock: "", lowStockThreshold: 10 };

export function InventoryPage() {
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState(blankProduct);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/products");
      setProducts(data.products);
      setError("");
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  function edit(product) {
    setEditingId(product._id);
    setForm({ name: product.name, sku: product.sku || "", category: product.category || "", price: product.price, stock: product.stock, lowStockThreshold: product.lowStockThreshold });
    setNotice("");
  }

  function resetForm() {
    setEditingId(null);
    setForm(blankProduct);
  }

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setNotice("");
    setError("");
    const payload = { ...form, price: Number(form.price), stock: Number(form.stock), lowStockThreshold: Number(form.lowStockThreshold) };
    try {
      if (editingId) await api.put(`/products/${editingId}`, payload);
      else await api.post("/products", payload);
      resetForm();
      setNotice(editingId ? "Product updated." : "Product added.");
      await load();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  }

  async function remove(product) {
    if (!window.confirm(`Remove ${product.name} from inventory?`)) return;
    try {
      await api.delete(`/products/${product._id}`);
      setProducts((current) => current.filter((entry) => entry._id !== product._id));
      setNotice("Product removed.");
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  }

  return (
    <>
      <PageHeader eyebrow="Stock control" title="Inventory" description="Track products, prices, and stock levels. Low-stock alerts use each product’s reorder threshold." action={<span className="rounded-xl bg-white px-3.5 py-2.5 text-sm font-medium text-muted shadow-sm">{products.length} products</span>} />
      {error && <div className="mb-5"><ErrorState message={error} onRetry={load} /></div>}
      {notice && <p role="status" className="mb-5 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{notice}</p>}
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.7fr)_minmax(300px,0.8fr)]">
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-5"><div><h2 className="font-semibold">Product inventory</h2><p className="mt-1 text-xs text-muted">Manage the items available in your shop</p></div><Boxes className="text-brand-600" size={19} /></div>
          {loading ? <div className="p-5"><LoadingState /></div> : !products.length ? <div className="p-5"><EmptyState title="No products yet" description="Add your first product using the form." /></div> : <div className="overflow-x-auto"><table className="w-full min-w-[650px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-400"><tr><th className="px-5 py-3">Product</th><th className="px-4 py-3">Category</th><th className="px-4 py-3">Price</th><th className="px-4 py-3">Stock</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Actions</th></tr></thead><tbody className="divide-y divide-slate-100">{products.map((product) => { const low = product.stock <= product.lowStockThreshold; return <tr key={product._id}><td className="px-5 py-4"><p className="font-semibold">{product.name}</p><p className="mt-0.5 text-xs text-muted">{product.sku || "No SKU"}</p></td><td className="px-4 py-4 text-muted">{product.category}</td><td className="px-4 py-4">{currency(product.price)}</td><td className="px-4 py-4 font-medium">{number(product.stock)}</td><td className="px-4 py-4"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${low ? "bg-amber-50 text-amber-700" : "bg-emerald-50 text-emerald-700"}`}>{low ? "Reorder" : "In stock"}</span></td><td className="px-4 py-4"><div className="flex justify-end gap-1"><button onClick={() => edit(product)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-brand-600" aria-label={`Edit ${product.name}`}><Pencil size={16} /></button><button onClick={() => remove(product)} className="rounded-lg p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600" aria-label={`Delete ${product.name}`}><Trash2 size={16} /></button></div></td></tr>; })}</tbody></table></div>}
        </section>
        <form onSubmit={save} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card sm:p-6">
          <div className="mb-5 flex items-start justify-between"><div><h2 className="font-semibold">{editingId ? "Edit product" : "Add a product"}</h2><p className="mt-1 text-xs text-muted">{editingId ? "Update product details." : "Add an item to your stock list."}</p></div>{editingId ? <button type="button" onClick={resetForm} className="text-slate-400" aria-label="Cancel edit"><X size={18} /></button> : <Plus size={19} className="text-brand-600" />}</div>
          <div className="space-y-4">
            <label className="block text-xs font-semibold text-slate-600">Product name<input className="form-input mt-1.5" required maxLength="160" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Whole wheat bread" /></label>
            <div className="grid grid-cols-2 gap-3"><label className="block text-xs font-semibold text-slate-600">SKU<input className="form-input mt-1.5" maxLength="80" value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} placeholder="Optional" /></label><label className="block text-xs font-semibold text-slate-600">Category<input className="form-input mt-1.5" maxLength="100" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="General" /></label></div>
            <div className="grid grid-cols-2 gap-3"><label className="block text-xs font-semibold text-slate-600">Unit price (₹)<input className="form-input mt-1.5" required type="number" min="0" step="0.01" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} /></label><label className="block text-xs font-semibold text-slate-600">Units in stock<input className="form-input mt-1.5" required type="number" min="0" step="1" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} /></label></div>
            <label className="block text-xs font-semibold text-slate-600">Low-stock alert at<input className="form-input mt-1.5" required type="number" min="0" step="1" value={form.lowStockThreshold} onChange={(e) => setForm({ ...form, lowStockThreshold: e.target.value })} /></label>
            <button disabled={saving} className="w-full rounded-xl bg-brand-600 px-4 py-3 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60">{saving ? "Saving…" : editingId ? "Save changes" : "Add product"}</button>
          </div>
        </form>
      </div>
    </>
  );
}
