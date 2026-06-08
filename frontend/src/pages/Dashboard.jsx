import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../store';
import { Users, AlertTriangle, TrendingUp, TrendingDown, Target, Zap } from 'lucide-react';
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts';

export default function Dashboard() {
  const analytics = useStore(s => s.analytics);
  const loading = useStore(s => s.loading);
  const navigate = useNavigate();

  if (loading || !analytics) {
    return <div className="flex items-center justify-center h-full"><div className="animate-pulse text-zinc-500">Loading Analytics...</div></div>;
  }

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-zinc-900 border border-zinc-700 p-3 rounded-lg shadow-xl">
          <p className="text-zinc-200 font-medium mb-1">{label}</p>
          {payload.map((p, i) => (
            <p key={i} className="text-sm text-zinc-400">
              <span className="inline-block w-2 h-2 rounded-full mr-2" style={{ background: p.color || p.fill }}></span>
              {p.name}: <span className="text-white">{p.value.toFixed ? p.value.toFixed(1) : p.value}</span>
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight">Executive Dashboard</h1>
        <p className="text-zinc-400 mt-1">Real-time overview of workforce capability and risks.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <StatCard icon={<Users className="text-blue-400"/>} title="Total Employees" value={analytics.overview.totalEmployees} onClick={() => navigate('/employees')} />
        <StatCard icon={<Target className="text-emerald-400"/>} title="Total Teams" value={analytics.overview.totalTeams} onClick={() => navigate('/teams')} />
        <StatCard icon={<Zap className="text-indigo-400"/>} title="Skills Tracked" value={analytics.overview.totalSkillsLogged} onClick={() => navigate('/visuals')} />
        <StatCard icon={<AlertTriangle className="text-rose-400"/>} title="Dependency Risks" value={analytics.dependencies.length} valueClass="text-rose-400" onClick={() => navigate('/intelligence')} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-panel p-6 rounded-2xl border border-zinc-800">
           <h3 className="text-lg font-bold text-white mb-6">Top Organizational Strengths</h3>
           <div className="h-[300px]" style={{ minHeight: 300 }}>
             <ResponsiveContainer width="100%" height="100%" minHeight={300} minWidth={1}>
               <BarChart data={analytics.strengths.slice(0, 5)} layout="vertical" margin={{ left: 20 }}>
                 <CartesianGrid strokeDasharray="3 3" stroke="#27272a" horizontal={false} />
                 <XAxis type="number" domain={[0, 4]} tick={{fill: '#71717a'}} axisLine={false} tickLine={false} />
                 <YAxis dataKey="skill" type="category" tick={{fill: '#a1a1aa', fontWeight: 500}} width={100} axisLine={false} tickLine={false} />
                 <Tooltip content={<CustomTooltip />} cursor={{fill: '#27272a'}} />
                 <Bar dataKey="avg_proficiency" name="Avg Score (1-4)" fill="#34d399" radius={[0, 4, 4, 0]} barSize={20} />
               </BarChart>
             </ResponsiveContainer>
           </div>
        </div>

        <div className="glass-panel p-6 rounded-2xl border border-zinc-800">
           <h3 className="text-lg font-bold text-white mb-6">Critical Skill Gaps</h3>
           <div className="h-[300px]" style={{ minHeight: 300 }}>
             <ResponsiveContainer width="100%" height="100%" minHeight={300} minWidth={1}>
               <BarChart data={analytics.weaknesses.slice(0, 5)} layout="vertical" margin={{ left: 20 }}>
                 <CartesianGrid strokeDasharray="3 3" stroke="#27272a" horizontal={false} />
                 <XAxis type="number" domain={[0, 4]} tick={{fill: '#71717a'}} axisLine={false} tickLine={false} />
                 <YAxis dataKey="skill" type="category" tick={{fill: '#a1a1aa', fontWeight: 500}} width={100} axisLine={false} tickLine={false} />
                 <Tooltip content={<CustomTooltip />} cursor={{fill: '#27272a'}} />
                 <Bar dataKey="avg_proficiency" name="Avg Score (1-4)" fill="#f43f5e" radius={[0, 4, 4, 0]} barSize={20} />
               </BarChart>
             </ResponsiveContainer>
           </div>
        </div>
      </div>

      <div className="glass-panel p-6 rounded-2xl border border-zinc-800">
        <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2"><AlertTriangle className="text-rose-400 w-5 h-5"/> Single-Point Dependency Risks</h3>
        <p className="text-sm text-zinc-400 mb-6">These skills only have 1 expert (score 3 or 4) across the entire organization.</p>
        
        {analytics.dependencies.length === 0 ? (
          <div className="text-emerald-400 bg-emerald-500/10 p-4 rounded-xl border border-emerald-500/20 text-sm font-medium">
            No single-point dependencies detected! Knowledge is well distributed.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {analytics.dependencies.map(d => (
              <div key={d.skill} className="bg-rose-500/5 border border-rose-500/20 rounded-xl p-4 flex justify-between items-center">
                <div>
                  <p className="font-bold text-zinc-200">{d.skill}</p>
                  <p className="text-xs text-zinc-500 mt-1">Expert: <span className="text-rose-400 font-medium">{d.experts[0]}</span></p>
                </div>
                <div className="w-10 h-10 bg-rose-500/10 rounded-full flex items-center justify-center text-rose-400 font-bold border border-rose-500/20">
                  !
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({ icon, title, value, valueClass = "text-white", onClick }) {
  return (
    <div 
      onClick={onClick}
      className={`bg-zinc-900/50 border border-zinc-800 p-6 rounded-2xl flex items-center gap-4 ${
        onClick ? 'cursor-pointer hover:bg-zinc-900/80 hover:border-zinc-700 active:scale-[0.98] transition-all' : ''
      }`}
    >
      <div className="p-3 bg-zinc-800 rounded-xl border border-zinc-700/50">{icon}</div>
      <div>
        <p className="text-xs text-zinc-500 font-bold uppercase tracking-wider">{title}</p>
        <p className={`text-3xl font-bold mt-1 ${valueClass}`}>{value}</p>
      </div>
    </div>
  );
}
