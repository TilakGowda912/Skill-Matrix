import React, { useState, useEffect, useRef } from 'react';
import { useStore } from '../store';
import { Briefcase, Plus, Search, Pencil, Trash2, X, FolderGit, Users, AlertTriangle } from 'lucide-react';
import axios from 'axios';

export default function Projects() {
  const projects = useStore(s => s.projects);
  const employees = useStore(s => s.employees);
  const fetchAll = useStore(s => s.fetchAll);

  // Search filter
  const [search, setSearch] = useState('');

  // Modal States
  const [showModal, setShowModal] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  
  // Form Fields
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [teamSizeRequired, setTeamSizeRequired] = useState(1);
  
  // Skills Inventory tag builder
  const [skillsList, setSkillsList] = useState([]);
  const [skillInputName, setSkillInputName] = useState('');
  const [skillInputProf, setSkillInputProf] = useState('Beginner');

  // Suggestion & talent gap check states
  const [showSkillDropdown, setShowSkillDropdown] = useState(false);
  const suggestionContainerRef = useRef(null);

  // Extract unique organization skills dynamically
  const uniqueOrgSkills = React.useMemo(() => {
    const skills = new Set();
    employees.forEach(e => {
      if (e.skills) {
        e.skills.forEach(s => {
          if (s.skill) skills.add(s.skill);
        });
      }
    });
    return Array.from(skills).sort();
  }, [employees]);

  // Click outside to close dropdown
  useEffect(() => {
    function handleClickOutside(event) {
      if (suggestionContainerRef.current && !suggestionContainerRef.current.contains(event.target)) {
        setShowSkillDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSelectSuggestion = (skillName) => {
    setSkillInputName(skillName);
    setShowSkillDropdown(false);
  };

  const filteredSuggestions = uniqueOrgSkills.filter(skill => 
    skill.toLowerCase().includes(skillInputName.toLowerCase()) &&
    !skillsList.some(s => s.skill.toLowerCase() === skill.toLowerCase())
  );

  const skillInOrg = uniqueOrgSkills.some(s => s.toLowerCase() === skillInputName.trim().toLowerCase());
  const isNewSkill = skillInputName.trim().length > 0 && !skillInOrg;

  // Add new skill to tag checklist
  const handleAddSkillTag = () => {
    if (!skillInputName.trim()) return;

    const exists = skillsList.some(s => s.skill.toLowerCase() === skillInputName.trim().toLowerCase());
    if (exists) {
      alert('This skill requirement has already been added.');
      return;
    }

    setSkillsList([...skillsList, { skill: skillInputName.trim(), proficiency: skillInputProf }]);
    setSkillInputName('');
    setSkillInputProf('Beginner');
  };

  const handleRemoveSkillTag = (index) => {
    setSkillsList(skillsList.filter((_, idx) => idx !== index));
  };

  const handleCreateOpen = () => {
    setEditingProject(null);
    setName('');
    setDescription('');
    setTeamSizeRequired(1);
    setSkillsList([]);
    setShowModal(true);
  };

  const handleEditOpen = (proj) => {
    setEditingProject(proj);
    setName(proj.name);
    setDescription(proj.description || '');
    setTeamSizeRequired(proj.teamSizeRequired || 1);
    setSkillsList(proj.requiredSkills || []);
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this project? All associated team assignments will be cleared.')) return;
    try {
      await axios.delete(`http://localhost:3000/api/projects/${id}`);
      await fetchAll();
    } catch (err) {
      alert('Failed to delete project');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      alert('Please enter a project name');
      return;
    }

    const body = {
      name: name.trim(),
      description: description.trim(),
      teamSizeRequired: Number(teamSizeRequired),
      requiredSkills: skillsList
    };

    try {
      if (editingProject) {
        await axios.put(`http://localhost:3000/api/projects/${editingProject._id}`, body);
      } else {
        await axios.post('http://localhost:3000/api/projects', body);
      }
      await fetchAll();
      setShowModal(false);
    } catch (err) {
      alert('Failed to save project');
    }
  };

  const filtered = projects.filter(p => 
    p.name.toLowerCase().includes(search.toLowerCase()) || 
    (p.description && p.description.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Project Inventory</h1>
          <p className="text-zinc-400 mt-1">Define requirements, scope, and target expertise for your projects.</p>
        </div>
        <button 
          onClick={handleCreateOpen}
          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-sm font-medium flex items-center gap-2 shadow-lg shadow-indigo-500/20 active:scale-[0.98] transition-all cursor-pointer"
        >
          <Plus className="w-4 h-4"/> Define Project
        </button>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500" />
        <input 
          type="text" 
          placeholder="Search projects by name or scope..." 
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="w-full bg-zinc-900/50 border border-zinc-800 rounded-xl py-3 pl-10 pr-4 text-white placeholder:text-zinc-600 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all"
        />
      </div>

      {/* Grid of Projects */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-12 border border-zinc-800 border-dashed rounded-2xl bg-zinc-900/20">
           <Briefcase className="w-12 h-12 text-zinc-650 mb-4" />
           <h3 className="text-lg font-bold text-zinc-300">No Projects Found</h3>
           <p className="text-zinc-500 text-sm mt-1 mb-4">Define a project to start matching talented workforce candidates.</p>
           <button 
             onClick={handleCreateOpen}
             className="px-4 py-2 bg-zinc-850 hover:bg-zinc-800 text-white border border-zinc-700 rounded-lg text-sm font-medium active:scale-[0.98] transition-all cursor-pointer"
           >
             Define First Project
           </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map(proj => (
            <div key={proj._id} className="bg-zinc-900/40 border border-zinc-800/80 rounded-2xl p-6 hover:border-zinc-700 transition-colors flex flex-col justify-between group">
              <div>
                <div className="flex justify-between items-start mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-indigo-600/10 text-indigo-400 border border-indigo-500/20 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-500/5">
                      <FolderGit className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-white tracking-tight">{proj.name}</h3>
                      <p className="text-[10px] text-zinc-550 flex items-center gap-1 mt-0.5"><Users className="w-3.5 h-3.5" /> Target Team Size: {proj.teamSizeRequired}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button 
                      onClick={() => handleEditOpen(proj)}
                      className="p-1.5 bg-zinc-850 hover:bg-zinc-800 text-zinc-400 hover:text-indigo-400 border border-zinc-805 rounded-lg transition-colors cursor-pointer"
                      title="Edit Project"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button 
                      onClick={() => handleDelete(proj._id)}
                      className="p-1.5 bg-zinc-850 hover:bg-zinc-800 text-zinc-400 hover:text-red-400 border border-zinc-805 rounded-lg transition-colors cursor-pointer"
                      title="Delete Project"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <p className="text-xs text-zinc-450 mt-1 mb-5 line-clamp-3 leading-relaxed">{proj.description || 'No description scope provided.'}</p>

                {/* Required Skills inventory */}
                <div className="pt-4 border-t border-zinc-800/60">
                  <p className="text-[9px] text-zinc-500 uppercase font-bold tracking-wider mb-2.5">Required Skills Profiles</p>
                  {proj.requiredSkills && proj.requiredSkills.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {proj.requiredSkills.map(s => {
                        const tagInOrg = uniqueOrgSkills.some(orgSkill => orgSkill.toLowerCase() === s.skill.toLowerCase());
                        const getStyle = (lvl) => {
                          if (!tagInOrg) return 'bg-red-500/10 text-red-400 border-red-500/20';
                          if (lvl === 'Expert') return 'bg-purple-500/10 text-purple-400 border-purple-500/20';
                          if (lvl === 'Advanced') return 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20';
                          if (lvl === 'Intermediate') return 'bg-teal-500/10 text-teal-400 border-teal-500/20';
                          return 'bg-blue-500/10 text-blue-400 border-blue-500/20';
                        };
                        return (
                          <span 
                            key={s.skill} 
                            className={`px-2 py-0.5 rounded text-[9px] font-semibold border flex items-center gap-1 ${getStyle(s.proficiency)}`}
                          >
                            {!tagInOrg && <AlertTriangle className="w-2.5 h-2.5 text-red-400 shrink-0" />}
                            {s.skill} • {s.proficiency}
                          </span>
                        );
                      })}
                    </div>
                  ) : (
                    <span className="text-[10px] text-zinc-600 italic">No skill requirements specified.</span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Project Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-300">
          <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 w-full max-w-md shadow-2xl relative max-h-[90vh] overflow-y-auto">
            {/* Close button */}
            <button
              onClick={() => setShowModal(false)}
              className="absolute right-5 top-5 p-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white rounded-full transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <h2 className="text-xl font-extrabold text-white mb-5 tracking-tight">
              {editingProject ? 'Modify Project Scope' : 'Define New Project'}
            </h2>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-1">PROJECT NAME</label>
                <input 
                  required 
                  type="text" 
                  value={name} 
                  onChange={e => setName(e.target.value)} 
                  className="w-full bg-zinc-950 border border-zinc-805 rounded-lg px-3 py-2.5 text-xs text-white focus:outline-none focus:border-indigo-500 placeholder:text-zinc-650" 
                  placeholder="e.g. Portal Migration" 
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-1">DESCRIPTION</label>
                <textarea 
                  value={description} 
                  onChange={e => setDescription(e.target.value)} 
                  rows={3}
                  className="w-full bg-zinc-950 border border-zinc-850 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500 placeholder:text-zinc-650 resize-none" 
                  placeholder="Summarize target deliverables and parameters..."
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-1">REQUIRED TEAM SIZE</label>
                <input 
                  required 
                  type="number" 
                  min={1}
                  value={teamSizeRequired} 
                  onChange={e => setTeamSizeRequired(e.target.value)} 
                  className="w-full bg-zinc-950 border border-zinc-805 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500" 
                />
              </div>
              {/* Dynamic tag builder for required skills */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-zinc-400 mb-1.5">REQUIRED SKILLS PROFILE</label>
                <div className="relative" ref={suggestionContainerRef}>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <input
                        type="text"
                        value={skillInputName}
                        onChange={e => {
                          setSkillInputName(e.target.value);
                          setShowSkillDropdown(true);
                        }}
                        onFocus={() => setShowSkillDropdown(true)}
                        placeholder="Search or add skill (e.g. React)"
                        className={`w-full bg-zinc-950 border rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500 placeholder:text-zinc-650 transition-colors ${
                          isNewSkill ? 'border-red-500/50 text-red-400' : 'border-zinc-805'
                        }`}
                        onKeyDown={e => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddSkillTag();
                          }
                        }}
                      />
                    </div>
                    <select
                      value={skillInputProf}
                      onChange={e => setSkillInputProf(e.target.value)}
                      className="bg-zinc-950 border border-zinc-850 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500 cursor-pointer"
                    >
                      <option value="Beginner">Beginner</option>
                      <option value="Intermediate">Intermediate</option>
                      <option value="Advanced">Advanced</option>
                      <option value="Expert">Expert</option>
                    </select>
                    <button 
                      type="button" 
                      onClick={handleAddSkillTag}
                      className="px-3 bg-zinc-800 hover:bg-zinc-700 text-white rounded-lg text-xs font-bold border border-zinc-750 transition-colors cursor-pointer"
                    >
                      Add
                    </button>
                  </div>

                  {/* Suggestion Dropdown */}
                  {showSkillDropdown && skillInputName.trim().length > 0 && filteredSuggestions.length > 0 && (
                    <div className="absolute z-30 left-0 right-0 mt-1 max-h-40 overflow-y-auto bg-zinc-950 border border-zinc-800 rounded-lg shadow-xl">
                      {filteredSuggestions.map(skill => (
                        <button
                          key={skill}
                          type="button"
                          onClick={() => handleSelectSuggestion(skill)}
                          className="w-full text-left px-3 py-2 text-xs text-zinc-300 hover:bg-zinc-900 hover:text-white transition-colors"
                        >
                          {skill}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Warning message for talent gap */}
                {isNewSkill && (
                  <p className="text-[10px] text-red-450 flex items-center gap-1 animate-in fade-in duration-200 mt-0.5 select-none">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    No employee in the organization directory currently has this skill.
                  </p>
                )}

                {/* List of dynamic skill requirement tags */}
                <div className="flex flex-wrap gap-1.5 pt-1.5 max-h-[100px] overflow-y-auto pr-1">
                  {skillsList.map((s, idx) => {
                    const tagInOrg = uniqueOrgSkills.some(orgSkill => orgSkill.toLowerCase() === s.skill.toLowerCase());
                    const getStyle = (lvl) => {
                      if (!tagInOrg) {
                        return 'bg-red-500/10 text-red-400 border-red-500/30';
                      }
                      if (lvl === 'Expert') return 'bg-purple-500/10 text-purple-400 border-purple-500/20';
                      if (lvl === 'Advanced') return 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20';
                      if (lvl === 'Intermediate') return 'bg-teal-500/10 text-teal-400 border-teal-500/20';
                      return 'bg-blue-500/10 text-blue-400 border-blue-500/20';
                    };
                    return (
                      <span 
                        key={s.skill} 
                        className={`pl-2 pr-1.5 py-0.5 rounded text-[10px] font-semibold border flex items-center gap-1 ${getStyle(s.proficiency)}`}
                      >
                        {!tagInOrg && <AlertTriangle className="w-3 h-3 text-red-400 shrink-0" />}
                        {s.skill} • {s.proficiency}
                        <button 
                          type="button" 
                          onClick={() => handleRemoveSkillTag(idx)} 
                          className="hover:text-red-400 transition-colors p-0.5 cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    );
                  })}
                  {skillsList.length === 0 && (
                    <span className="text-[10px] text-zinc-650 italic">Add at least one core required skill.</span>
                  )}
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex gap-3 pt-3">
                <button 
                  type="button" 
                  onClick={() => setShowModal(false)} 
                  className="flex-1 px-4 py-2.5 bg-zinc-850 hover:bg-zinc-800 text-white rounded-xl text-xs font-semibold border border-zinc-800 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="flex-1 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold transition-colors shadow-lg shadow-indigo-500/20 cursor-pointer"
                >
                  {editingProject ? 'Save Scope' : 'Define Project'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
