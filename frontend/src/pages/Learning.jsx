import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useStore } from '../store';
import { GraduationCap, Plus, Search, BookOpen, UserPlus, CheckCircle2, Loader2, X, Award, AlertTriangle, Users } from 'lucide-react';
import axios from 'axios';

export default function Learning() {
  const employees = useStore(s => s.employees);
  const courses = useStore(s => s.courses);
  const fetchAll = useStore(s => s.fetchAll);
  const loading = useStore(s => s.loading);
  const navigate = useNavigate();

  // Search parameters for deep mitigation links
  const [searchParams, setSearchParams] = useSearchParams();
  const targetSkillParam = searchParams.get('skill');

  // Page States
  const [selectedCourseId, setSelectedCourseId] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);
  
  // Create Course Form State
  const [courseTitle, setCourseTitle] = useState('');
  const [courseDesc, setCourseDesc] = useState('');
  const [courseSkill, setCourseSkill] = useState('');

  // Course Search State
  const [courseSearch, setCourseSearch] = useState('');

  // Skill Suggestions & Employee Enrollment States
  const [showSkillSuggestions, setShowSkillSuggestions] = useState(false);
  const [employeeSearchQuery, setEmployeeSearchQuery] = useState('');
  const [showEmployeeDropdown, setShowEmployeeDropdown] = useState(false);

  // Auto-open modal on deep link parameter (?skill=...)
  useEffect(() => {
    if (targetSkillParam) {
      setCourseSkill(targetSkillParam);
      setCourseTitle(`${targetSkillParam} Mitigation Upskilling`);
      setCourseDesc(`Workforce upskilling program targeted at expanding knowledge in ${targetSkillParam} and eliminating single-point dependency risks.`);
      setShowAddModal(true);
      // Clear parameter so page operations are clean
      setSearchParams({}, { replace: true });
    }
  }, [targetSkillParam, setSearchParams]);

  // Set default active course
  useEffect(() => {
    if (courses.length > 0 && !selectedCourseId) {
      setSelectedCourseId(courses[0]._id);
    }
  }, [courses, selectedCourseId]);

  const activeCourse = courses.find(c => c._id === selectedCourseId);

  // --- UPSKILLING RECOMMENDATIONS MATRIX ---
  // Recommend employees who DO NOT have this target skill yet (or are beginners), so we can distribute knowledge!
  const getUpskillingRecommendations = (skillName) => {
    if (!skillName) return [];
    
    // Find who already has this skill
    const enrolledIds = activeCourse 
      ? activeCourse.enrolledEmployees.map(e => e.employee?._id || e.employee) 
      : [];

    return employees
      .filter(emp => {
        // Exclude already enrolled employees
        if (enrolledIds.includes(emp._id)) return false;

        const hasSkillObj = emp.skills.find(s => s.skill.toLowerCase() === skillName.toLowerCase());
        // Recommend if they don't have it or have beginner rating (level <= 1)
        return !hasSkillObj || hasSkillObj.numericLevel <= 1;
      })
      .slice(0, 5); // top 5 recommendations
  };

  // Compute all unique skills known in the organization for suggestions
  const allKnownSkills = Array.from(new Set(employees.flatMap(emp => emp.skills.map(s => s.skill)))).sort();

  // Helper to get all employees not currently enrolled in the active course
  const getNonEnrolledEmployees = () => {
    if (!activeCourse) return [];
    const enrolledIds = activeCourse.enrolledEmployees.map(e => e.employee?._id || e.employee);
    return employees.filter(emp => !enrolledIds.includes(emp._id));
  };

  const handleCreateCourse = async (e) => {
    e.preventDefault();
    if (!courseTitle.trim() || !courseSkill.trim()) {
      alert('Please fill out Course Title and Target Skill');
      return;
    }

    try {
      const res = await axios.post('http://localhost:3000/api/courses', {
        title: courseTitle.trim(),
        description: courseDesc.trim(),
        targetSkill: courseSkill.trim()
      });
      await fetchAll();
      setSelectedCourseId(res.data._id);
      setShowAddModal(false);
      // Reset form
      setCourseTitle('');
      setCourseDesc('');
      setCourseSkill('');
    } catch (err) {
      alert('Failed to create course');
    }
  };

  const handleEnrollEmployee = async (employeeId) => {
    if (!activeCourse) return;
    try {
      await axios.post(`http://localhost:3000/api/courses/${activeCourse._id}/enroll`, {
        employeeId
      });
      await fetchAll();
    } catch (err) {
      const errMsg = err.response?.data?.error || 'Enrollment failed';
      alert(errMsg);
    }
  };

  const handleUpdateStatus = async (enrollmentId, newStatus) => {
    if (!activeCourse) return;
    try {
      await axios.put(`http://localhost:3000/api/courses/${activeCourse._id}/enroll/${enrollmentId}`, {
        status: newStatus
      });
      await fetchAll();
    } catch (err) {
      alert('Failed to update status');
    }
  };

  const handleDeleteCourse = async (courseId) => {
    if (!confirm('Are you sure you want to delete this upskilling course? All enrollment records will be cleared.')) return;
    try {
      await axios.delete(`http://localhost:3000/api/courses/${courseId}`);
      setSelectedCourseId(null);
      await fetchAll();
    } catch (err) {
      alert('Failed to delete course');
    }
  };

  const filteredCourses = courses.filter(c => 
    c.title.toLowerCase().includes(courseSearch.toLowerCase()) ||
    c.targetSkill.toLowerCase().includes(courseSearch.toLowerCase())
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            <GraduationCap className="text-indigo-400 w-7 h-7" /> Learning & Upskilling Center
          </h1>
          <p className="text-zinc-400 mt-1">Design corporate training programs, enroll candidates, and mitigate knowledge dependencies.</p>
        </div>
        <button
          onClick={() => {
            setCourseTitle('');
            setCourseDesc('');
            setCourseSkill('');
            setShowAddModal(true);
          }}
          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-sm font-medium flex items-center gap-2 shadow-lg shadow-indigo-500/20 active:scale-[0.98] transition-all"
        >
          <Plus className="w-4 h-4" /> Create Course
        </button>
      </div>

      {courses.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-12 border border-zinc-800 border-dashed rounded-2xl bg-zinc-900/20">
          <GraduationCap className="w-12 h-12 text-zinc-600 mb-4" />
          <h3 className="text-lg font-bold text-zinc-300">No Upskilling Courses Logged</h3>
          <p className="text-zinc-500 text-sm mt-1 mb-4">Create your first upskilling course to start training and mapping knowledge paths.</p>
          <button
            onClick={() => setShowAddModal(true)}
            className="px-4 py-2 bg-zinc-850 hover:bg-zinc-800 text-white border border-zinc-700 rounded-lg text-sm font-medium active:scale-[0.98] transition-all"
          >
            Log First Course
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* LEFT COLUMN: COURSE INVENTORY */}
          <div className="lg:col-span-1 space-y-4">
            <div className="bg-zinc-900/20 border border-zinc-800/80 rounded-3xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Upskilling Courses</span>
                <span className="text-[10px] bg-zinc-850 px-2 py-0.5 rounded text-zinc-400 font-bold border border-zinc-800">{filteredCourses.length} logged</span>
              </div>

              {/* Course Search Bar */}
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                <input
                  type="text"
                  placeholder="Search courses or skills..."
                  value={courseSearch}
                  onChange={e => setCourseSearch(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-850 rounded-lg py-1.5 pl-8 pr-3 text-xs text-white placeholder:text-zinc-650 focus:outline-none focus:border-indigo-500"
                />
              </div>

              {/* Course list */}
              <div className="space-y-2.5 max-h-[460px] overflow-y-auto pr-1">
                {filteredCourses.map(course => {
                  const isActive = course._id === selectedCourseId;
                  const activeCount = course.enrolledEmployees.filter(e => e.status !== 'Completed').length;
                  const completedCount = course.enrolledEmployees.filter(e => e.status === 'Completed').length;

                  return (
                    <div
                      key={course._id}
                      onClick={() => setSelectedCourseId(course._id)}
                      className={`p-4 rounded-2xl border transition-all active:scale-[0.99] cursor-pointer flex flex-col justify-between ${
                        isActive
                          ? 'bg-indigo-600/10 border-indigo-500/40 text-white shadow-sm shadow-indigo-500/5'
                          : 'bg-zinc-950/40 border-zinc-900 hover:border-zinc-800 text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      <div>
                        <div className="flex justify-between items-start">
                          <h4 className="font-bold text-xs leading-snug line-clamp-1">{course.title}</h4>
                          <span className="px-2 py-0.5 bg-zinc-900 text-indigo-400 border border-indigo-500/20 rounded text-[9px] font-bold uppercase tracking-wider shrink-0 ml-1.5">
                            {course.targetSkill}
                          </span>
                        </div>
                        {course.description && (
                          <p className="text-[10px] text-zinc-500 mt-1 line-clamp-2 leading-relaxed">{course.description}</p>
                        )}
                      </div>

                      <div className="mt-3.5 pt-3 border-t border-zinc-900/60 flex items-center justify-between text-[9px] text-zinc-500 font-bold uppercase tracking-wider">
                        <span>👥 {course.enrolledEmployees.length} Enrolled</span>
                        <span className="text-emerald-400">✓ {completedCount} Done</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* RIGHT COLUMNS: COURSE ENROLLMENT DETAILS & RECOMMENDER */}
          <div className="lg:col-span-2 space-y-6">
            {activeCourse ? (
              <div className="space-y-6">
                {/* Course Overview Panel */}
                <div className="bg-zinc-900/20 border border-zinc-800/80 rounded-3xl p-6 space-y-5">
                  <div className="flex justify-between items-start">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2.5">
                        <h2 className="text-lg font-bold text-white tracking-tight">{activeCourse.title}</h2>
                        <span className="px-2.5 py-0.5 bg-indigo-500/10 text-indigo-400 border border-indigo-500/25 rounded text-[10px] font-bold uppercase tracking-wider">
                          Targets: {activeCourse.targetSkill}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-400 leading-relaxed">{activeCourse.description || 'No description provided.'}</p>
                    </div>
                    <button
                      onClick={() => handleDeleteCourse(activeCourse._id)}
                      className="text-xs text-zinc-550 hover:text-red-400 font-bold tracking-tight select-none cursor-pointer transition-colors border border-transparent hover:border-red-500/10 hover:bg-red-500/5 px-2 py-1 rounded"
                    >
                      Delete Course
                    </button>
                  </div>

                  {/* Enrollments Checklist */}
                  <div className="pt-4 border-t border-zinc-850 space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
                        <Users className="w-4 h-4 text-indigo-400" /> Active Enrollments ({activeCourse.enrolledEmployees.length})
                      </span>
                    </div>

                    {/* Add Enrollment Search & Dropdown */}
                    <div className="relative">
                      <div className="relative">
                        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-550" />
                        <input
                          type="text"
                          placeholder="Search employee by name to enroll..."
                          value={employeeSearchQuery}
                          onChange={e => {
                            setEmployeeSearchQuery(e.target.value);
                            setShowEmployeeDropdown(true);
                          }}
                          onFocus={() => setShowEmployeeDropdown(true)}
                          onBlur={() => setTimeout(() => setShowEmployeeDropdown(false), 200)}
                          className="w-full bg-zinc-950 border border-zinc-850 rounded-lg py-1.5 pl-8 pr-3 text-xs text-white placeholder:text-zinc-650 focus:outline-none focus:border-indigo-500"
                        />
                      </div>
                      
                      {showEmployeeDropdown && (
                        <div className="absolute z-10 w-full mt-1 bg-zinc-950 border border-zinc-850 rounded-lg max-h-48 overflow-y-auto shadow-2xl">
                          {getNonEnrolledEmployees()
                            .filter(emp => emp.name.toLowerCase().includes(employeeSearchQuery.toLowerCase()))
                            .map(emp => (
                              <div
                                key={emp._id}
                                onClick={() => {
                                  handleEnrollEmployee(emp._id);
                                  setEmployeeSearchQuery('');
                                  setShowEmployeeDropdown(false);
                                }}
                                className="px-3 py-2 text-xs text-zinc-300 hover:bg-indigo-600 hover:text-white cursor-pointer flex justify-between items-center transition-colors"
                              >
                                <span>{emp.name} <span className="text-[10px] text-zinc-550">({emp.role || 'Member'})</span></span>
                                <span className="text-[9px] bg-indigo-950 text-indigo-400 border border-indigo-500/25 px-1.5 py-0.5 rounded font-bold uppercase">Enroll</span>
                              </div>
                            ))}
                          {getNonEnrolledEmployees().filter(emp => emp.name.toLowerCase().includes(employeeSearchQuery.toLowerCase())).length === 0 && (
                            <div className="px-3 py-2 text-xs text-zinc-500 italic">No matching employees available to enroll</div>
                          )}
                        </div>
                      )}
                    </div>

                    {activeCourse.enrolledEmployees.length === 0 ? (
                      <div className="py-8 bg-zinc-950/40 border border-zinc-900 border-dashed rounded-xl flex items-center justify-center text-center">
                        <p className="text-xs text-zinc-500 italic">No employees enrolled in this course yet. Use the Candidate Recommender below to assign learn courses!</p>
                      </div>
                    ) : (
                      <div className="space-y-2.5 max-h-[220px] overflow-y-auto pr-1">
                        {activeCourse.enrolledEmployees.map(enroll => {
                          const emp = enroll.employee;
                          if (!emp) return null;
                          return (
                            <div
                              key={enroll._id}
                              className="flex justify-between items-center p-3 bg-zinc-950/50 border border-zinc-900 rounded-xl hover:border-zinc-850 transition-all"
                            >
                              <div className="flex items-center gap-2.5">
                                <div className="w-7 h-7 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center font-bold text-xs text-zinc-400 select-none">
                                  {emp.name.charAt(0)}
                                </div>
                                <div onClick={() => navigate(`/employees?id=${emp._id}`)} className="cursor-pointer">
                                  <p className="text-xs font-semibold text-white hover:text-indigo-400 transition-colors">{emp.name}</p>
                                  <p className="text-[10px] text-zinc-550 mt-0.5">{emp.role || 'Member'} • {emp.department}</p>
                                </div>
                              </div>

                              <div className="flex items-center gap-3">
                                <select
                                  value={enroll.status}
                                  onChange={e => handleUpdateStatus(enroll._id, e.target.value)}
                                  className={`bg-zinc-900 border text-[10px] font-bold uppercase rounded px-2 py-1 focus:outline-none cursor-pointer ${
                                    enroll.status === 'Completed' ? 'border-emerald-500/20 text-emerald-400 bg-emerald-500/[0.02]' :
                                    enroll.status === 'In Progress' ? 'border-amber-500/20 text-amber-400 bg-amber-500/[0.02]' :
                                    'border-zinc-800 text-zinc-400'
                                  }`}
                                >
                                  <option value="Enrolled">Enrolled</option>
                                  <option value="In Progress">In Progress</option>
                                  <option value="Completed">Completed</option>
                                </select>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

                {/* Upskilling Recommendation Recommender */}
                <div className="bg-zinc-900/20 border border-zinc-800/80 rounded-3xl p-6 space-y-4">
                  <div>
                    <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                      <AlertTriangle className="text-amber-500 w-4 h-4" /> Mitigate dependency: Recomended Upskilling Candidates
                    </h3>
                    <p className="text-[10px] text-zinc-500 mt-1">These employees **do NOT** possess {activeCourse.targetSkill} yet. Assigning them to this course expands organizational knowledge and eliminates point dependency risks.</p>
                  </div>

                  {getUpskillingRecommendations(activeCourse.targetSkill).length === 0 ? (
                    <div className="py-4 text-center">
                      <p className="text-xs text-zinc-500 italic">No remaining candidates or all candidates already enrolled.</p>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {getUpskillingRecommendations(activeCourse.targetSkill).map(emp => {
                        const hasSkill = emp.skills.find(s => s.skill.toLowerCase() === activeCourse.targetSkill.toLowerCase());
                        const skillLevel = hasSkill ? hasSkill.proficiency : 'None';
                        return (
                          <div
                            key={emp._id}
                            className="flex justify-between items-center p-3 bg-zinc-950/40 border border-zinc-900/80 hover:border-zinc-800 rounded-2xl transition-all"
                          >
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center font-bold text-xs text-zinc-400">
                                {emp.name.charAt(0)}
                              </div>
                              <div>
                                <p className="text-xs font-semibold text-white">{emp.name}</p>
                                <span className="text-[10px] text-zinc-550 mt-0.5">{emp.role || 'Member'} • {emp.department}</span>
                              </div>
                            </div>

                            <div className="flex items-center gap-3">
                              <span className="text-[9px] font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/20 px-2 py-0.5 rounded uppercase">
                                Skill level: {skillLevel}
                              </span>
                              <button
                                onClick={() => handleEnrollEmployee(emp._id)}
                                className="px-2.5 py-1 bg-indigo-600/10 hover:bg-indigo-600 text-indigo-400 hover:text-white rounded-lg border border-indigo-500/20 hover:border-transparent text-xs font-bold transition-all active:scale-[0.97] flex items-center gap-1 cursor-pointer"
                              >
                                <UserPlus className="w-3.5 h-3.5" /> Assign Learn
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center p-12 border border-zinc-800 border-dashed rounded-3xl bg-zinc-900/10 h-full min-h-[300px]">
                <BookOpen className="w-10 h-10 text-zinc-650 mb-3" />
                <h3 className="text-sm font-bold text-zinc-400">No Course Active</h3>
                <p className="text-zinc-600 text-xs mt-1">Select an upskilling course from the sidebar to review learning paths and enroll employees.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* --- ADD COURSE DIALOG MODAL --- */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-300">
          <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 w-full max-w-md shadow-2xl relative">
            <button
              onClick={() => setShowAddModal(false)}
              className="absolute right-5 top-5 p-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white rounded-full transition-colors"
            >
              <X className="w-4 h-4" />
            </button>

            <h2 className="text-xl font-bold text-white mb-4 tracking-tight flex items-center gap-2">
              <Plus className="w-5 h-5 text-indigo-400" /> Create Upskilling Course
            </h2>

            {targetSkillParam && (
              <div className="bg-rose-500/10 border border-rose-500/20 p-3 rounded-xl mb-4 text-rose-400 text-xs font-medium flex items-center gap-2 animate-pulse">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>Single-Point Dependency Risk Mitigation Mode active!</span>
              </div>
            )}

            <form onSubmit={handleCreateCourse} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-1">COURSE TITLE</label>
                <input
                  required
                  type="text"
                  value={courseTitle}
                  onChange={e => setCourseTitle(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-850 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500 placeholder:text-zinc-700"
                  placeholder="e.g. Modern GCP Architect Bootcamp"
                />
              </div>

              <div className="relative">
                <label className="block text-xs font-semibold text-zinc-400 mb-1">TARGET SKILL</label>
                <input
                  required
                  type="text"
                  value={courseSkill}
                  onChange={e => {
                    setCourseSkill(e.target.value);
                    setShowSkillSuggestions(true);
                  }}
                  onFocus={() => setShowSkillSuggestions(true)}
                  onBlur={() => setTimeout(() => setShowSkillSuggestions(false), 200)}
                  className="w-full bg-zinc-950 border border-zinc-850 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500 placeholder:text-zinc-700"
                  placeholder="e.g. GCP (Must exactly match Heatmap skill)"
                  autoComplete="off"
                />
                {showSkillSuggestions && (
                  <div className="absolute z-10 w-full mt-1 bg-zinc-950 border border-zinc-850 rounded-lg max-h-40 overflow-y-auto shadow-2xl">
                    {allKnownSkills
                      .filter(s => s.toLowerCase().includes(courseSkill.toLowerCase()))
                      .map(s => (
                        <div
                          key={s}
                          onClick={() => {
                            setCourseSkill(s);
                            setShowSkillSuggestions(false);
                          }}
                          className="px-3 py-2 text-xs text-zinc-300 hover:bg-indigo-600 hover:text-white cursor-pointer transition-colors"
                        >
                          {s}
                        </div>
                      ))}
                    {allKnownSkills.filter(s => s.toLowerCase().includes(courseSkill.toLowerCase())).length === 0 && (
                      <div className="px-3 py-2 text-xs text-zinc-650 italic">No matching skills found (press Enter to create new skill)</div>
                    )}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-1">DESCRIPTION</label>
                <textarea
                  value={courseDesc}
                  onChange={e => setCourseDesc(e.target.value)}
                  rows={3}
                  className="w-full bg-zinc-950 border border-zinc-850 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500 placeholder:text-zinc-700 resize-none"
                  placeholder="Write a brief course description for upskilling targets..."
                />
              </div>

              <div className="flex gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 px-4 py-2 bg-zinc-850 hover:bg-zinc-800 text-white rounded-lg text-xs font-semibold transition-all border border-zinc-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-semibold transition-all shadow-lg shadow-indigo-500/20"
                >
                  Create Course
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
