import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../store';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { Search, AlertTriangle, User, Award, ShieldAlert, Users, Layers, Star, Briefcase, Download, Printer } from 'lucide-react';

export default function Visuals() {
  const employees = useStore(s => s.employees);
  const analytics = useStore(s => s.analytics);
  const loading = useStore(s => s.loading);
  const navigate = useNavigate();

  // Search/Filters for Heatmap
  const [heatmapEmpSearch, setHeatmapEmpSearch] = useState('');
  const [heatmapSkillSearch, setHeatmapSkillSearch] = useState('');

  // Interactive Selection States for Chart Drill-downs
  const [selectedPieSlice, setSelectedPieSlice] = useState(null); // 'multi', 'single', 'none'
  const [selectedSkillBar, setSelectedSkillBar] = useState(null); // skill name

  if (loading || !analytics) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="animate-pulse flex flex-col items-center gap-3">
          <div className="w-12 h-12 rounded-full border-4 border-indigo-500 border-t-transparent animate-spin"></div>
          <span className="text-zinc-500 font-medium text-sm">Loading Visual Analytics...</span>
        </div>
      </div>
    );
  }

  // --- HEATMAP MATRIX COMPUTATION ---
  // Get all unique skills present in the system
  const allSkillsList = Array.from(
    new Set(employees.flatMap(emp => (emp.skills || []).map(s => s.skill)))
  ).sort();

  // Filter skills by search query
  const filteredSkills = allSkillsList.filter(skill =>
    skill.toLowerCase().includes(heatmapSkillSearch.toLowerCase())
  );

  // Filter employees by search query
  const filteredEmployees = employees.filter(emp =>
    emp.name.toLowerCase().includes(heatmapEmpSearch.toLowerCase()) ||
    (emp.role && emp.role.toLowerCase().includes(heatmapEmpSearch.toLowerCase()))
  );

  // Proficiency Styling Maps for Heatmap
  const getProficiencyStyle = (level) => {
    switch (level) {
      case 4: return 'bg-purple-500 hover:bg-purple-400 text-white shadow-purple-500/20 shadow'; // Expert
      case 3: return 'bg-indigo-500 hover:bg-indigo-400 text-white shadow-indigo-500/20 shadow'; // Advanced
      case 2: return 'bg-emerald-500 hover:bg-emerald-400 text-zinc-950 shadow-emerald-500/20 shadow'; // Intermediate
      case 1: return 'bg-sky-500 hover:bg-sky-400 text-zinc-950 shadow-sky-500/20 shadow'; // Beginner
      default: return 'bg-zinc-900 border border-zinc-800/80 text-zinc-700 hover:border-zinc-700'; // None
    }
  };

  const getProfLabel = (level) => {
    const labels = { 4: 'Expert', 3: 'Advanced', 2: 'Intermediate', 1: 'Beginner' };
    return labels[level] || 'No Skill Logged';
  };

  // --- PIE CHART DATA COMPUTATION ---
  const skillCountGroups = {};
  employees.forEach(emp => {
    const count = (emp.skills || []).length;
    if (!skillCountGroups[count]) {
      skillCountGroups[count] = [];
    }
    skillCountGroups[count].push(emp);
  });

  const colors = ['#6b7280', '#10b981', '#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b', '#ef4444'];
  const pieChartData = Object.keys(skillCountGroups)
    .map((countStr) => {
      const count = parseInt(countStr, 10);
      const name = count === 0 
        ? '0 Skills' 
        : count === 1 
        ? '1 Skill' 
        : `${count} Skills`;
      return {
        name,
        value: skillCountGroups[countStr].length,
        key: countStr,
        color: colors[count % colors.length]
      };
    })
    .sort((a, b) => parseInt(a.key, 10) - parseInt(b.key, 10));

  // --- BAR CHART DATA COMPUTATION ---
  const skillCounts = {};
  employees.forEach(emp => {
    (emp.skills || []).forEach(s => {
      if (!skillCounts[s.skill]) {
        skillCounts[s.skill] = { skill: s.skill, count: 0, experts: 0, totalScore: 0 };
      }
      skillCounts[s.skill].count += 1;
      skillCounts[s.skill].totalScore += s.numericLevel || 1;
      if ((s.numericLevel || 1) >= 3) {
        skillCounts[s.skill].experts += 1;
      }
    });
  });

  const barChartData = Object.values(skillCounts)
    .sort((a, b) => b.count - a.count)
    .slice(0, 10); // Top 10 most populated skills

  // --- SINGLE POINT DEPENDENCY RISKS ---
  // Skills with exactly 1 employee overall, OR skills with only 1 Expert level resource.
  // We can query employees to find the exact person holding the single point dependency.
  const singlePointDependencies = allSkillsList.map(skillName => {
    const holders = employees.filter(emp =>
      (emp.skills || []).some(s => s.skill.toLowerCase() === skillName.toLowerCase())
    );
    const experts = employees.filter(emp =>
      (emp.skills || []).some(s => s.skill.toLowerCase() === skillName.toLowerCase() && (s.numericLevel || 1) >= 3)
    );

    if (holders.length === 1) {
      return {
        skill: skillName,
        type: 'Absolute Single Point (Only 1 resource has this skill)',
        employee: holders[0],
        level: (holders[0].skills.find(s => s.skill.toLowerCase() === skillName.toLowerCase())?.proficiency)
      };
    } else if (experts.length === 1 && holders.length > 1) {
      return {
        skill: skillName,
        type: 'Expert Dependency (Only 1 advanced/expert resource)',
        employee: experts[0],
        level: (experts[0].skills.find(s => s.skill.toLowerCase() === skillName.toLowerCase())?.proficiency)
      };
    }
    return null;
  }).filter(Boolean);

  // Handle drill-down selection clicks
  const handlePieSliceClick = (entry) => {
    setSelectedPieSlice(entry.key === selectedPieSlice ? null : entry.key);
  };

  const handleBarClick = (data) => {
    if (data && data.activePayload && data.activePayload.length) {
      const skillName = data.activePayload[0].payload.skill;
      setSelectedSkillBar(skillName === selectedSkillBar ? null : skillName);
    }
  };

  const downloadSkillMatrixCSV = () => {
    if (!employees || employees.length === 0) return;
    
    // Header row: "Skill", and then all employee names
    const headers = ['Skill', ...employees.map(emp => emp.name)];
    
    // Rows: For each skill in the system, list its name and the proficiency level for each employee
    const rows = allSkillsList.map(skill => {
      const rowData = [skill];
      employees.forEach(emp => {
        const empSkillObj = (emp.skills || []).find(s => s.skill.toLowerCase() === skill.toLowerCase());
        rowData.push(empSkillObj ? empSkillObj.proficiency : 'None');
      });
      return rowData;
    });
    
    // Construct CSV content
    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell.replace(/"/g, '""')}"`).join(','))
    ].join('\n');
    
    // Trigger download
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Workforce_Skill_Matrix_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };


  const CustomChartTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-zinc-950 border border-zinc-800 p-3 rounded-xl shadow-2xl backdrop-blur-md">
          <p className="text-white font-bold text-xs mb-1.5">{label}</p>
          {payload.map((p, i) => (
            <p key={i} className="text-[11px] text-zinc-300 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full inline-block" style={{ background: p.fill || p.color }} />
              {p.name}: <span className="text-white font-bold">{p.value}</span>
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div id="visual-skill-map-dashboard" className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 no-print border-b border-zinc-800/50 pb-5">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Workforce Visual Skill Map</h1>
          <p className="text-zinc-400 mt-1">Interactive dashboards illustrating skill matrices, diversity profiles, and resource dependencies.</p>
        </div>
        <div className="flex gap-2.5 w-full sm:w-auto">
          <button
            type="button"
            onClick={downloadSkillMatrixCSV}
            className="px-4 py-2 bg-zinc-900 border border-zinc-850 hover:border-zinc-700 hover:bg-zinc-800 rounded-xl text-xs font-bold flex items-center gap-1.5 text-zinc-300 hover:text-white transition-all cursor-pointer select-none"
          >
            <Download className="w-3.5 h-3.5 text-zinc-400" /> Export CSV Matrix
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2 bg-indigo-600/15 border border-indigo-500/30 hover:border-indigo-400 hover:bg-indigo-600/25 rounded-xl text-xs font-bold flex items-center gap-1.5 text-indigo-400 hover:text-indigo-300 transition-all cursor-pointer select-none"
          >
            <Printer className="w-3.5 h-3.5" /> Save Dashboard PDF
          </button>
        </div>
      </div>


      {/* --- SECTION 1: INTERACTIVE SKILLS MATRIX HEATMAP --- */}
      <div className="bg-zinc-900/20 border border-zinc-800/80 rounded-3xl p-6">
        <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4 mb-6">
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Layers className="text-indigo-400 w-5 h-5" /> Skills Proficiency Matrix (Heatmap)
            </h2>
            <p className="text-xs text-zinc-500 mt-1">Cross-matrix mapping. Hover to inspect, click any cell or employee name to open their profile directory.</p>
          </div>
          {/* Heatmap Filters */}
          <div className="flex flex-wrap gap-3 w-full xl:w-auto">
            <div className="relative flex-1 min-w-[200px] xl:w-60">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
              <input
                type="text"
                placeholder="Filter Employees..."
                value={heatmapEmpSearch}
                onChange={e => setHeatmapEmpSearch(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-850 rounded-lg py-1.5 pl-8 pr-3 text-xs text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div className="relative flex-1 min-w-[200px] xl:w-60">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
              <input
                type="text"
                placeholder="Filter Skills..."
                value={heatmapSkillSearch}
                onChange={e => setHeatmapSkillSearch(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-850 rounded-lg py-1.5 pl-8 pr-3 text-xs text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>
        </div>

        {/* Heatmap Grid Wrapper */}
        {filteredEmployees.length === 0 || filteredSkills.length === 0 ? (
          <div className="py-12 border border-zinc-850 border-dashed rounded-2xl flex flex-col items-center justify-center text-center">
            <Layers className="w-10 h-10 text-zinc-700 mb-3" />
            <p className="text-sm text-zinc-500 italic">No matching employees or skills found with current filters.</p>
          </div>
        ) : (
          <div className="overflow-x-auto border border-zinc-850/80 rounded-2xl bg-zinc-950/40 custom-scrollbar max-h-[460px]">
            <table className="w-full border-collapse text-left">
              <thead className="bg-zinc-950/80 sticky top-0 z-20 backdrop-blur-md">
                <tr>
                  <th className="p-3.5 border-b border-zinc-850 text-xs font-bold text-zinc-400 bg-zinc-950/90 w-44 min-w-[176px] sticky left-0 z-30">Skills List</th>
                  {filteredEmployees.map(emp => (
                    <th 
                      key={emp._id} 
                      onClick={() => navigate(`/employees?id=${emp._id}`)}
                      className="p-3 border-b border-zinc-850 text-[10px] font-bold text-zinc-300 hover:text-indigo-400 cursor-pointer select-none text-center min-w-[90px] hover:bg-zinc-900/50 transition-colors uppercase tracking-wider whitespace-nowrap"
                      title="Click to view employee profile"
                    >
                      {emp.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-900">
                {filteredSkills.map(skill => (
                  <tr key={skill} className="hover:bg-zinc-900/10">
                    <td className="p-3 text-xs font-bold text-white bg-zinc-950/95 border-r border-zinc-900 sticky left-0 z-10 select-none shadow-[2px_0_5px_rgba(0,0,0,0.4)] whitespace-nowrap">
                      {skill}
                    </td>
                    {filteredEmployees.map(emp => {
                      const empSkillObj = (emp.skills || []).find(s => s.skill.toLowerCase() === skill.toLowerCase());
                      const level = empSkillObj ? empSkillObj.numericLevel || 1 : 0;
                      
                      return (
                        <td 
                          key={emp._id} 
                          onClick={() => navigate(`/employees?id=${emp._id}`)}
                          className="p-2 border-r border-zinc-900 text-center align-middle"
                        >
                          <div 
                            className={`w-10 h-10 mx-auto rounded-xl flex items-center justify-center font-bold text-xs select-none transition-all cursor-pointer transform hover:scale-105 active:scale-95 ${getProficiencyStyle(level)}`}
                            title={`${emp.name}\nSkill: ${skill}\nProficiency: ${getProfLabel(level)}`}
                          >
                            {level > 0 ? level : '-'}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Heatmap Legend */}
        <div className="flex flex-wrap gap-4 mt-5 pl-1.5 justify-start text-[10px] text-zinc-500 font-bold uppercase tracking-wider">
          <div className="flex items-center gap-1.5"><span className="w-3.5 h-3.5 rounded bg-purple-500 block border border-purple-400/20" /> Level 4 (Expert)</div>
          <div className="flex items-center gap-1.5"><span className="w-3.5 h-3.5 rounded bg-indigo-500 block border border-indigo-400/20" /> Level 3 (Advanced)</div>
          <div className="flex items-center gap-1.5"><span className="w-3.5 h-3.5 rounded bg-emerald-500 block border border-emerald-400/20" /> Level 2 (Intermediate)</div>
          <div className="flex items-center gap-1.5"><span className="w-3.5 h-3.5 rounded bg-sky-500 block border border-sky-400/20" /> Level 1 (Beginner)</div>
          <div className="flex items-center gap-1.5"><span className="w-3.5 h-3.5 rounded bg-zinc-900 block border border-zinc-800" /> - No Skill Logged</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* --- SECTION 2: SKILL DIVERSITY PIE CHART --- */}
        <div className="bg-zinc-900/20 border border-zinc-800/80 rounded-3xl p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Users className="text-emerald-400 w-5 h-5" /> Talent Skill-Diversity Distribution
            </h2>
            <p className="text-xs text-zinc-500 mt-1">Proportion of employees by logged skill counts. Click a slice to view and filter candidates.</p>
            
            <div className="h-[260px] mt-4 flex items-center justify-center relative">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieChartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={90}
                    paddingAngle={3}
                    dataKey="value"
                    onClick={handlePieSliceClick}
                    className="cursor-pointer"
                  >
                    {pieChartData.map((entry, index) => (
                      <Cell 
                        key={`cell-${index}`} 
                        fill={entry.color} 
                        stroke="#09090b" 
                        strokeWidth={selectedPieSlice === entry.key ? 3 : 1}
                        opacity={selectedPieSlice && selectedPieSlice !== entry.key ? 0.35 : 1}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedPieSlice(entry.key === selectedPieSlice ? null : entry.key);
                        }}
                        className="transition-all duration-350 focus:outline-none cursor-pointer hover:opacity-90"
                      />
                    ))}
                  </Pie>
                  <RechartsTooltip content={<CustomChartTooltip />} />
                </PieChart>
              </ResponsiveContainer>
              
              {/* Absolute Center Label */}
              <div className="absolute flex flex-col items-center justify-center text-center">
                <span className="text-2xl font-black text-white">{employees.length}</span>
                <span className="text-[9px] text-zinc-500 font-bold uppercase tracking-wider">Talents</span>
              </div>
            </div>

            {/* Custom Pie Legend */}
            <div className="flex gap-4 justify-center flex-wrap mt-2">
              {pieChartData.map(entry => (
                <button
                  key={entry.key}
                  onClick={() => setSelectedPieSlice(entry.key === selectedPieSlice ? null : entry.key)}
                  className={`flex items-center gap-2 text-xs px-2.5 py-1 rounded-lg border transition-all ${
                    selectedPieSlice === entry.key 
                      ? 'bg-zinc-800 border-zinc-700 text-white font-bold' 
                      : 'border-transparent text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ backgroundColor: entry.color }} />
                  {entry.name}: <span className="font-extrabold text-white">{entry.value}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Slice Drill-down Lists */}
          {selectedPieSlice && (
            <div className="mt-6 pt-5 border-t border-zinc-800/80 animate-in slide-in-from-top-3 duration-300">
              <div className="flex justify-between items-center mb-3">
                <h4 className="text-xs font-bold text-zinc-400 uppercase tracking-wider">
                  List: {selectedPieSlice === '0' ? 'No Skills Logged' : selectedPieSlice === '1' ? '1 Skill Logged' : `${selectedPieSlice} Skills Logged`}
                </h4>
                <button onClick={() => setSelectedPieSlice(null)} className="text-[10px] text-indigo-400 hover:text-white font-bold select-none cursor-pointer">Clear Filter</button>
              </div>
              
              <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                {(skillCountGroups[selectedPieSlice] || []).map(emp => (
                  <div 
                    key={emp._id} 
                    onClick={() => navigate(`/employees?id=${emp._id}`)}
                    className="flex justify-between items-center p-3 bg-zinc-950/60 border border-zinc-900 hover:border-zinc-850 hover:bg-zinc-900/30 rounded-xl cursor-pointer transition-all"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center font-bold text-xs text-zinc-400">
                        {emp.name.charAt(0)}
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-white">{emp.name}</p>
                        <p className="text-[10px] text-zinc-500 mt-0.5">{emp.role || 'Member'} • {emp.department}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] bg-zinc-900 px-2 py-0.5 rounded text-zinc-400 font-bold border border-zinc-850">{emp.skills.length} skills</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* --- SECTION 3: SKILL POPULARITY BAR CHART --- */}
        <div className="bg-zinc-900/20 border border-zinc-800/80 rounded-3xl p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Award className="text-indigo-400 w-5 h-5" /> Skill Distribution Overview
            </h2>
            <p className="text-xs text-zinc-500 mt-1">Counts of active resources across the top 10 technologies. Click any bar to view eligible experts.</p>
            
            <div className="h-[260px] mt-4">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart 
                  data={barChartData} 
                  onClick={handleBarClick}
                  margin={{ top: 10, right: 10, left: -20, bottom: 5 }}
                  className="cursor-pointer"
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#1f1f23" vertical={false} />
                  <XAxis dataKey="skill" tick={{ fill: '#71717a', fontSize: 10 }} tickLine={false} axisLine={false} />
                  <YAxis tick={{ fill: '#71717a', fontSize: 10 }} tickLine={false} axisLine={false} allowDecimals={false} />
                  <RechartsTooltip content={<CustomChartTooltip />} cursor={{ fill: '#1f1f23', opacity: 0.4 }} />
                  <Bar 
                    dataKey="count" 
                    name="Employee Count" 
                    fill="#4f46e5" 
                    radius={[4, 4, 0, 0]} 
                    barSize={24}
                    onClick={(entry) => {
                      if (entry && entry.skill) {
                        setSelectedSkillBar(entry.skill === selectedSkillBar ? null : entry.skill);
                      }
                    }}
                  >
                    {barChartData.map((entry, index) => (
                      <Cell 
                        key={`cell-${index}`} 
                        fill={selectedSkillBar === entry.skill ? '#8b5cf6' : '#6366f1'} 
                        opacity={selectedSkillBar && selectedSkillBar !== entry.skill ? 0.4 : 1}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedSkillBar(entry.skill === selectedSkillBar ? null : entry.skill);
                        }}
                        className="cursor-pointer hover:fill-indigo-400 transition-all duration-200"
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            
            <div className="text-[10px] text-zinc-500 text-center font-semibold mt-2 select-none">
              TIP: CLICK ON A SKILL BAR TO DRILL DOWN INTO ASSIGNED EMPLOYEES
            </div>
          </div>

          {/* Bar Drill-down Lists */}
          {selectedSkillBar && (
            <div className="mt-6 pt-5 border-t border-zinc-800/80 animate-in slide-in-from-top-3 duration-300">
              <div className="flex justify-between items-center mb-3">
                <h4 className="text-xs font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-1">
                  Employees with skill: <span className="text-indigo-400 font-extrabold text-xs ml-1 bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20">{selectedSkillBar}</span>
                </h4>
                <button onClick={() => setSelectedSkillBar(null)} className="text-[10px] text-indigo-400 hover:text-white font-bold select-none cursor-pointer">Clear Filter</button>
              </div>

              <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                {employees
                  .filter(emp => (emp.skills || []).some(s => s.skill.toLowerCase() === selectedSkillBar.toLowerCase()))
                  .map(emp => {
                    const skObj = emp.skills.find(s => s.skill.toLowerCase() === selectedSkillBar.toLowerCase());
                    const numLevel = skObj?.numericLevel || 1;
                    return (
                      <div 
                        key={emp._id} 
                        onClick={() => navigate(`/employees?id=${emp._id}`)}
                        className="flex justify-between items-center p-3 bg-zinc-950/60 border border-zinc-900 hover:border-zinc-850 hover:bg-zinc-900/30 rounded-xl cursor-pointer transition-all"
                      >
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center font-bold text-xs text-zinc-400">
                            {emp.name.charAt(0)}
                          </div>
                          <div>
                            <p className="text-xs font-semibold text-white">{emp.name}</p>
                            <p className="text-[10px] text-zinc-500 mt-0.5">{emp.role || 'Member'} • {emp.department}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={`px-2 py-0.5 rounded text-[9px] font-bold border ${
                            numLevel >= 3 ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20' : 'bg-zinc-900 text-zinc-400 border-zinc-800'
                          }`}>
                            {skObj?.proficiency || 'Beginner'}
                          </span>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* --- SECTION 4: SINGLE POINT DEPENDENCY RISK PANEL --- */}
      <div className="bg-zinc-900/20 border border-zinc-800/80 rounded-3xl p-6">
        <h2 className="text-lg font-bold text-white flex items-center gap-2">
          <ShieldAlert className="text-rose-500 w-5 h-5" /> Single-Point Dependency Risks (Critical Alerts)
        </h2>
        <p className="text-xs text-zinc-400 mt-1 mb-5">These skills only have 1 resource in the organization or 1 expert. Click any risk card to review employee profile and assign backup resources.</p>

        {singlePointDependencies.length === 0 ? (
          <div className="bg-emerald-500/5 border border-emerald-500/20 p-5 rounded-2xl text-center">
            <p className="text-sm font-semibold text-emerald-400">Knowledge is perfectly distributed! No single point dependency risks detected in your workforce.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {singlePointDependencies.map(dep => {
              const isAbsolute = dep.type.includes('Absolute');
              return (
                <div 
                  key={dep.skill} 
                  onClick={() => navigate(`/employees?id=${dep.employee._id}`)}
                  className={`border rounded-2xl p-4 flex flex-col justify-between cursor-pointer transition-all hover:bg-zinc-900/20 active:scale-[0.99] select-none ${
                    isAbsolute 
                      ? 'bg-rose-500/[0.02] border-rose-500/20 hover:border-rose-500/40 shadow-sm shadow-rose-500/5' 
                      : 'bg-amber-500/[0.01] border-amber-500/15 hover:border-amber-500/30'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex justify-between items-start">
                      <span className="text-sm font-bold text-white tracking-tight">{dep.skill}</span>
                      <span className={`text-[8px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border ${
                        isAbsolute ? 'bg-rose-500/10 text-rose-400 border-rose-500/20' : 'bg-amber-500/10 text-amber-400 border-amber-500/25'
                      }`}>
                        {isAbsolute ? 'CRITICAL RISK' : 'MED RISK'}
                      </span>
                    </div>
                    
                    <p className="text-[10px] text-zinc-550 font-medium leading-relaxed">{dep.type}</p>
                  </div>

                  <div className="mt-4 pt-3.5 border-t border-zinc-900/60 flex items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2">
                      <div className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-[10px] ${
                        isAbsolute ? 'bg-rose-500/15 text-rose-400' : 'bg-zinc-800 text-zinc-300'
                      }`}>
                        {dep.employee.name.charAt(0)}
                      </div>
                      <div>
                        <p className="text-[11px] font-bold text-zinc-300">{dep.employee.name}</p>
                        <p className="text-[9px] text-zinc-500 leading-none">{dep.employee.role || 'Member'} • {dep.level}</p>
                      </div>
                    </div>
                    <span 
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/learning?skill=${encodeURIComponent(dep.skill)}`);
                      }}
                      className="text-[9px] text-indigo-400 font-bold hover:text-indigo-300 hover:underline shrink-0 cursor-pointer"
                    >
                      Mitigate →
                    </span>
                  </div>
                </div>
              );
            })}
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
          /* Make ONLY the printable dashboard visible */
          #visual-skill-map-dashboard, #visual-skill-map-dashboard * {
            visibility: visible !important;
          }
          #visual-skill-map-dashboard {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            background: #ffffff !important;
            color: #111827 !important;
            padding: 30px !important;
          }
          /* Custom styles for printing visual dashboard */
          #visual-skill-map-dashboard h1, #visual-skill-map-dashboard h2, #visual-skill-map-dashboard h3 {
            color: #111827 !important;
            border-bottom: 2px solid #e5e7eb !important;
            padding-bottom: 8px !important;
            margin-top: 20px !important;
            margin-bottom: 12px !important;
            page-break-after: avoid !important;
            break-after: avoid !important;
          }
          #visual-skill-map-dashboard p, #visual-skill-map-dashboard span, #visual-skill-map-dashboard div, #visual-skill-map-dashboard td, #visual-skill-map-dashboard th {
            color: #374151 !important;
            page-break-inside: avoid !important;
            break-inside: avoid !important;
          }
          #visual-skill-map-dashboard table {
            border-color: #cbd5e1 !important;
            page-break-inside: avoid !important;
            break-inside: avoid !important;
          }
          #visual-skill-map-dashboard th, #visual-skill-map-dashboard td {
            border-color: #e2e8f0 !important;
            color: #1f2937 !important;
            background: #ffffff !important;
          }
          .bg-zinc-900\/20, .bg-zinc-950\/40, .bg-zinc-900\/30, .bg-zinc-950\/60 {
            background: #f8fafc !important;
            border-color: #cbd5e1 !important;
            page-break-inside: avoid !important;
            break-inside: avoid !important;
          }
          /* Hide non-print elements */
          .no-print {
            display: none !important;
          }
        }
      `}} />
    </div>
  );
}
