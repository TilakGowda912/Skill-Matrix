import React, { useState } from 'react';
import { useStore } from '../store';
import { Sparkles, BrainCircuit, Loader2, Download, Printer } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import axios from 'axios';

export default function Intelligence() {
  const analytics = useStore(s => s.analytics);
  const teams = useStore(s => s.teams);
  const [insight, setInsight] = useState('');
  const [loading, setLoading] = useState(false);
  const [selectedTeamId, setSelectedTeamId] = useState(null);

  // Set initial selected team
  React.useEffect(() => {
    if (analytics && analytics.teamStats && analytics.teamStats.length > 0 && !selectedTeamId) {
      setSelectedTeamId(analytics.teamStats[0].teamId);
    }
  }, [analytics, selectedTeamId]);

  const activeTeam = analytics && analytics.teamStats ? analytics.teamStats.find(ts => ts.teamId === selectedTeamId) : null;

  const generateInsights = async () => {
    if (!analytics) return;
    setLoading(true);
    try {
      const res = await axios.post('http://localhost:3000/api/ai-recommendations', analytics);
      setInsight(res.data.recommendations);
    } catch (err) {
      setInsight('Failed to generate insights. Please check backend connection.');
    } finally {
      setLoading(false);
    }
  };

  const downloadMarkdown = () => {
    if (!insight) return;
    const blob = new Blob([insight], { type: 'text/markdown;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Strategic_Workforce_Insights_${new Date().toISOString().slice(0, 10)}.md`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportPDF = () => {
    window.print();
  };


  return (
    <div id="printable-insights-page" className="space-y-6 animate-in fade-in duration-500 max-w-4xl mx-auto">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            <BrainCircuit className="text-indigo-400" /> Strategic Insights
          </h1>
          <p className="text-zinc-400 mt-1">Project-aligned capability analysis and upskilling plans.</p>
        </div>
        <button 
          type="button"
          onClick={generateInsights} 
          disabled={loading || !analytics}
          className="px-6 py-2.5 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white rounded-xl text-sm font-bold flex items-center gap-2 shadow-lg shadow-indigo-500/25 transition-all disabled:opacity-50 no-print"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />} 
          {loading ? 'Analyzing Workforce...' : 'Generate New Report'}
        </button>
      </div>

      {/* Team Capability Grid Explorer */}
      {analytics && analytics.teamStats && analytics.teamStats.length > 0 && (
        <div className="bg-zinc-950/40 border border-zinc-850 rounded-3xl p-6 space-y-4 animate-in fade-in duration-500 delay-100">
          <div>
            <h2 className="text-sm font-bold text-white tracking-tight">Team Capabilities Quick Explorer</h2>
            <p className="text-[10px] text-zinc-500 mt-0.5">Explore specific strengths and gaps for each team.</p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* Sidebar list of teams */}
            <div className="md:col-span-1 space-y-2 max-h-[300px] overflow-y-auto pr-1">
              {analytics.teamStats.map(ts => (
                <button
                  type="button"
                  key={ts.teamId}
                  onClick={() => setSelectedTeamId(ts.teamId)}
                  className={`w-full text-left p-3.5 rounded-2xl border transition-all active:scale-[0.98] cursor-pointer flex flex-col justify-between ${
                    selectedTeamId === ts.teamId
                      ? 'bg-indigo-600/10 border-indigo-500/40 text-white shadow-sm shadow-indigo-500/5'
                      : 'bg-zinc-900/30 border-zinc-800/80 hover:border-zinc-700 text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <p className="font-bold text-xs">{ts.teamName}</p>
                  <p className="text-[10px] text-zinc-500 mt-1">{ts.memberCount} active members</p>
                </button>
              ))}
            </div>

            {/* Capability card detail */}
            <div className="md:col-span-2 bg-zinc-900/30 border border-zinc-800/80 rounded-2xl p-5 min-h-[250px] flex flex-col justify-between">
              {activeTeam ? (
                <div className="space-y-4">
                  <div className="flex justify-between items-start border-b border-zinc-800/50 pb-2.5">
                    <div>
                      <h3 className="font-bold text-white text-sm">{activeTeam.teamName}</h3>
                      <p className="text-[10px] text-zinc-500 mt-0.5">Assigned Members: {activeTeam.memberCount}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Strengths */}
                    <div className="space-y-1.5">
                      <p className="text-[9px] text-emerald-400 font-bold uppercase tracking-wider">Top Strengths</p>
                      {activeTeam.strengths && activeTeam.strengths.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {activeTeam.strengths.map(s => (
                            <span key={s} className="px-2 py-0.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded text-[9px] font-semibold">
                              {s}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <p className="text-[10px] text-zinc-650 italic">No strong skills identified yet</p>
                      )}
                    </div>

                    {/* Weaknesses */}
                    <div className="space-y-1.5">
                      <p className="text-[9px] text-amber-500 font-bold uppercase tracking-wider">Upskilling Gaps</p>
                      {activeTeam.weaknesses && activeTeam.weaknesses.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {activeTeam.weaknesses.map(w => (
                            <span key={w} className="px-2 py-0.5 bg-amber-500/10 text-amber-400 border border-amber-500/20 rounded text-[9px] font-semibold">
                              {w}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <p className="text-[10px] text-zinc-650 italic">No critical upskilling gaps identified</p>
                      )}
                    </div>
                  </div>

                  {/* Skills proficiency overview */}
                  <div className="pt-2 border-t border-zinc-800/50">
                    <p className="text-[9px] text-zinc-500 font-bold uppercase tracking-wider mb-2">Team Skills Coverage</p>
                    {activeTeam.allSkills && activeTeam.allSkills.length > 0 ? (
                      <div className="flex flex-wrap gap-1">
                        {activeTeam.allSkills.map(sk => {
                          const getProf = (lvl) => {
                            if (lvl >= 4) return 'Expert';
                            if (lvl >= 3) return 'Advanced';
                            if (lvl >= 2) return 'Intermediate';
                            return 'Beginner';
                          };
                          const getStyle = (lvl) => {
                            if (lvl >= 4) return 'bg-purple-500/10 text-purple-400 border-purple-500/20';
                            if (lvl >= 3) return 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20';
                            if (lvl >= 2) return 'bg-teal-500/10 text-teal-400 border-teal-500/20';
                            return 'bg-blue-500/10 text-blue-400 border-blue-500/20';
                          };
                          return (
                            <span key={sk.skill} className={`px-2 py-0.5 rounded text-[8px] font-semibold border ${getStyle(sk.maxLevel)}`}>
                              {sk.skill} • Max {getProf(sk.maxLevel)}
                            </span>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="text-[10px] text-zinc-650 italic">No skills logged for team members</p>
                    )}
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center h-full text-zinc-600 italic py-8 text-xs">
                  Select a team from the explorer to see detailed capabilities.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="glass-panel p-8 rounded-3xl border border-zinc-800 min-h-[400px] relative overflow-hidden">
        <div className="absolute top-0 right-0 w-full h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-emerald-500"></div>
        
        {!insight && !loading && (
          <div className="flex flex-col items-center justify-center h-[300px] text-zinc-500">
             <Sparkles className="w-12 h-12 mb-4 opacity-20" />
             <p>Click "Generate New Report" to analyze your team's skill matrix and projects.</p>
          </div>
        )}

        {loading && (
          <div className="flex flex-col items-center justify-center h-[300px] text-indigo-400 space-y-4">
             <Loader2 className="w-8 h-8 animate-spin" />
             <p className="animate-pulse font-medium">Processing organizational capabilities...</p>
          </div>
        )}

        {insight && !loading && (
          <div className="space-y-6">
            <div className="flex justify-between items-center border-b border-zinc-800 pb-4 no-print">
              <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-1.5 animate-pulse bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/20">
                <Sparkles className="w-3.5 h-3.5" /> Report Ready for Export
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={downloadMarkdown}
                  className="px-3.5 py-1.5 bg-zinc-900 border border-zinc-850 hover:border-zinc-700 hover:bg-zinc-800/80 rounded-xl text-xs font-bold flex items-center gap-1.5 text-zinc-300 hover:text-white transition-all cursor-pointer select-none"
                >
                  <Download className="w-3.5 h-3.5 text-zinc-400" /> Download Markdown
                </button>
                <button
                  type="button"
                  onClick={exportPDF}
                  className="px-3.5 py-1.5 bg-indigo-600/15 border border-indigo-500/30 hover:border-indigo-400 hover:bg-indigo-600/25 rounded-xl text-xs font-bold flex items-center gap-1.5 text-indigo-400 hover:text-indigo-300 transition-all cursor-pointer select-none"
                >
                  <Printer className="w-3.5 h-3.5" /> Save as PDF
                </button>
              </div>
            </div>
            
            <div id="printable-report" className="prose prose-invert prose-indigo max-w-none prose-headings:text-indigo-300 prose-a:text-indigo-400">
              <ReactMarkdown>{insight}</ReactMarkdown>
            </div>
          </div>
        )}
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        @media print {
          /* Hide absolute everything in layout */
          body * {
            visibility: hidden !important;
          }
          #root, #root * {
            visibility: hidden !important;
          }
          /* Make ONLY the printable page container visible */
          #printable-insights-page, #printable-insights-page * {
            visibility: visible !important;
          }
          #printable-insights-page {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            background: #ffffff !important;
            color: #111827 !important;
            padding: 20px !important;
            font-size: 14px !important;
            line-height: 1.6 !important;
          }
          /* Style headings inside the page */
          #printable-insights-page h1, #printable-insights-page h2, #printable-insights-page h3, #printable-insights-page h4 {
            color: #111827 !important;
            border-bottom: 2px solid #e5e7eb !important;
            padding-bottom: 8px !important;
            margin-top: 24px !important;
            margin-bottom: 12px !important;
            page-break-after: avoid !important;
            break-after: avoid !important;
          }
          #printable-insights-page p, #printable-insights-page ul, #printable-insights-page ol, #printable-insights-page li {
            color: #374151 !important;
            page-break-inside: avoid !important;
            break-inside: avoid !important;
          }
          /* Ensure explorer cards and panels render beautifully in print */
          .bg-zinc-950\/40, .bg-zinc-900\/30, .glass-panel {
            background: #f8fafc !important;
            border: 1px solid #cbd5e1 !important;
            box-shadow: none !important;
            page-break-inside: avoid !important;
            break-inside: avoid !important;
            color: #111827 !important;
          }
          .text-white {
            color: #111827 !important;
          }
          .text-zinc-400, .text-zinc-500 {
            color: #4b5563 !important;
          }
          /* Badges styling for print */
          .bg-emerald-500\/10, .bg-amber-500\/10, .bg-purple-500\/10, .bg-indigo-500\/10, .bg-teal-500\/10, .bg-blue-500\/10 {
            background: #f1f5f9 !important;
            color: #0f172a !important;
            border-color: #94a3b8 !important;
          }
          #printable-report strong {
            color: #111827 !important;
            font-weight: 700 !important;
          }
          /* Hide no-print elements explicitly */
          .no-print {
            display: none !important;
          }
        }
      `}} />
    </div>
  );
}
