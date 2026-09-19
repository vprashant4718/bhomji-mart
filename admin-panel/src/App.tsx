import { LayoutDashboard, ShoppingBag, FolderTree, Package, Settings, Users } from 'lucide-react';


export default function App() {
  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Sidebar */}
      <aside className="w-64 bg-emerald-900 text-white flex flex-col">
        <div className="p-6 border-b border-emerald-800 flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-emerald-500 flex items-center justify-center font-bold text-white shadow-md">
            BM
          </div>
          <div>
            <h1 className="font-bold text-lg leading-none tracking-tight">Bhomji Mart</h1>
            <span className="text-xs text-emerald-300 font-medium">Admin Portal</span>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          <a href="#" className="flex items-center gap-3 px-3 py-2.5 rounded-lg bg-emerald-800 text-white font-medium text-sm">
            <LayoutDashboard className="w-4 h-4 text-emerald-300" />
            Dashboard
          </a>
          <a href="#" className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-emerald-100 hover:bg-emerald-800/60 font-medium text-sm transition">
            <ShoppingBag className="w-4 h-4 text-emerald-300" />
            Orders
          </a>
          <a href="#" className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-emerald-100 hover:bg-emerald-800/60 font-medium text-sm transition">
            <Package className="w-4 h-4 text-emerald-300" />
            Products & Stock
          </a>
          <a href="#" className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-emerald-100 hover:bg-emerald-800/60 font-medium text-sm transition">
            <FolderTree className="w-4 h-4 text-emerald-300" />
            Categories
          </a>
          <a href="#" className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-emerald-100 hover:bg-emerald-800/60 font-medium text-sm transition">
            <Users className="w-4 h-4 text-emerald-300" />
            Customers
          </a>
          <a href="#" className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-emerald-100 hover:bg-emerald-800/60 font-medium text-sm transition">
            <Settings className="w-4 h-4 text-emerald-300" />
            Settings
          </a>
        </nav>

        <div className="p-4 border-t border-emerald-800 text-xs text-emerald-300">
          SRS v1.0 • Phase 1 Initialized
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-8">
        <header className="mb-8 flex justify-between items-center">
          <div>
            <h2 className="text-2xl font-bold text-slate-800">Admin Workspace</h2>
            <p className="text-slate-500 text-sm">Store operations, catalog management and order fulfillment</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
              ● API Connected
            </span>
          </div>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Today's Orders</p>
            <p className="text-2xl font-bold text-slate-800 mt-1">0</p>
          </div>
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Revenue</p>
            <p className="text-2xl font-bold text-slate-800 mt-1">₹0.00</p>
          </div>
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Active Products</p>
            <p className="text-2xl font-bold text-slate-800 mt-1">0</p>
          </div>
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Low Stock Alerts</p>
            <p className="text-2xl font-bold text-amber-600 mt-1">0</p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs">
          <h3 className="font-semibold text-slate-800 text-base mb-2">Phase 1 Infrastructure Ready</h3>
          <p className="text-slate-600 text-sm">
            The Admin Panel shell is ready. In Phase 4, dynamic data tables, real-time order alerts, and catalog controls will be activated.
          </p>
        </div>
      </main>
    </div>
  );
}
