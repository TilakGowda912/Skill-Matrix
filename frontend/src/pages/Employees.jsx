import React, { useState, useRef, useEffect } from 'react';
import { useStore } from '../store';
import { Search, Plus, UploadCloud, Loader2, X, Briefcase, Calendar, Award, Users, Pencil, Trash2, Check, SlidersHorizontal } from 'lucide-react';
import axios from 'axios';
import { useSearchParams } from 'react-router-dom';

const experienceStyles = {
  'Junior': {
    bg: 'bg-blue-50/60 dark:bg-blue-500/[0.03]',
    border: 'border-blue-200/60 dark:border-blue-500/10',
    hoverBorder: 'hover:border-blue-400 dark:hover:border-blue-500/25',
    badge: 'bg-blue-100/80 text-blue-800 border-blue-200/80 dark:bg-blue-500/10 dark:text-blue-400 dark:border-blue-500/20',
    text: 'text-blue-800 dark:text-blue-400'
  },
  'Mid-Level': {
    bg: 'bg-teal-50/60 dark:bg-teal-500/[0.03]',
    border: 'border-teal-200/60 dark:border-teal-500/10',
    hoverBorder: 'hover:border-teal-400 dark:hover:border-teal-500/25',
    badge: 'bg-teal-100/80 text-teal-800 border-teal-200/80 dark:bg-teal-500/10 dark:text-teal-400 dark:border-teal-500/20',
    text: 'text-teal-800 dark:text-teal-400'
  },
  'Senior': {
    bg: 'bg-indigo-50/60 dark:bg-indigo-500/[0.03]',
    border: 'border-indigo-200/60 dark:border-indigo-500/10',
    hoverBorder: 'hover:border-indigo-400 dark:hover:border-indigo-500/25',
    badge: 'bg-indigo-100/80 text-indigo-800 border-indigo-200/80 dark:bg-indigo-500/10 dark:text-indigo-400 dark:border-indigo-500/20',
    text: 'text-indigo-800 dark:text-indigo-400'
  },
  'Lead': {
    bg: 'bg-amber-50/60 dark:bg-amber-500/[0.03]',
    border: 'border-amber-200/60 dark:border-amber-500/10',
    hoverBorder: 'hover:border-amber-400 dark:hover:border-amber-500/25',
    badge: 'bg-amber-100/80 text-amber-800 border-amber-200/80 dark:bg-amber-500/10 dark:text-amber-500 dark:border-amber-500/20',
    text: 'text-amber-800 dark:text-amber-500'
  },
  'Expert': {
    bg: 'bg-purple-50/60 dark:bg-purple-500/[0.03]',
    border: 'border-purple-200/60 dark:border-purple-500/10',
    hoverBorder: 'hover:border-purple-400 dark:hover:border-purple-500/25',
    badge: 'bg-purple-100/80 text-purple-800 border-purple-200/80 dark:bg-purple-500/10 dark:text-purple-400 dark:border-purple-500/20',
    text: 'text-purple-800 dark:text-purple-400'
  }
};

const getExperienceStyle = (level) => {
  const norm = (level === 'Mid' || level === 'Mid-Level') ? 'Mid-Level' : level;
  return experienceStyles[norm] || experienceStyles['Mid-Level'];
};

export default function Employees() {
  const employees = useStore(s => s.employees);
  const fetchAll = useStore(s => s.fetchAll);
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState('');

  // Advanced filters state
  const [selectedSkills, setSelectedSkills] = useState([]);
  const [selectedDepartments, setSelectedDepartments] = useState([]);
  const [selectedExperiences, setSelectedExperiences] = useState([]);
  const [skillMatchMode, setSkillMatchMode] = useState('all'); // 'all' or 'any'
  const [showFiltersPanel, setShowFiltersPanel] = useState(false);
  const [skillSearchInput, setSkillSearchInput] = useState('');
  const [showSkillDropdown, setShowSkillDropdown] = useState(false);
  const skillDropdownRef = useRef(null);

  // Dynamically extract unique departments and skills from all employees
  const uniqueDepartments = React.useMemo(() => {
    return Array.from(new Set(employees.map(e => e.department).filter(Boolean))).sort();
  }, [employees]);

  const uniqueSkills = React.useMemo(() => {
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

  // Handle clicks outside of the skill dropdown to close it
  useEffect(() => {
    function handleClickOutside(event) {
      if (skillDropdownRef.current && !skillDropdownRef.current.contains(event.target)) {
        setShowSkillDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [skillDropdownRef]);

  useEffect(() => {
    const searchId = searchParams.get('id');
    const searchVal = searchParams.get('search');
    if (searchId && employees.length > 0) {
      const emp = employees.find(e => e._id === searchId || e.empId === searchId);
      if (emp) {
        setSelectedEmp(emp);
        setSearchParams({}, { replace: true });
      }
    } else if (searchVal) {
      setSearch(searchVal);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, employees, setSearchParams]);

  const [loading, setLoading] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedEmp, setSelectedEmp] = useState(null);
  const [showAddSkillForm, setShowAddSkillForm] = useState(false);
  const [newSkillName, setNewSkillName] = useState('');
  const [newSkillProficiency, setNewSkillProficiency] = useState('Beginner');

  // Success toast state
  const [toastMessage, setToastMessage] = useState('');

  useEffect(() => {
    if (toastMessage) {
      const timer = setTimeout(() => {
        setToastMessage('');
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [toastMessage]);
  const [isEditingInfo, setIsEditingInfo] = useState(false);
  const [editName, setEditName] = useState('');
  const [editRole, setEditRole] = useState('');
  const [editDepartment, setEditDepartment] = useState('');
  const [editExpLevel, setEditExpLevel] = useState('');
  const [skillsList, setSkillsList] = useState([]);
  const [skillInputName, setSkillInputName] = useState('');
  const [skillInputProf, setSkillInputProf] = useState('Beginner');
  const [editingSkillId, setEditingSkillId] = useState(null);
  const [editSkillProf, setEditSkillProf] = useState('');
  const [formData, setFormData] = useState({ name: '', empId: '', role: '', department: '', experienceLevel: 'Mid-Level', skills: '' });
  const fileRef = useRef(null);

  const handleToggleAvailability = async (emp) => {
    const newStatus = emp.availabilityStatus === 'Available' ? 'Unavailable' : 'Available';
    try {
      await axios.put(`http://localhost:3000/api/employees/${emp._id}`, { availabilityStatus: newStatus });
      await fetchAll();
    } catch (err) {
      alert('Failed to update availability');
    }
  };

  const handleSaveSkill = async () => {
    if (!newSkillName.trim()) {
      alert('Please enter a skill name');
      return;
    }

    const exists = selectedEmp.skills.some(s => s.skill.toLowerCase() === newSkillName.trim().toLowerCase());
    if (exists) {
      alert('This skill already exists for this employee.');
      return;
    }

    const updatedSkills = [
      ...selectedEmp.skills.map(s => ({ skill: s.skill, proficiency: s.proficiency })),
      { skill: newSkillName.trim(), proficiency: newSkillProficiency }
    ];

    try {
      const res = await axios.put(`http://localhost:3000/api/employees/${selectedEmp._id}`, { skills: updatedSkills });
      setSelectedEmp(res.data);
      await fetchAll();
      setShowAddSkillForm(false);
      setNewSkillName('');
      setNewSkillProficiency('Beginner');
    } catch (err) {
      alert('Failed to add skill');
    }
  };

  const startEditingInfo = () => {
    setEditName(selectedEmp.name);
    setEditRole(selectedEmp.role === 'Unknown' ? '' : selectedEmp.role);
    setEditDepartment(selectedEmp.department === 'General' ? '' : selectedEmp.department);
    setEditExpLevel(selectedEmp.experienceLevel || 'Mid-Level');
    setIsEditingInfo(false); // Reset to ensure toggle is clean
    setIsEditingInfo(true);
  };

  const handleSaveInfo = async () => {
    if (!editName.trim()) {
      alert('Please enter a name');
      return;
    }
    try {
      const res = await axios.put(`http://localhost:3000/api/employees/${selectedEmp._id}`, {
        name: editName.trim(),
        role: editRole.trim() || 'Unknown',
        department: editDepartment.trim() || 'General',
        experienceLevel: editExpLevel
      });
      setSelectedEmp(res.data);
      await fetchAll();
      setIsEditingInfo(false);
    } catch (err) {
      alert('Failed to update employee info');
    }
  };

  const startEditingSkill = (s) => {
    setEditingSkillId(s._id);
    setEditSkillProf(s.proficiency);
  };

  const handleUpdateSkillProf = async (skillId) => {
    const updatedSkills = selectedEmp.skills.map(s => {
      if (s._id === skillId) {
        return { skill: s.skill, proficiency: editSkillProf };
      }
      return { skill: s.skill, proficiency: s.proficiency };
    });

    try {
      const res = await axios.put(`http://localhost:3000/api/employees/${selectedEmp._id}`, { skills: updatedSkills });
      setSelectedEmp(res.data);
      await fetchAll();
      setEditingSkillId(null);
    } catch (err) {
      alert('Failed to update skill proficiency');
    }
  };

  const handleDeleteSkill = async (skillId) => {
    if (!confirm('Are you sure you want to remove this skill?')) return;
    const updatedSkills = selectedEmp.skills
      .filter(s => s._id !== skillId)
      .map(s => ({ skill: s.skill, proficiency: s.proficiency }));

    try {
      const res = await axios.put(`http://localhost:3000/api/employees/${selectedEmp._id}`, { skills: updatedSkills });
      setSelectedEmp(res.data);
      await fetchAll();
    } catch (err) {
      alert('Failed to remove skill');
    }
  };

  const handleDeleteEmployee = async (empId) => {
    if (!confirm('Are you sure you want to permanently delete this employee? This will remove all their details from the database.')) return;
    try {
      await axios.delete(`http://localhost:3000/api/employees/${empId}`);
      setSelectedEmp(null);
      await fetchAll();
    } catch (err) {
      alert('Failed to delete employee');
    }
  };

  const filtered = employees.filter(emp => {
    // Search text match (Name or Role)
    const matchesSearch = 
      emp.name.toLowerCase().includes(search.toLowerCase()) || 
      emp.role.toLowerCase().includes(search.toLowerCase());
    if (!matchesSearch) return false;

    // Department filter
    if (selectedDepartments.length > 0) {
      if (!selectedDepartments.includes(emp.department)) return false;
    }

    // Experience level filter
    if (selectedExperiences.length > 0) {
      const empExp = emp.experienceLevel || 'Mid-Level';
      const normalizedEmpExp = (empExp.toLowerCase() === 'mid' || empExp.toLowerCase() === 'mid-level') ? 'Mid-Level' : empExp;
      const matchesExp = selectedExperiences.some(sel => {
        const selNorm = (sel.toLowerCase() === 'mid' || sel.toLowerCase() === 'mid-level') ? 'Mid-Level' : sel;
        return selNorm.toLowerCase() === normalizedEmpExp.toLowerCase();
      });
      if (!matchesExp) return false;
    }

    // Skills filter
    if (selectedSkills.length > 0) {
      if (!emp.skills || emp.skills.length === 0) return false;
      const empSkills = emp.skills.map(s => s.skill.toLowerCase());
      if (skillMatchMode === 'all') {
        const hasAll = selectedSkills.every(s => empSkills.includes(s.toLowerCase()));
        if (!hasAll) return false;
      } else {
        const hasAny = selectedSkills.some(s => empSkills.includes(s.toLowerCase()));
        if (!hasAny) return false;
      }
    }

    return true;
  });

  const handleUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setLoading(true);
    const formData = new FormData();
    formData.append('file', file);
    try {
      const res = await axios.post('http://localhost:3000/api/upload', formData);
      await fetchAll();
      if (res.data.count === 0) {
        alert("Import completed, but 0 employees were imported/updated. Please ensure that your CSV column headers match the accepted format (e.g., 'Employee Name', 'Role', 'Skill').");
      } else {
        alert(`Import successful! ${res.data.count} employees successfully imported/updated.`);
      }
    } catch (err) {
      const errMsg = err.response?.data?.error || err.message || 'Upload failed';
      alert(`Upload failed: ${errMsg}`);
    } finally {
      setLoading(false);
      if(fileRef.current) fileRef.current.value = '';
    }
  };

  const handleAddSkillTag = () => {
    if (!skillInputName.trim()) return;

    const exists = skillsList.some(s => s.skill.toLowerCase() === skillInputName.trim().toLowerCase());
    if (exists) {
      alert('This skill has already been added to the list.');
      return;
    }

    setSkillsList([...skillsList, { skill: skillInputName.trim(), proficiency: skillInputProf }]);
    setSkillInputName('');
    setSkillInputProf('Beginner');
  };

  const handleRemoveSkillTag = (index) => {
    setSkillsList(skillsList.filter((_, idx) => idx !== index));
  };

  const closeAddModal = () => {
    setShowAddModal(false);
    setFormData({ name: '', empId: '', role: '', department: '', experienceLevel: 'Mid-Level', skills: '' });
    setSkillsList([]);
    setSkillInputName('');
    setSkillInputProf('Beginner');
  };

  const handleAddSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.post('http://localhost:3000/api/employees', { 
        ...formData, 
        skills: skillsList, 
        teams: [] 
      });
      await fetchAll();
      closeAddModal();
      setToastMessage('Employee added successfully!');
    } catch (err) {
      const errMsg = err.response?.data?.error || 'Failed to add employee';
      alert(errMsg);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-white tracking-tight">Employee Directory</h1>
            <span className="px-2.5 py-0.5 rounded-full bg-zinc-800 border border-zinc-700 text-zinc-300 text-xs font-bold">
              {employees.length} Total
            </span>
          </div>
          <p className="text-zinc-400 mt-1 text-sm">
            {filtered.length !== employees.length 
              ? `Showing ${filtered.length} of ${employees.length} employees matching active filters.`
              : `Manage talent profiles and skill inventories.`
            }
          </p>
        </div>
        <div className="flex gap-3">
          <input type="file" ref={fileRef} accept=".csv" className="hidden" onChange={handleUpload} />
          <button onClick={() => fileRef.current?.click()} disabled={loading} className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-white rounded-lg border border-zinc-700 text-sm font-medium flex items-center gap-2">
            {loading ? <Loader2 className="w-4 h-4 animate-spin"/> : <UploadCloud className="w-4 h-4"/>} Import CSV
          </button>
          <button onClick={() => setShowAddModal(true)} className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-sm font-medium flex items-center gap-2 shadow-lg shadow-indigo-500/20">
            <Plus className="w-4 h-4"/> Add Employee
          </button>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500" />
          <input 
            type="text" 
            placeholder="Search by name or role..." 
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full bg-zinc-900/50 border border-zinc-800 rounded-xl py-3 pl-10 pr-4 text-white placeholder:text-zinc-600 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all"
          />
        </div>
        <button
          type="button"
          onClick={() => setShowFiltersPanel(!showFiltersPanel)}
          className={`px-4 py-3 rounded-xl border text-sm font-medium flex items-center justify-center gap-2 transition-all cursor-pointer ${
            showFiltersPanel || selectedSkills.length > 0 || selectedDepartments.length > 0 || selectedExperiences.length > 0
              ? 'bg-indigo-50 dark:bg-indigo-600/10 border-indigo-200 dark:border-indigo-500/40 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 dark:hover:bg-indigo-600/20'
              : 'bg-zinc-100 dark:bg-zinc-900/50 border-zinc-200 dark:border-zinc-800 text-zinc-650 dark:text-zinc-400 hover:border-zinc-300 dark:hover:border-zinc-700 hover:text-zinc-800 dark:hover:text-zinc-200'
          }`}
        >
          <SlidersHorizontal className="w-4 h-4" />
          Filters
          {(selectedSkills.length > 0 || selectedDepartments.length > 0 || selectedExperiences.length > 0) && (
            <span className="w-5 h-5 rounded-full bg-indigo-600 text-white-keep text-[10px] flex items-center justify-center font-bold">
              {selectedSkills.length + selectedDepartments.length + selectedExperiences.length}
            </span>
          )}
        </button>
      </div>

      {showFiltersPanel && (
        <div className="bg-zinc-900/60 border border-zinc-800 rounded-xl p-5 space-y-4 animate-in slide-in-from-top-2 duration-200">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Skill filter */}
            <div className="space-y-2" ref={skillDropdownRef}>
              <div className="flex justify-between items-center">
                <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">Skills</label>
                {selectedSkills.length > 1 && (
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-zinc-500 font-medium">Match:</span>
                    <button
                      type="button"
                      onClick={() => setSkillMatchMode(skillMatchMode === 'all' ? 'any' : 'all')}
                      className="px-2 py-0.5 bg-zinc-800 hover:bg-zinc-700 text-[10px] text-zinc-300 rounded font-bold border border-zinc-700 uppercase tracking-wider"
                    >
                      {skillMatchMode === 'all' ? 'All (AND)' : 'Any (OR)'}
                    </button>
                  </div>
                )}
              </div>
              <div className="relative">
                <input
                  type="text"
                  value={skillSearchInput}
                  onChange={e => {
                    setSkillSearchInput(e.target.value);
                    setShowSkillDropdown(true);
                  }}
                  onFocus={() => setShowSkillDropdown(true)}
                  placeholder="Search & add skills..."
                  className="w-full bg-zinc-950/80 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                  onKeyDown={e => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      if (skillSearchInput.trim()) {
                        const cleaned = skillSearchInput.trim();
                        const existingSkill = uniqueSkills.find(s => s.toLowerCase() === cleaned.toLowerCase()) || cleaned;
                        if (!selectedSkills.includes(existingSkill)) {
                          setSelectedSkills([...selectedSkills, existingSkill]);
                        }
                        setSkillSearchInput('');
                        setShowSkillDropdown(false);
                      }
                    }
                  }}
                />
                {showSkillDropdown && (
                  <div className="absolute z-20 left-0 right-0 mt-1 max-h-48 overflow-y-auto bg-zinc-950 border border-zinc-800 rounded-lg shadow-xl">
                    {uniqueSkills
                      .filter(skill => 
                        skill.toLowerCase().includes(skillSearchInput.toLowerCase()) &&
                        !selectedSkills.includes(skill)
                      )
                      .map(skill => (
                        <button
                          key={skill}
                          type="button"
                          onClick={() => {
                            setSelectedSkills([...selectedSkills, skill]);
                            setSkillSearchInput('');
                            setShowSkillDropdown(false);
                          }}
                          className="w-full text-left px-3 py-2 text-xs text-zinc-300 hover:bg-zinc-900 hover:text-white transition-colors"
                        >
                          {skill}
                        </button>
                      ))
                    }
                    {uniqueSkills.filter(skill => 
                      skill.toLowerCase().includes(skillSearchInput.toLowerCase()) &&
                      !selectedSkills.includes(skill)
                    ).length === 0 && (
                      <div className="px-3 py-2 text-xs text-zinc-500 italic">No matching skills</div>
                    )}
                  </div>
                )}
              </div>
              {/* Selected skills tags */}
              {selectedSkills.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {selectedSkills.map(skill => (
                    <span
                      key={skill}
                      className="px-2 py-0.5 bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 rounded-full text-[10px] font-semibold flex items-center gap-1"
                    >
                      {skill}
                      <button
                        type="button"
                        onClick={() => setSelectedSkills(selectedSkills.filter(s => s !== skill))}
                        className="text-zinc-500 hover:text-white font-bold text-xs"
                      >
                        &times;
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Department Filter */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider block">Departments</label>
              {uniqueDepartments.length > 0 ? (
                <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto p-0.5">
                  {uniqueDepartments.map(dept => {
                    const isSelected = selectedDepartments.includes(dept);
                    return (
                      <button
                        key={dept}
                        type="button"
                        onClick={() => {
                          if (isSelected) {
                            setSelectedDepartments(selectedDepartments.filter(d => d !== dept));
                          } else {
                            setSelectedDepartments([...selectedDepartments, dept]);
                          }
                        }}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all border ${
                          isSelected
                            ? 'bg-indigo-600 border-indigo-500 text-white-keep'
                            : 'bg-zinc-100 dark:bg-zinc-950/60 border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:border-zinc-300 dark:hover:border-zinc-700'
                        }`}
                      >
                        {dept}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-zinc-500 italic">No departments available</p>
              )}
            </div>

            {/* Experience Levels Filter */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider block">Experience Levels</label>
              <div className="flex flex-wrap gap-1.5">
                {['Junior', 'Mid-Level', 'Senior', 'Lead', 'Expert'].map(exp => {
                  const isSelected = selectedExperiences.includes(exp);
                  return (
                    <button
                      key={exp}
                      type="button"
                      onClick={() => {
                        if (isSelected) {
                          setSelectedExperiences(selectedExperiences.filter(e => e !== exp));
                        } else {
                          setSelectedExperiences([...selectedExperiences, exp]);
                        }
                      }}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all border ${
                        isSelected
                          ? 'bg-indigo-600 border-indigo-500 text-white-keep'
                          : 'bg-zinc-100 dark:bg-zinc-950/60 border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:border-zinc-300 dark:hover:border-zinc-700'
                      }`}
                    >
                      {exp}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Reset / Actions Row */}
          {(selectedSkills.length > 0 || selectedDepartments.length > 0 || selectedExperiences.length > 0) && (
            <div className="flex justify-end pt-2 border-t border-zinc-800/80">
              <button
                type="button"
                onClick={() => {
                  setSelectedSkills([]);
                  setSelectedDepartments([]);
                  setSelectedExperiences([]);
                  setSkillSearchInput('');
                }}
                className="px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-white rounded-lg text-xs font-semibold transition-colors cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filtered.map(emp => {
          const expStyle = getExperienceStyle(emp.experienceLevel);
          return (
            <div 
              key={emp._id} 
              onClick={() => setSelectedEmp(emp)} 
              className={`rounded-2xl p-5 border transition-all duration-300 group cursor-pointer hover:scale-[1.02] hover:shadow-lg ${expStyle.bg} ${expStyle.border} ${expStyle.hoverBorder}`}
            >
              <div className="flex items-start justify-between mb-4">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-zinc-800 to-zinc-900 border border-zinc-700 flex items-center justify-center text-zinc-200 font-bold text-lg group-hover:text-indigo-600 dark:group-hover:text-indigo-400 group-hover:border-indigo-500/50 transition-all">
                  {emp.name.charAt(0)}
                </div>
                <div className="flex flex-col items-end gap-1">
                  <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                    emp.availabilityStatus === 'Assigned' 
                      ? 'bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 border-indigo-200 dark:border-indigo-500/20' 
                      : emp.availabilityStatus === 'Unavailable' 
                      ? 'bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400 border-red-200 dark:border-red-500/20' 
                      : 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/20'
                  }`}>
                    {emp.availabilityStatus || 'Available'}
                  </span>
                  <button
                    onClick={e => { e.stopPropagation(); handleToggleAvailability(emp); }}
                    className="mt-1 px-2 py-0.5 text-xs rounded bg-zinc-805 dark:bg-zinc-800 hover:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-200 border border-zinc-700 transition-colors"
                  >
                    {emp.availabilityStatus === 'Available' ? 'Mark Unavailable' : 'Mark Available'}
                  </button>
                </div>
              </div>
              <h3 className="font-bold text-zinc-200 text-lg group-hover:text-indigo-600 dark:group-hover:text-white transition-colors">{emp.name}</h3>
              <p className="text-sm text-zinc-550">{emp.role}</p>
              <div className="flex items-center gap-2 mt-2">
                <span className={`px-2 py-0.5 rounded text-[10px] font-bold border uppercase tracking-wider ${expStyle.badge}`}>
                  {emp.experienceLevel || 'Mid-Level'}
                </span>
                <span className="text-[10px] text-zinc-400">•</span>
                <span className="text-[10px] text-zinc-550">{emp.department} Dept</span>
              </div>
              <p className="text-[10px] text-zinc-500 mt-1">{emp.empId}</p>
              <div className={`mt-5 pt-4 border-t flex justify-between items-center ${expStyle.border}`}>
                <div className="text-xs text-zinc-550"><strong className="text-zinc-200">{emp.skills.length}</strong> skills logged</div>
                <div className="text-xs text-zinc-550"><strong className="text-zinc-200">{emp.teams.length}</strong> teams</div>
              </div>
            </div>
          );
        })}
      </div>

      {showAddModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 w-full max-w-md shadow-2xl">
            <h2 className="text-xl font-bold text-white mb-4">Add New Employee</h2>
            <form onSubmit={handleAddSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1">Full Name</label>
                <input required type="text" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-indigo-500" placeholder="Jane Doe" />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1">Employee ID</label>
                <input required type="text" value={formData.empId} onChange={e => setFormData({...formData, empId: e.target.value})} className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-indigo-500" placeholder="EMP-1234" />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1">Role / Title</label>
                <input required type="text" value={formData.role} onChange={e => setFormData({...formData, role: e.target.value})} className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-indigo-500" placeholder="Senior Developer" />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1">Department</label>
                <input required type="text" value={formData.department} onChange={e => setFormData({...formData, department: e.target.value})} className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-indigo-500" placeholder="Engineering" />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1">Experience Level</label>
                <select 
                  required
                  value={formData.experienceLevel} 
                  onChange={e => setFormData({...formData, experienceLevel: e.target.value})} 
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-indigo-500 text-xs"
                >
                  <option value="Junior">Junior</option>
                  <option value="Mid-Level">Mid-Level</option>
                  <option value="Senior">Senior</option>
                  <option value="Lead">Lead</option>
                  <option value="Expert">Expert</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1.5">Skills Inventory</label>
                <div className="flex gap-2 mb-2">
                  <input
                    type="text"
                    value={skillInputName}
                    onChange={e => setSkillInputName(e.target.value)}
                    placeholder="Add skill (e.g. React)"
                    className="flex-1 bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddSkillTag();
                      }
                    }}
                  />
                  <select
                    value={skillInputProf}
                    onChange={e => setSkillInputProf(e.target.value)}
                    className="bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                  >
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                    <option value="Expert">Expert</option>
                  </select>
                  <button
                    type="button"
                    onClick={handleAddSkillTag}
                    className="px-3 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-medium transition-colors"
                  >
                    Add
                  </button>
                </div>

                {/* Display added tags */}
                {skillsList.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5 p-2 bg-zinc-950 border border-zinc-800 rounded-lg max-h-[100px] overflow-y-auto">
                    {skillsList.map((s, idx) => (
                      <span
                        key={idx}
                        className="px-2.5 py-1 bg-zinc-900 border border-zinc-800 text-zinc-300 rounded-full text-[10px] font-semibold uppercase tracking-wider flex items-center gap-1.5 animate-in scale-in duration-200"
                      >
                        {s.skill} ({s.proficiency})
                        <button
                          type="button"
                          onClick={() => handleRemoveSkillTag(idx)}
                          className="text-zinc-500 hover:text-white transition-colors font-bold text-xs"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-[11px] text-zinc-600 italic">No skills added yet. Type a skill and click Add!</p>
                )}
              </div>
              <div className="flex gap-3 pt-4">
                <button type="button" onClick={closeAddModal} className="flex-1 px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-white rounded-lg text-sm font-medium transition-colors">Cancel</button>
                <button type="submit" className="flex-1 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-sm font-medium transition-colors">Create Employee</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedEmp && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-300">
          <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 w-full max-w-2xl shadow-2xl relative max-h-[90vh] overflow-y-auto">
            {/* Close button */}
            <button
              onClick={() => setSelectedEmp(null)}
              className="absolute right-5 top-5 p-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white rounded-full transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Profile Header */}
            <div className="flex flex-col md:flex-row items-center gap-6 pb-6 border-b border-zinc-800">
              <div className="w-24 h-24 rounded-full bg-gradient-to-br from-zinc-800 to-zinc-900 border-2 border-zinc-700 flex items-center justify-center text-zinc-300 font-bold text-3xl shadow-lg">
                {selectedEmp.name.charAt(0)}
              </div>
              <div className="flex-1 text-center md:text-left space-y-2">
                <div className="flex flex-col md:flex-row md:items-center gap-3 justify-center md:justify-start">
                  <h2 className="text-3xl font-extrabold text-white tracking-tight">{selectedEmp.name}</h2>
                  <span className={`self-center px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider border ${
                    selectedEmp.availabilityStatus === 'Assigned'
                      ? 'bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 border-indigo-200 dark:border-indigo-500/20'
                      : selectedEmp.availabilityStatus === 'Unavailable'
                      ? 'bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400 border-red-200 dark:border-red-500/20'
                      : 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/20'
                  }`}>
                    {selectedEmp.availabilityStatus || 'Available'}
                  </span>
                </div>
                <p className="text-lg text-indigo-600 dark:text-indigo-400 font-medium">{selectedEmp.role || 'Team Member'}</p>
                <p className="text-sm text-zinc-500 dark:text-zinc-400">{selectedEmp.department} Department</p>
              </div>
            </div>

            {/* Content Sections */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-6">
              {/* Left Column: Metadata */}
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <h3 className="text-sm font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Employee Information</h3>
                  {!isEditingInfo && (
                    <button
                      onClick={startEditingInfo}
                      className="px-2.5 py-1 bg-indigo-600/10 hover:bg-indigo-600/20 text-indigo-400 hover:text-indigo-300 rounded-lg border border-indigo-500/20 text-xs font-semibold transition-colors flex items-center gap-1"
                    >
                      Edit Info
                    </button>
                  )}
                </div>

                {isEditingInfo ? (
                  <div className="bg-zinc-950/50 border border-zinc-800/80 rounded-2xl p-4 space-y-3">
                    <div>
                      <label className="block text-[10px] font-semibold text-zinc-500 mb-1">FULL NAME</label>
                      <input
                        type="text"
                        value={editName}
                        onChange={e => setEditName(e.target.value)}
                        className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-zinc-500 mb-1">ROLE / TITLE</label>
                      <input
                        type="text"
                        value={editRole}
                        onChange={e => setEditRole(e.target.value)}
                        className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-zinc-500 mb-1">DEPARTMENT</label>
                      <input
                        type="text"
                        value={editDepartment}
                        onChange={e => setEditDepartment(e.target.value)}
                        className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-zinc-500 mb-1">EXPERIENCE LEVEL</label>
                      <select
                        value={editExpLevel}
                        onChange={e => setEditExpLevel(e.target.value)}
                        className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500"
                      >
                        <option value="Junior">Junior</option>
                        <option value="Mid-Level">Mid-Level</option>
                        <option value="Senior">Senior</option>
                        <option value="Lead">Lead</option>
                        <option value="Expert">Expert</option>
                      </select>
                    </div>
                    <div className="flex gap-2 pt-1">
                      <button
                        onClick={() => setIsEditingInfo(false)}
                        className="flex-1 px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-white rounded-lg text-xs font-semibold transition-colors"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={handleSaveInfo}
                        className="flex-1 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-semibold transition-colors shadow-lg"
                      >
                        Save Info
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="bg-zinc-950/50 border border-zinc-800/80 rounded-2xl p-4 space-y-4">
                    <div className="flex items-center gap-3">
                      <Briefcase className="w-5 h-5 text-zinc-500" />
                      <div>
                        <p className="text-xs text-zinc-500">Employee ID</p>
                        <p className="text-sm font-medium text-white">{selectedEmp.empId}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <Calendar className="w-5 h-5 text-zinc-500" />
                      <div>
                        <p className="text-xs text-zinc-500">Experience Level</p>
                        <p className="text-sm font-medium text-white">{selectedEmp.experienceLevel || 'Mid-Level'}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <Users className="w-5 h-5 text-zinc-500" />
                      <div>
                        <p className="text-xs text-zinc-500">Teams</p>
                        <p className="text-sm font-medium text-white">
                          {selectedEmp.teams && selectedEmp.teams.length > 0 
                            ? selectedEmp.teams.map(t => t.name).join(', ') 
                            : 'No active teams'}
                        </p>
                      </div>
                    </div>
                  </div>
                )}


              </div>

              {/* Right Column: Skills Progress bars */}
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <h3 className="text-sm font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Skills & Proficiency</h3>
                  {!showAddSkillForm && (
                    <button
                      onClick={() => setShowAddSkillForm(true)}
                      className="px-2.5 py-1 bg-indigo-600/10 hover:bg-indigo-600/20 text-indigo-400 hover:text-indigo-300 rounded-lg border border-indigo-500/20 text-xs font-semibold transition-colors flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Skill
                    </button>
                  )}
                </div>

                {showAddSkillForm && (
                  <div className="bg-zinc-950/80 border border-zinc-800 rounded-2xl p-4 space-y-3 animate-in slide-in-from-top-4 duration-200">
                    <h4 className="text-xs font-bold text-white uppercase tracking-wider">Add New Skill</h4>
                    <div className="space-y-2.5">
                      <div>
                        <label className="block text-[10px] font-medium text-zinc-500 mb-1">SKILL NAME</label>
                        <input
                          type="text"
                          value={newSkillName}
                          onChange={e => setNewSkillName(e.target.value)}
                          placeholder="e.g. Kubernetes, AWS, Go"
                          className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-medium text-zinc-500 mb-1">PROFICIENCY LEVEL</label>
                        <select
                          value={newSkillProficiency}
                          onChange={e => setNewSkillProficiency(e.target.value)}
                          className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500"
                        >
                          <option value="Beginner">Beginner</option>
                          <option value="Intermediate">Intermediate</option>
                          <option value="Advanced">Advanced</option>
                          <option value="Expert">Expert</option>
                        </select>
                      </div>
                      <div className="flex gap-2 pt-1">
                        <button
                          onClick={() => {
                            setShowAddSkillForm(false);
                            setNewSkillName('');
                            setNewSkillProficiency('Beginner');
                          }}
                          className="flex-1 px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-white rounded-lg text-xs font-semibold transition-colors"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={handleSaveSkill}
                          className="flex-1 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-semibold transition-colors shadow-lg"
                        >
                          Save Skill
                        </button>
                      </div>
                    </div>
                  </div>
                )}
                {selectedEmp.skills && selectedEmp.skills.length > 0 ? (
                  <div className="bg-zinc-950/50 border border-zinc-800/80 rounded-2xl p-4 space-y-4 max-h-[300px] overflow-y-auto">
                    {selectedEmp.skills.map((s) => {
                      const percentage = s.numericLevel * 25;
                      const getProgressBarColor = (level) => {
                        if (level >= 4) return 'bg-purple-500';
                        if (level >= 3) return 'bg-indigo-500';
                        if (level >= 2) return 'bg-teal-500';
                        return 'bg-blue-500';
                      };
                      const getProficiencyBadgeStyles = (level) => {
                        if (level >= 4) return 'bg-purple-50 dark:bg-purple-500/10 text-purple-700 dark:text-purple-400 border border-purple-200 dark:border-purple-500/20';
                        if (level >= 3) return 'bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-500/20';
                        if (level >= 2) return 'bg-teal-50 dark:bg-teal-500/10 text-teal-800 dark:text-teal-400 border border-teal-200 dark:border-teal-500/20';
                        return 'bg-blue-50 dark:bg-blue-500/10 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-500/20';
                      };

                      return editingSkillId === s._id ? (
                        <div key={s._id} className="space-y-1.5 p-2.5 bg-zinc-950 border border-zinc-800 rounded-xl animate-in fade-in duration-200">
                          <div className="flex justify-between items-center text-xs">
                            <span className="font-semibold text-white">{s.skill}</span>
                            <div className="flex items-center gap-1.5">
                              <select
                                value={editSkillProf}
                                onChange={e => setEditSkillProf(e.target.value)}
                                className="bg-zinc-900 border border-zinc-800 rounded px-1.5 py-0.5 text-[10px] text-white focus:outline-none focus:border-indigo-500 font-bold"
                              >
                                <option value="Beginner">Beginner</option>
                                <option value="Intermediate">Intermediate</option>
                                <option value="Advanced">Advanced</option>
                                <option value="Expert">Expert</option>
                              </select>
                              <button
                                onClick={() => handleUpdateSkillProf(s._id)}
                                className="p-1 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20 rounded transition-colors"
                                title="Save"
                              >
                                <Check className="w-3 h-3" />
                              </button>
                              <button
                                onClick={() => setEditingSkillId(null)}
                                className="p-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-400 rounded transition-colors"
                                title="Cancel"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                          <div className="w-full bg-zinc-900 rounded-full h-2 overflow-hidden border border-zinc-800">
                            <div
                              className="h-full rounded-full bg-zinc-700"
                              style={{ width: `${s.numericLevel * 25}%` }}
                            ></div>
                          </div>
                        </div>
                      ) : (
                        <div key={s._id} className="space-y-1.5 group/skill p-2 hover:bg-zinc-900/40 rounded-xl transition-colors">
                          <div className="flex justify-between items-center text-xs">
                            <span className="font-semibold text-white">{s.skill}</span>
                            <div className="flex items-center gap-2">
                              <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${getProficiencyBadgeStyles(s.numericLevel)}`}>
                                {s.proficiency}
                              </span>
                              <div className="opacity-0 group-hover/skill:opacity-100 flex items-center gap-1 transition-opacity duration-200">
                                <button
                                  onClick={() => startEditingSkill(s)}
                                  className="p-1 bg-zinc-850 hover:bg-zinc-800 text-zinc-400 hover:text-indigo-400 rounded transition-colors"
                                  title="Edit Proficiency"
                                >
                                  <Pencil className="w-3 h-3" />
                                </button>
                                <button
                                  onClick={() => handleDeleteSkill(s._id)}
                                  className="p-1 bg-zinc-850 hover:bg-zinc-800 text-zinc-400 hover:text-red-400 rounded transition-colors"
                                  title="Remove Skill"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            </div>
                          </div>
                          <div className="w-full bg-zinc-900 rounded-full h-2 overflow-hidden border border-zinc-800">
                            <div
                              className={`h-full rounded-full transition-all duration-500 ${getProgressBarColor(s.numericLevel)}`}
                              style={{ width: `${percentage}%` }}
                            ></div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="bg-zinc-950/50 border border-zinc-800/80 rounded-2xl p-6 text-center text-zinc-500 text-sm">
                    No skills logged for this employee.
                  </div>
                )}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="mt-6 pt-5 border-t border-zinc-800 flex justify-between items-center">
              <button
                onClick={() => handleDeleteEmployee(selectedEmp._id)}
                className="px-4 py-2 bg-red-500/10 hover:bg-red-500 hover:text-white text-red-400 rounded-xl border border-red-500/20 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-lg active:scale-[0.98]"
              >
                <Trash2 className="w-4 h-4 shrink-0" /> Delete Employee
              </button>
              <button
                onClick={() => setSelectedEmp(null)}
                className="px-5 py-2.5 bg-zinc-800 hover:bg-zinc-700 text-white rounded-xl text-sm font-semibold transition-colors shadow-lg active:scale-[0.98] cursor-pointer"
              >
                Close Profile
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-3 bg-zinc-900/90 border border-emerald-500/30 text-white px-4 py-3.5 rounded-2xl shadow-2xl backdrop-blur-xl animate-in fade-in duration-300 max-w-sm">
          <div className="w-8 h-8 rounded-xl bg-emerald-500/10 flex items-center justify-center shrink-0 border border-emerald-500/20">
            <Check className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="flex-1 min-w-0 pr-2">
            <p className="text-xs font-semibold text-emerald-400">Success</p>
            <p className="text-[11px] text-zinc-300 mt-0.5 leading-relaxed">{toastMessage}</p>
          </div>
          <button 
            onClick={() => setToastMessage('')}
            className="p-1 rounded-lg text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800/50 transition-colors cursor-pointer"
            aria-label="Dismiss message"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
