import React, { useEffect, useState } from 'react';
import { useStore } from '../store';
import { UserCheck, UserX, Loader2, ShieldAlert, Search, Inbox } from 'lucide-react';

export default function AccountRequests() {
  const pendingRequests = useStore(s => s.pendingRequests);
  const fetchPendingRequests = useStore(s => s.fetchPendingRequests);
  const approveRequest = useStore(s => s.approveRequest);
  const rejectRequest = useStore(s => s.rejectRequest);
  const loading = useStore(s => s.loading);
  const error = useStore(s => s.error);

  const [search, setSearch] = useState('');
  const [actioningId, setActioningId] = useState(null);

  useEffect(() => {
    fetchPendingRequests();
  }, [fetchPendingRequests]);

  const handleApprove = async (id) => {
    setActioningId(id);
    try {
      await approveRequest(id);
    } catch (err) {
      // Error handled by store
    } finally {
      setActioningId(null);
    }
  };

  const handleReject = async (id) => {
    setActioningId(id);
    try {
      await rejectRequest(id);
    } catch (err) {
      // Error handled by store
    } finally {
      setActioningId(null);
    }
  };

  const filteredRequests = pendingRequests.filter(req => 
    req.email.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight">Account Approval Requests</h1>
        <p className="text-xs text-zinc-500 mt-1">
          Review, approve, or reject pending registration requests from IGS Global employees.
        </p>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="p-4 bg-red-500/10 border border-red-500/20 text-red-400 text-xs rounded-2xl flex items-start gap-2.5 max-w-2xl animate-in fade-in duration-300">
          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Error loading requests</p>
            <p className="mt-0.5 opacity-90">{error}</p>
          </div>
        </div>
      )}

      {/* Controls */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between max-w-5xl">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-550" />
          <input
            type="text"
            placeholder="Search pending requests by email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-zinc-950/60 border border-zinc-800 rounded-xl py-2 pl-10 pr-4 text-xs text-white focus:outline-none focus:border-indigo-500 transition-colors placeholder:text-zinc-650"
          />
        </div>
        <div className="text-xs text-zinc-500 font-semibold flex items-center gap-1.5 self-end sm:self-auto bg-zinc-900/40 border border-zinc-800/60 px-3 py-1.5 rounded-lg select-none">
          Pending Total: <span className="text-indigo-400">{pendingRequests.length}</span>
        </div>
      </div>

      {/* Main Container */}
      <div className="max-w-5xl">
        {loading && pendingRequests.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 border border-zinc-800/80 rounded-3xl bg-zinc-950/40 backdrop-blur-xl">
            <Loader2 className="w-8 h-8 text-indigo-500 animate-spin mb-4" />
            <p className="text-xs text-zinc-500 font-medium">Fetching pending registration requests...</p>
          </div>
        ) : filteredRequests.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 border border-zinc-800/80 rounded-3xl bg-zinc-950/40 backdrop-blur-xl text-center px-4 animate-in fade-in duration-300">
            <div className="w-12 h-12 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-center mb-4 text-zinc-500 shadow-md">
              <Inbox className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-bold text-white">All Caught Up!</h3>
            <p className="text-xs text-zinc-500 mt-1 max-w-sm">
              {search ? 'No requests match your current search criteria.' : 'There are no pending account registration requests waiting for approval.'}
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-2">
            {filteredRequests.map((req) => (
              <div 
                key={req._id}
                className="glass-panel hover:border-zinc-700/80 rounded-3xl p-5 flex flex-col justify-between gap-4 transition-all duration-300 hover-lift relative overflow-hidden group"
              >
                {/* Background glow decoration */}
                <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/5 rounded-full blur-2xl group-hover:bg-indigo-500/10 transition-colors pointer-events-none" />

                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-zinc-400 uppercase tracking-wider mb-1">Corporate Access Request</p>
                    <p className="text-sm font-bold text-white truncate" title={req.email}>{req.email}</p>
                    <p className="text-[10px] text-zinc-500 mt-2 font-medium">
                      Requested on: {new Date(req.createdAt).toLocaleDateString(undefined, { 
                        year: 'numeric', 
                        month: 'short', 
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </p>
                  </div>
                  <span className="shrink-0 px-2 py-0.5 bg-amber-500/10 text-amber-400 text-[9px] font-extrabold uppercase rounded border border-amber-500/20 tracking-wider">
                    Pending
                  </span>
                </div>

                <div className="flex gap-2.5 border-t border-zinc-900/60 pt-4 mt-2">
                  <button
                    disabled={actioningId !== null}
                    onClick={() => handleApprove(req._id)}
                    className="flex-1 py-2 bg-emerald-600/90 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-xl text-[11px] font-bold transition-all shadow-md shadow-emerald-955/20 active:scale-[0.98] flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    {actioningId === req._id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <>
                        <UserCheck className="w-3.5 h-3.5" />
                        Approve Access
                      </>
                    )}
                  </button>
                  <button
                    disabled={actioningId !== null}
                    onClick={() => handleReject(req._id)}
                    className="py-2 px-3.5 bg-zinc-900 hover:bg-red-500/10 border border-zinc-800 hover:border-red-500/20 disabled:opacity-50 text-zinc-400 hover:text-red-400 rounded-xl text-[11px] font-semibold transition-all active:scale-[0.98] flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    {actioningId === req._id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <>
                        <UserX className="w-3.5 h-3.5" />
                        Reject
                      </>
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
