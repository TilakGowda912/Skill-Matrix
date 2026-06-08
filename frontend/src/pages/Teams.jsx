import React, { useState } from 'react';
import { useStore } from '../store';
import { UsersRound, Plus, ShieldAlert, Pencil, Trash2, X, Search, FolderGit, Award, Crown, Briefcase, Star } from 'lucide-react';
import axios from 'axios';

export default function Teams() {
  const teams = useStore(s => s.teams);
  const employees = useStore(s => s.employees);
  const projects = useStore(s => s.projects);
  const fetchAll = useStore(s => s.fetchAll);

  // Expanded Team Members Card State
  const [expandedTeamId, setExpandedTeamId] = useState(null);

  // Modal States
  const [showModal, setShowModal] = useState(false);
  const [editingTeam, setEditingTeam] = useState(null);
  const [teamName, setTeamName] = useState('');
  const [teamDesc, setTeamDesc] = useState('');
  const [teamProjects, setTeamProjects] = useState('');
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [selectedMembers, setSelectedMembers] = useState([]);
  const [teamLeader, setTeamLeader] = useState('');
  
  // Selection Search State
  const [memberSearch, setMemberSearch] = useState('');

  // Experience level scoring hierarchy
  const EXPERIENCE_RANKS = {
    'Expert': 5,
    'Lead': 4,
    'Senior': 3,
    'Mid-Level': 2,
    'Junior': 1
  };

  // Find the recommended leader from selected members
  const getRecommendedLeader = () => {
    if (!selectedMembers || selectedMembers.length === 0) return null;
    
    const eligibleMembers = selectedMembers
      .map(id => employees.find(emp => emp._id === id))
      .filter(emp => emp && (emp.experienceLevel || 'Mid-Level') !== 'Junior');
      
    if (eligibleMembers.length === 0) return null;
    
    // Sort by experience rank desc, then by number of skills desc (tie breaker)
    const sorted = [...eligibleMembers].sort((a, b) => {
      const rankA = EXPERIENCE_RANKS[a.experienceLevel || 'Mid-Level'] || 2;
      const rankB = EXPERIENCE_RANKS[b.experienceLevel || 'Mid-Level'] || 2;
      if (rankB !== rankA) {
        return rankB - rankA;
      }
      const skillsA = a.skills ? a.skills.length : 0;
      const skillsB = b.skills ? b.skills.length : 0;
      return skillsB - skillsA;
    });
    
    return sorted[0];
  };

  const recommendedLeader = getRecommendedLeader();
  const recommendedLeaderId = recommendedLeader ? recommendedLeader._id : null;

  // Get members of a specific team
  const getTeamMembers = (teamId) => {
    return employees.filter(emp => 
      emp.teams && emp.teams.some(t => (t === teamId || t._id === teamId))
    );
  };

  // Find if employee belongs to any OTHER team
  const getOtherTeamOfEmployee = (emp, currentTeamId) => {
    if (!emp.teams || emp.teams.length === 0) return null;
    return emp.teams.find(t => {
      const teamId = typeof t === 'string' ? t : (t._id || t);
      return teamId !== currentTeamId;
    });
  };

  // Calculate unique skills possessed by the team, taking the highest level of duplicate skills
  const getTeamSkills = (teamId) => {
    const members = getTeamMembers(teamId);
    const skillMap = new Map();

    for (const member of members) {
      if (member.skills) {
        for (const s of member.skills) {
          const key = s.skill.toLowerCase();
          if (!skillMap.has(key)) {
            skillMap.set(key, { skill: s.skill, proficiency: s.proficiency, numericLevel: s.numericLevel });
          } else {
            const existing = skillMap.get(key);
            if (s.numericLevel > existing.numericLevel) {
              skillMap.set(key, { skill: s.skill, proficiency: s.proficiency, numericLevel: s.numericLevel });
            }
          }
        }
      }
    }

    return Array.from(skillMap.values()).sort((a, b) => b.numericLevel - a.numericLevel);
  };

  // Open modal for Creating
  const handleCreateOpen = () => {
    setEditingTeam(null);
    setTeamName('');
    setTeamDesc('');
    setTeamProjects('');
    setSelectedProjectId('');
    setSelectedMembers([]);
    setTeamLeader('');
    setMemberSearch('');
    setShowModal(true);
  };

  // Open modal for Editing
  const handleEditOpen = (team) => {
    setEditingTeam(team);
    setTeamName(team.name);
    setTeamDesc(team.description || '');
    setTeamProjects(team.projects ? team.projects.join(', ') : '');
    setSelectedProjectId(team.project?._id || team.project || '');
    
    // Find all employees currently belonging to this team
    const currentMembers = employees
      .filter(emp => emp.teams && emp.teams.some(t => (t === team._id || t._id === team._id)))
      .map(emp => emp._id);
      
    setSelectedMembers(currentMembers);
    setTeamLeader(team.leader?._id || team.leader || '');
    setMemberSearch('');
    setShowModal(true);
  };

  // Delete team handler
  const handleDeleteTeam = async (teamId) => {
    if (!confirm('Are you sure you want to delete this team? All member associations will be cleared.')) return;
    try {
      await axios.delete(`http://localhost:3000/api/teams/${teamId}`);
      await fetchAll();
    } catch (err) {
      alert('Failed to delete team');
    }
  };

  const getEmployeeProjectMatches = (emp, project) => {
    if (!project || !project.requiredSkills || project.requiredSkills.length === 0) return null;
    
    const matches = [];
    for (const reqSkill of project.requiredSkills) {
      const empSkill = (emp.skills || []).find(s => s.skill.toLowerCase() === reqSkill.skill.toLowerCase());
      if (empSkill) {
        const reqLvl = reqSkill.numericLevel || (reqSkill.proficiency === 'Expert' ? 4 : reqSkill.proficiency === 'Advanced' ? 3 : reqSkill.proficiency === 'Intermediate' ? 2 : 1);
        const empLvl = empSkill.numericLevel || (empSkill.proficiency === 'Expert' ? 4 : empSkill.proficiency === 'Advanced' ? 3 : empSkill.proficiency === 'Intermediate' ? 2 : 1);
        
        if (empLvl >= reqLvl) {
          matches.push({
            skill: reqSkill.skill,
            empProf: empSkill.proficiency,
            reqProf: reqSkill.proficiency
          });
        }
      }
    }
    return matches.length > 0 ? matches : null;
  };

  // Submit handler for Create / Edit
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!teamName.trim()) {
      alert('Please enter a team name');
      return;
    }

    if (teamLeader) {
      const leaderEmp = employees.find(emp => emp._id === teamLeader);
      if (leaderEmp && (leaderEmp.experienceLevel || 'Mid-Level') === 'Junior') {
        alert('Juniors cannot be assigned as team leaders. Please select a more experienced employee.');
        return;
      }
    }

    const projectsArray = teamProjects
      ? teamProjects.split(',').map(p => p.trim()).filter(Boolean)
      : [];

    const body = {
      name: teamName.trim(),
      description: teamDesc.trim(),
      projects: projectsArray,
      project: selectedProjectId || null,
      members: selectedMembers,
      leader: teamLeader || null
    };

    try {
      if (editingTeam) {
        await axios.put(`http://localhost:3000/api/teams/${editingTeam._id}`, body);
      } else {
        await axios.post('http://localhost:3000/api/teams', body);
      }
      await fetchAll();
      setShowModal(false);
    } catch (err) {
      const errMsg = err.response?.data?.error || 'Failed to save team';
      alert(errMsg);
    }
  };

  // Handle member checkbox toggle
  const handleToggleMember = (empId) => {
    if (selectedMembers.includes(empId)) {
      setSelectedMembers(selectedMembers.filter(id => id !== empId));
      if (teamLeader === empId) {
        setTeamLeader('');
      }
    } else {
      setSelectedMembers([...selectedMembers, empId]);
    }
  };

  // Filter employees inside the checkboxes by search input
  const filteredEmployees = employees.filter(emp => 
    emp.name.toLowerCase().includes(memberSearch.toLowerCase()) ||
    (emp.role && emp.role.toLowerCase().includes(memberSearch.toLowerCase()))
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Teams & Projects</h1>
          <p className="text-zinc-400 mt-1">Manage project assignments and team skill coverage.</p>
        </div>
        <button 
          onClick={handleCreateOpen}
          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-sm font-medium flex items-center gap-2 shadow-lg shadow-indigo-500/20 active:scale-[0.98] transition-all"
        >
          <Plus className="w-4 h-4"/> Create Team
        </button>
      </div>

      {teams.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-12 border border-zinc-800 border-dashed rounded-2xl bg-zinc-900/20">
           <UsersRound className="w-12 h-12 text-zinc-600 mb-4" />
           <h3 className="text-lg font-bold text-zinc-300">No Teams Configured</h3>
           <p className="text-zinc-500 text-sm mt-1 mb-4">Create a team to start tracking combined skill coverage.</p>
           <button 
             onClick={handleCreateOpen}
             className="px-4 py-2 bg-zinc-850 hover:bg-zinc-800 text-white border border-zinc-700 rounded-lg text-sm font-medium active:scale-[0.98] transition-all"
           >
             Create First Team
           </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {teams.map(team => {
            const teamSkills = getTeamSkills(team._id);
            return (
              <div key={team._id} className="bg-zinc-900/40 border border-zinc-800/80 rounded-2xl p-6 hover:border-zinc-700 transition-colors flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className="text-xl font-bold text-white tracking-tight">{team.name}</h3>
                      <p className="text-sm text-zinc-500 mt-1">{team.description || 'No description provided.'}</p>
                      {team.leader && (
                        <div className="flex items-center gap-1 mt-2 px-2 py-0.5 bg-amber-500/10 text-amber-400 text-[10px] font-semibold uppercase rounded border border-amber-500/20 w-fit tracking-wider">
                          <Crown className="w-3 h-3 fill-amber-500/20" /> Leader: {team.leader.name || (employees.find(e => e._id === (team.leader?._id || team.leader))?.name)}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <button 
                        onClick={() => setExpandedTeamId(expandedTeamId === team._id ? null : team._id)}
                        className={`px-3 py-1 rounded-lg border text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all active:scale-[0.98] ${
                          expandedTeamId === team._id 
                            ? 'bg-indigo-600/20 border-indigo-500/50 text-indigo-300' 
                            : 'bg-zinc-800 hover:bg-zinc-750 border-zinc-700 text-zinc-300'
                        }`}
                        title="View Team Members"
                      >
                        <UsersRound className="w-3.5 h-3.5 text-zinc-400" />
                        {team.memberCount || getTeamMembers(team._id).length} Members
                      </button>
                      <button 
                        onClick={() => handleEditOpen(team)}
                        className="p-1.5 bg-zinc-850 hover:bg-zinc-800 text-zinc-400 hover:text-indigo-400 border border-zinc-800 rounded-lg transition-colors"
                        title="Edit Team"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={() => handleDeleteTeam(team._id)}
                        className="p-1.5 bg-zinc-850 hover:bg-zinc-800 text-zinc-400 hover:text-red-400 border border-zinc-800 rounded-lg transition-colors"
                        title="Delete Team"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Collapsible Members List */}
                  {expandedTeamId === team._id && (
                    <div className="mt-4 pt-4 border-t border-zinc-800/50 space-y-3 animate-in slide-in-from-top duration-300">
                      <p className="text-[10px] text-zinc-500 uppercase font-bold tracking-wider">Team Members</p>
                      <div className="space-y-2.5 max-h-[220px] overflow-y-auto pr-1">
                        {getTeamMembers(team._id).map(member => {
                          const isLeader = (team.leader?._id || team.leader) === member._id;
                          const statusStyle = 
                            member.availabilityStatus === 'Assigned' ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20' :
                            member.availabilityStatus === 'Unavailable' ? 'bg-red-500/10 text-red-400 border border-red-500/20' :
                            member.availabilityStatus === 'On Leave' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' :
                            'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20';

                          return (
                            <div 
                              key={member._id} 
                              className={`flex flex-col gap-2 p-3 bg-zinc-950/40 border border-zinc-800/60 rounded-xl hover:border-zinc-700/60 transition-all ${
                                isLeader ? 'ring-1 ring-amber-500/30 border-amber-500/20 bg-amber-500/[0.02]' : ''
                              }`}
                            >
                              <div className="flex items-center justify-between gap-3">
                                <div className="flex items-center gap-2.5">
                                  <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs border ${
                                    isLeader 
                                      ? 'bg-gradient-to-br from-amber-500/20 to-amber-600/10 text-amber-400 border-amber-500/30 shadow-sm shadow-amber-500/10' 
                                      : 'bg-zinc-850 text-zinc-300 border-zinc-800'
                                  }`}>
                                    {member.name.charAt(0)}
                                  </div>
                                  <div>
                                    <div className="flex items-center gap-1.5">
                                      <span className="font-semibold text-xs text-white">{member.name}</span>
                                      {isLeader && (
                                        <span className="flex items-center gap-0.5 px-1.5 py-0.5 bg-amber-500/10 text-amber-400 text-[8px] font-bold uppercase rounded border border-amber-500/20 tracking-wider">
                                          <Crown className="w-2.5 h-2.5 fill-amber-500/20" /> Leader
                                        </span>
                                      )}
                                    </div>
                                    <span className="text-[10px] text-zinc-500">{member.role || 'Member'} • {member.department || 'Dept'}</span>
                                  </div>
                                </div>
                                <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider ${statusStyle}`}>
                                  {member.availabilityStatus || 'Available'}
                                </span>
                              </div>
                              {/* Member individual skills */}
                              {member.skills && member.skills.length > 0 && (
                                <div className="flex flex-wrap gap-1 mt-1 pl-0.5">
                                  {member.skills.map(s => (
                                    <span 
                                      key={s.skill} 
                                      className="px-1.5 py-0.5 bg-zinc-900 border border-zinc-850/80 text-zinc-400 rounded text-[9px]"
                                    >
                                      {s.skill}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Combined Skills Panel */}
                  <div className="mt-4 pt-4 border-t border-zinc-800/50">
                    <p className="text-[10px] text-zinc-500 uppercase font-bold tracking-wider mb-2.5">Combined Skill Coverage</p>
                    {teamSkills.length > 0 ? (
                      <div className="flex gap-1.5 flex-wrap">
                        {teamSkills.map(ts => {
                          const getSkillStyle = (level) => {
                            if (level >= 4) return 'bg-purple-500/10 text-purple-400 border-purple-500/20';
                            if (level >= 3) return 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20';
                            if (level >= 2) return 'bg-teal-500/10 text-teal-400 border-teal-500/20';
                            return 'bg-blue-500/10 text-blue-400 border-blue-500/20';
                          };
                          return (
                            <span 
                              key={ts.skill} 
                              className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${getSkillStyle(ts.numericLevel)}`}
                            >
                              {ts.skill} • {ts.proficiency}
                            </span>
                          );
                        })}
                      </div>
                    ) : (
                      <span className="text-xs text-zinc-600 italic">No skills possessed by team members yet.</span>
                    )}
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-zinc-800/50 space-y-4">
                  <div>
                    <p className="text-[10px] text-zinc-500 uppercase font-bold tracking-wider mb-2">Project Assignments</p>
                    <div className="flex gap-1.5 flex-wrap">
                      {team.project ? (
                        <span key={team.project._id || team.project} className="px-2.5 py-0.5 bg-indigo-500/15 text-indigo-400 text-[10px] font-semibold rounded border border-indigo-500/20 flex items-center gap-1.5 shadow-sm">
                          <Briefcase className="w-3.5 h-3.5" /> {team.project.name || 'Project Details'}
                        </span>
                      ) : team.projects?.length ? team.projects.map(p => (
                        <span key={p} className="px-2.5 py-0.5 bg-blue-500/10 text-blue-400 text-[10px] font-semibold rounded border border-blue-500/20 flex items-center gap-1">
                          <FolderGit className="w-3 h-3" /> {p}
                        </span>
                      )) : <span className="text-xs text-zinc-650 italic">No active projects</span>}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Team Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-300">
          <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 w-full max-w-lg shadow-2xl relative max-h-[90vh] overflow-y-auto">
            {/* Close button */}
            <button
              onClick={() => setShowModal(false)}
              className="absolute right-5 top-5 p-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white rounded-full transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <h2 className="text-2xl font-extrabold text-white mb-5 tracking-tight">
              {editingTeam ? 'Edit Team Details' : 'Create New Team'}
            </h2>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-1">TEAM NAME</label>
                <input 
                  required 
                  type="text" 
                  value={teamName} 
                  onChange={e => setTeamName(e.target.value)} 
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500 placeholder:text-zinc-600" 
                  placeholder="e.g. Cloud Engineers" 
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-1">DESCRIPTION</label>
                <textarea 
                  value={teamDesc} 
                  onChange={e => setTeamDesc(e.target.value)} 
                  rows={2}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500 placeholder:text-zinc-650 resize-none" 
                  placeholder="What is the purpose of this team?"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-1">ASSOCIATED PROJECT</label>
                <select
                  value={selectedProjectId}
                  onChange={e => setSelectedProjectId(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500 cursor-pointer"
                >
                  <option value="">-- No Project Assigned --</option>
                  {projects.map(proj => (
                    <option key={proj._id} value={proj._id}>
                      {proj.name} (Size: {proj.teamSizeRequired})
                    </option>
                  ))}
                </select>
              </div>

              {/* Assign Members List */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-zinc-400">ASSIGN MEMBERS</label>
                
                {/* Search members bar */}
                <div className="relative">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                  <input
                    type="text"
                    value={memberSearch}
                    onChange={e => setMemberSearch(e.target.value)}
                    placeholder="Search employees to assign..."
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-lg py-1.5 pl-8 pr-3 text-xs text-white placeholder:text-zinc-600 focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-3 space-y-3.5 max-h-[220px] overflow-y-auto">
                  {filteredEmployees.length > 0 ? (() => {
                    const activeProject = projects.find(p => p._id === selectedProjectId);

                    const recommendedMatches = [];
                    const alternativeMatches = [];
                    const otherEmployees = [];

                    filteredEmployees.forEach(emp => {
                      const otherTeam = getOtherTeamOfEmployee(emp, editingTeam?._id);
                      const isAssignedToOther = !!otherTeam;
                      const projectMatches = getEmployeeProjectMatches(emp, activeProject);

                      if (activeProject && projectMatches) {
                        if (isAssignedToOther) {
                          alternativeMatches.push({ emp, projectMatches, otherTeam });
                        } else {
                          recommendedMatches.push({ emp, projectMatches });
                        }
                      } else {
                        otherEmployees.push({ emp, otherTeam });
                      }
                    });

                    return (
                      <div className="space-y-3.5">
                        {/* Section 1: Recommended Matches */}
                        {activeProject && recommendedMatches.length > 0 && (
                          <div className="space-y-2">
                            <p className="text-[9px] text-emerald-400 font-bold uppercase tracking-wider flex items-center gap-1.5">
                              <Star className="w-3.5 h-3.5 fill-emerald-400/20" /> Recommended Matches (Eligible & Available)
                            </p>
                            <div className="space-y-2.5 pl-0.5">
                              {recommendedMatches.map(({ emp, projectMatches }) => (
                                <label 
                                  key={emp._id} 
                                  className="flex flex-col gap-1 text-xs text-zinc-300 hover:text-white cursor-pointer select-none border-b border-zinc-900/40 pb-2"
                                >
                                  <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                      <input 
                                        type="checkbox" 
                                        checked={selectedMembers.includes(emp._id)}
                                        onChange={() => handleToggleMember(emp._id)}
                                        className="w-3.5 h-3.5 rounded border-zinc-805 text-indigo-650 focus:ring-0 focus:ring-offset-0 bg-zinc-900 cursor-pointer"
                                      />
                                      <div>
                                        <span className="font-semibold text-white">{emp.name}</span>
                                        <span className="text-[10px] text-zinc-550 ml-1.5">• {emp.role || 'Member'}</span>
                                      </div>
                                    </div>
                                    <span className="text-[10px] text-zinc-500 uppercase tracking-wider">{emp.department || 'Dept'}</span>
                                  </div>
                                  <div className="flex flex-wrap gap-1 pl-5.5">
                                    {projectMatches.map(m => (
                                      <span key={m.skill} className="px-2 py-0.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded text-[9px] font-semibold">
                                        Matches {m.skill} ({m.empProf})
                                      </span>
                                    ))}
                                  </div>
                                </label>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Section 2: Alternative Matches */}
                        {activeProject && alternativeMatches.length > 0 && (
                          <div className="space-y-2 pt-2 border-t border-zinc-800/40">
                            <p className="text-[9px] text-amber-500 font-bold uppercase tracking-wider">
                              ⚠️ Alternative Matches (In Other Teams)
                            </p>
                            <div className="space-y-2.5 pl-0.5 opacity-75">
                              {alternativeMatches.map(({ emp, projectMatches, otherTeam }) => {
                                const otherTeamName = otherTeam ? (otherTeam.name || (teams.find(t => t._id === (otherTeam._id || otherTeam))?.name) || 'Another Team') : '';
                                return (
                                  <div 
                                    key={emp._id} 
                                    className="flex flex-col gap-1 text-xs text-zinc-550 border-b border-zinc-900/40 pb-2"
                                  >
                                    <div className="flex items-center justify-between">
                                      <div className="flex items-center gap-2">
                                        <input 
                                          type="checkbox" 
                                          checked={selectedMembers.includes(emp._id)}
                                          disabled={true}
                                          className="w-3.5 h-3.5 rounded border-zinc-850 text-indigo-900/30 bg-zinc-950 opacity-40 cursor-not-allowed"
                                        />
                                        <div>
                                          <span className="font-semibold text-zinc-400">{emp.name}</span>
                                          <span className="text-[10px] text-zinc-550 ml-1.5">• {emp.role || 'Member'}</span>
                                          <span className="text-[9px] text-amber-500/90 font-medium ml-2 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20">
                                            In: {otherTeamName}
                                          </span>
                                        </div>
                                      </div>
                                      <span className="text-[10px] text-zinc-550 uppercase tracking-wider">{emp.department || 'Dept'}</span>
                                    </div>
                                    <div className="flex flex-wrap gap-1 pl-5.5">
                                      {projectMatches.map(m => (
                                        <span key={m.skill} className="px-2 py-0.5 bg-amber-500/10 text-amber-400 border border-amber-500/20 rounded text-[9px] font-semibold">
                                          Skilled: {m.skill} ({m.empProf})
                                        </span>
                                      ))}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {/* Section 3: Others */}
                        <div className="space-y-2 pt-2 border-t border-zinc-800/40">
                          <p className="text-[9px] text-zinc-555 font-bold uppercase tracking-wider">
                            {activeProject ? 'Other Candidates' : 'All Eligible Employees'}
                          </p>
                          <div className="space-y-2.5 pl-0.5">
                            {otherEmployees.map(({ emp, otherTeam }) => {
                              const isAssignedToOther = !!otherTeam;
                              const otherTeamName = otherTeam ? (otherTeam.name || (teams.find(t => t._id === (otherTeam._id || otherTeam))?.name) || 'Another Team') : '';
                              return (
                                <label 
                                  key={emp._id} 
                                  className={`flex items-center justify-between text-xs select-none border-b border-zinc-900/40 pb-2 ${
                                    isAssignedToOther 
                                      ? 'text-zinc-500/80 cursor-not-allowed opacity-60' 
                                      : 'text-zinc-300 hover:text-white cursor-pointer'
                                  }`}
                                >
                                  <div className="flex items-center gap-2">
                                    <input 
                                      type="checkbox" 
                                      checked={selectedMembers.includes(emp._id)}
                                      onChange={() => !isAssignedToOther && handleToggleMember(emp._id)}
                                      disabled={isAssignedToOther}
                                      className={`w-3.5 h-3.5 rounded border-zinc-805 text-indigo-650 focus:ring-0 focus:ring-offset-0 bg-zinc-900 ${
                                        isAssignedToOther ? 'cursor-not-allowed opacity-40' : 'cursor-pointer'
                                      }`}
                                    />
                                    <div>
                                      <span className="font-semibold">{emp.name}</span>
                                      <span className="text-[10px] text-zinc-555 ml-1.5">• {emp.role || 'Member'}</span>
                                      {isAssignedToOther && (
                                        <span className="text-[9px] text-amber-500/90 font-medium ml-2 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20">
                                          In: {otherTeamName}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                  <span className="text-[10px] text-zinc-555 uppercase tracking-wider">{emp.department || 'Dept'}</span>
                                </label>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    );
                  })() : (
                    <p className="text-[11px] text-zinc-650 text-center italic py-2">No employees match your search.</p>
                  )}
                </div>
                <div className="text-[10px] text-zinc-500 font-medium">
                  Selected: <span className="text-indigo-400 font-bold">{selectedMembers.length}</span> members
                </div>
              </div>

              {/* Team Leader dropdown */}
              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-1">TEAM LEADER</label>
                <select
                  value={teamLeader}
                  onChange={e => setTeamLeader(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500 cursor-pointer"
                >
                  <option value="">-- No Leader Assigned --</option>
                  {selectedMembers.map(memberId => {
                    const member = employees.find(emp => emp._id === memberId);
                    if (!member) return null;
                    const expLevel = member.experienceLevel || 'Mid-Level';
                    const isJunior = expLevel === 'Junior';
                    const isRecommended = memberId === recommendedLeaderId;
                    
                    return (
                      <option key={memberId} value={memberId} disabled={isJunior}>
                        {member.name} ({member.role || 'Member'}){isJunior ? ' - [Junior - Ineligible]' : isRecommended ? ' - (Recommended)' : ''}
                      </option>
                    );
                  })}
                </select>

                {/* Recommendation Banner */}
                {(() => {
                  if (selectedMembers.length === 0) return null;
                  
                  if (recommendedLeader) {
                    const isCurrentLeader = teamLeader === recommendedLeader._id;
                    return (
                      <div className="mt-2 p-2.5 bg-indigo-500/10 border border-indigo-500/20 rounded-lg flex items-center justify-between gap-2 text-[11px]">
                        <div className="flex items-center gap-1.5 text-zinc-350">
                          <Crown className="w-3.5 h-3.5 text-amber-400 fill-amber-400/20 flex-shrink-0" />
                          <span>
                            Recommended Lead: <strong className="text-white">{recommendedLeader.name}</strong> ({recommendedLeader.experienceLevel || 'Mid-Level'})
                          </span>
                        </div>
                        {!isCurrentLeader && (
                          <button
                            type="button"
                            onClick={() => setTeamLeader(recommendedLeader._id)}
                            className="px-2 py-1 bg-indigo-600 hover:bg-indigo-550 text-white rounded text-[10px] font-bold transition-all active:scale-[0.98] cursor-pointer"
                          >
                            Assign as Lead
                          </button>
                        )}
                        {isCurrentLeader && (
                          <span className="text-emerald-400 font-semibold flex items-center gap-0.5 text-[10px]">
                            Assigned ✓
                          </span>
                        )}
                      </div>
                    );
                  } else {
                    return (
                      <div className="mt-2 p-2.5 bg-red-500/10 border border-red-500/25 rounded-lg text-[11px] text-red-400 flex items-center gap-1.5">
                        <ShieldAlert className="w-4 h-4 flex-shrink-0" />
                        <span>Juniors cannot lead. Please assign at least one experienced team member.</span>
                      </div>
                    );
                  }
                })()}
              </div>

              {/* Action buttons */}
              <div className="flex gap-3 pt-3">
                <button 
                  type="button" 
                  onClick={() => setShowModal(false)} 
                  className="flex-1 px-4 py-2.5 bg-zinc-800 hover:bg-zinc-700 text-white rounded-xl text-xs font-semibold transition-colors"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="flex-1 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold transition-colors shadow-lg shadow-indigo-500/20"
                >
                  {editingTeam ? 'Save Changes' : 'Create Team'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
