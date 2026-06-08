const express = require('express');
const cors = require('cors');
const multer = require('multer');
const csv = require('csv-parser');
const fs = require('fs');
const mongoose = require('mongoose');
const { Employee, Team, Project, Course, User } = require('./models');
const { getAiRecommendations } = require('./ai');
require('dotenv').config();

const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

const upload = multer({ dest: 'uploads/' });

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/skillmatrix')
  .then(async () => {
    console.log('Connected to MongoDB.');
    
    // Seed default admin account
    try {
      const adminEmail = 'hr@igsglobal.com';
      const adminPassword = 'IGSAdmin@2026!';
      const existingAdmin = await User.findOne({ email: adminEmail });
      if (!existingAdmin) {
        console.log(`Seeding default admin account: ${adminEmail}`);
        const admin = new User({
          email: adminEmail,
          password: adminPassword,
          role: 'Administrator',
          status: 'approved'
        });
        await admin.save();
      } else {
        if (existingAdmin.password !== adminPassword) {
          existingAdmin.password = adminPassword;
          await existingAdmin.save();
        }
      }
    } catch (err) {
      console.error('Seeding admin error:', err);
    }

    // Seed test employee Tilak Gowda
    try {
      const existingEmp = await Employee.findOne({ name: 'Tilak Gowda' });
      if (!existingEmp) {
        console.log('Seeding test employee: Tilak Gowda');
        const testEmp = new Employee({
          empId: 'EMP-TILAK-01',
          name: 'Tilak Gowda',
          role: 'Senior Software Engineer',
          department: 'Engineering',
          experienceLevel: 'Senior',
          skills: [
            { skill: 'React', proficiency: 'Expert', numericLevel: 4 },
            { skill: 'Node.js', proficiency: 'Advanced', numericLevel: 3 }
          ]
        });
        await testEmp.save();
      }
    } catch (err) {
      console.error('Seeding test employee error:', err);
    }

    // Run migration to check and populate experience level if missing
    try {
      const employees = await Employee.find({ 
        $or: [
          { experienceLevel: { $exists: false } },
          { experienceLevel: null },
          { experienceLevel: '' }
        ]
      });
      if (employees.length > 0) {
        console.log(`Migration: Found ${employees.length} employees lacking experience data. Populating...`);
        for (const emp of employees) {
          emp.experienceLevel = getExperienceLevel(null, emp.role);
          await emp.save();
        }
        console.log('Migration: Successfully updated experience data for existing employees.');
      }
    } catch (err) {
      console.error('Migration error (experienceLevel):', err);
    }
  })
  .catch(err => console.error('MongoDB connection error:', err));

const mapProficiency = (level) => {
  if (!level) return 'Beginner';
  const clean = String(level).trim().toLowerCase();
  
  if (clean === 'beginner') return 'Beginner';
  if (clean === 'intermediate') return 'Intermediate';
  if (clean === 'advanced') return 'Advanced';
  if (clean === 'expert') return 'Expert';

  const map = {
    '1': 'Beginner',
    '2': 'Intermediate',
    '3': 'Advanced',
    '4': 'Expert',
    '5': 'Expert'
  };
  return map[clean] || 'Beginner';
};

const getNumericLevel = (level) => {
  const map = { 'Beginner': 1, 'Intermediate': 2, 'Advanced': 3, 'Expert': 4 };
  return map[level] || 1;
};

const getExperienceLevel = (years, role) => {
  if (years !== undefined && years !== null && years !== '') {
    const cleanYears = String(years).trim().toLowerCase();
    
    if (cleanYears === 'junior') return 'Junior';
    if (cleanYears === 'mid' || cleanYears === 'mid-level') return 'Mid-Level';
    if (cleanYears === 'senior') return 'Senior';
    if (cleanYears === 'lead') return 'Lead';
    if (cleanYears === 'expert') return 'Expert';

    const y = parseInt(cleanYears, 10);
    if (!isNaN(y)) {
      if (y <= 2) return 'Junior';
      if (y <= 5) return 'Mid-Level';
      if (y <= 8) return 'Senior';
      if (y <= 10) return 'Lead';
      return 'Expert';
    }
  }
  
  if (role) {
    const r = role.toLowerCase();
    if (r.includes('junior') || r.includes('associate') || r.includes('trainee')) return 'Junior';
    if (r.includes('lead') || r.includes('architect') || r.includes('principal') || r.includes('manager')) return 'Lead';
    if (r.includes('senior') || r.includes('sr.')) return 'Senior';
    if (r.includes('expert') || r.includes('director') || r.includes('head')) return 'Expert';
  }
  
  return 'Mid-Level';
};

const normalizeRow = (row) => {
  const normalized = {};
  for (const [key, val] of Object.entries(row)) {
    const cleanKey = key.replace(/^\uFEFF/, '').trim().toLowerCase();
    normalized[cleanKey] = val !== undefined && val !== null ? String(val).trim() : '';
  }
  return normalized;
};

const findValue = (normalizedRow, aliases) => {
  for (const alias of aliases) {
    if (normalizedRow[alias] !== undefined && normalizedRow[alias] !== '') {
      return normalizedRow[alias];
    }
  }
  for (const [key, val] of Object.entries(normalizedRow)) {
    if (val === '') continue;
    for (const alias of aliases) {
      if (key.includes(alias)) {
        return val;
      }
    }
  }
  return null;
};

// --- EMPLOYEES CRUD ---
app.get('/api/employees', async (req, res) => {
  try {
    const employees = await Employee.find().populate('teams', 'name');
    res.json(employees);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/employees', async (req, res) => {
  try {
    const data = req.body;
    
    // Map skills properly (robust support for both strings and objects!)
    if (data.skills) {
      data.skills = data.skills.map(s => {
        const skillName = typeof s === 'string' ? s : s.skill;
        const proficiency = typeof s === 'string' ? 'Beginner' : (s.proficiency || 'Beginner');
        return {
          skill: skillName,
          proficiency: mapProficiency(proficiency),
          numericLevel: getNumericLevel(mapProficiency(proficiency))
        };
      });
    }

    // Check if empId already exists
    if (data.empId) {
      const existing = await Employee.findOne({ empId: data.empId });
      if (existing) {
        // If name matches (case-insensitive), merge their role, department, and skills
        if (existing.name.trim().toLowerCase() === data.name.trim().toLowerCase()) {
          if (data.role && data.role !== 'Unknown') existing.role = data.role;
          if (data.department && data.department !== 'General') existing.department = data.department;
          if (data.experienceLevel) existing.experienceLevel = data.experienceLevel;

          if (data.skills) {
            for (const newSkill of data.skills) {
              const skillIdx = existing.skills.findIndex(s => s.skill.toLowerCase() === newSkill.skill.toLowerCase());
              if (skillIdx > -1) {
                existing.skills[skillIdx].proficiency = newSkill.proficiency;
                existing.skills[skillIdx].numericLevel = newSkill.numericLevel;
              } else {
                existing.skills.push(newSkill);
              }
            }
          }
          await existing.save();
          return res.status(200).json(existing);
        } else {
          // Different name - throw a clear conflict error!
          return res.status(409).json({
            error: `Employee ID "${data.empId}" is already assigned to a different employee: "${existing.name}".`
          });
        }
      }
    }

    const emp = new Employee(data);
    await emp.save();
    res.status(201).json(emp);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.get('/api/employees/:id', async (req, res) => {
  try {
    const emp = await Employee.findById(req.params.id).populate('teams');
    if (!emp) return res.status(404).json({ error: 'Not found' });
    res.json(emp);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/employees/:id', async (req, res) => {
  try {
    const data = req.body;
    // Only map skills if present and is an array
    if (data.skills && Array.isArray(data.skills)) {
      data.skills = data.skills.map(s => ({
        skill: s.skill,
        proficiency: mapProficiency(s.proficiency),
        numericLevel: getNumericLevel(mapProficiency(s.proficiency))
      }));
    }
    // Use $set to only update provided fields
    const emp = await Employee.findByIdAndUpdate(
      req.params.id,
      { $set: data },
      { new: true, runValidators: false }
    );
    if (!emp) return res.status(404).json({ error: 'Not found' });
    res.json(emp);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.delete('/api/employees/:id', async (req, res) => {
  try {
    await Employee.findByIdAndDelete(req.params.id);
    res.json({ message: 'Deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- TEAMS CRUD ---
app.get('/api/teams', async (req, res) => {
  try {
    const teams = await Team.find().populate('leader').populate('project');
    // Get member count
    const teamsWithMembers = await Promise.all(teams.map(async t => {
      const members = await Employee.find({ teams: t._id });
      return { ...t.toObject(), memberCount: members.length };
    }));
    res.json(teamsWithMembers);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/teams', async (req, res) => {
  try {
    const { name, description, projects, project, members, leader } = req.body;

    if (leader) {
      const leaderEmp = await Employee.findById(leader);
      if (leaderEmp && (leaderEmp.experienceLevel || 'Mid-Level') === 'Junior') {
        return res.status(400).json({
          error: `Employee "${leaderEmp.name}" is a Junior and cannot be assigned as a team leader. Only experienced employees can lead.`
        });
      }
    }

    // Validate that none of the members are already assigned to any team
    if (members && Array.isArray(members)) {
      const alreadyAssigned = await Employee.find({
        _id: { $in: members },
        teams: { $exists: true, $ne: [] }
      });
      if (alreadyAssigned.length > 0) {
        return res.status(400).json({
          error: `The following employees are already assigned to other teams: ${alreadyAssigned.map(e => e.name).join(', ')}`
        });
      }
    }

    const team = new Team({ name, description, projects, project: project || undefined, leader: leader || undefined });
    await team.save();

    if (members && Array.isArray(members)) {
      // Add team ID to employees in the members list
      await Employee.updateMany(
        { _id: { $in: members } },
        { $addToSet: { teams: team._id } }
      );
    }

    res.status(201).json(team);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.get('/api/teams/:id', async (req, res) => {
  try {
    const team = await Team.findById(req.params.id).populate('leader').populate('project');
    const members = await Employee.find({ teams: req.params.id });
    if (!team) return res.status(404).json({ error: 'Not found' });
    res.json({ ...team.toObject(), members });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/teams/:id', async (req, res) => {
  try {
    const { name, description, projects, project, members, leader } = req.body;
    const teamId = req.params.id;

    if (leader) {
      const leaderEmp = await Employee.findById(leader);
      if (leaderEmp && (leaderEmp.experienceLevel || 'Mid-Level') === 'Junior') {
        return res.status(400).json({
          error: `Employee "${leaderEmp.name}" is a Junior and cannot be assigned as a team leader. Only experienced employees can lead.`
        });
      }
    }

    // Validate that none of the members are assigned to any OTHER team
    if (members && Array.isArray(members)) {
      const alreadyAssigned = await Employee.find({
        _id: { $in: members },
        teams: { $exists: true, $ne: [] }
      });
      const inOtherTeam = alreadyAssigned.filter(emp => 
        emp.teams.some(t => t.toString() !== teamId.toString())
      );
      if (inOtherTeam.length > 0) {
        return res.status(400).json({
          error: `The following employees are already assigned to other teams: ${inOtherTeam.map(e => e.name).join(', ')}`
        });
      }
    }

    const team = await Team.findByIdAndUpdate(
      teamId,
      { $set: { name, description, projects, project: project || null, leader: leader || null } },
      { new: true }
    ).populate('leader').populate('project');

    if (!team) return res.status(404).json({ error: 'Not found' });

    if (members && Array.isArray(members)) {
      // Remove team from employees not in the updated members list
      await Employee.updateMany(
        { _id: { $nin: members }, teams: teamId },
        { $pull: { teams: teamId } }
      );
      // Add team to employees in the updated members list
      await Employee.updateMany(
        { _id: { $in: members } },
        { $addToSet: { teams: teamId } }
      );
    }

    res.json(team);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.delete('/api/teams/:id', async (req, res) => {
  try {
    const teamId = req.params.id;
    await Team.findByIdAndDelete(teamId);
    // Remove this team ID from all employees
    await Employee.updateMany(
      { teams: teamId },
      { $pull: { teams: teamId } }
    );
    res.json({ message: 'Team deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- PROJECTS CRUD ---
app.get('/api/projects', async (req, res) => {
  try {
    const projects = await Project.find();
    res.json(projects);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/projects', async (req, res) => {
  try {
    const data = req.body;
    if (data.requiredSkills) {
      data.requiredSkills = data.requiredSkills.map(s => ({
        skill: s.skill,
        proficiency: s.proficiency,
        numericLevel: getNumericLevel(s.proficiency)
      }));
    }
    const project = new Project(data);
    await project.save();
    res.status(201).json(project);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.put('/api/projects/:id', async (req, res) => {
  try {
    const data = req.body;
    if (data.requiredSkills) {
      data.requiredSkills = data.requiredSkills.map(s => ({
        skill: s.skill,
        proficiency: s.proficiency,
        numericLevel: getNumericLevel(s.proficiency)
      }));
    }
    const project = await Project.findByIdAndUpdate(
      req.params.id,
      { $set: data },
      { new: true }
    );
    if (!project) return res.status(404).json({ error: 'Not found' });
    res.json(project);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.delete('/api/projects/:id', async (req, res) => {
  try {
    const projectId = req.params.id;
    await Project.findByIdAndDelete(projectId);
    // Clear project reference from any associated teams
    await Team.updateMany(
      { project: projectId },
      { $unset: { project: "" } }
    );
    res.json({ message: 'Project deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- COURSES & LEARNING CRUD ---
app.get('/api/courses', async (req, res) => {
  try {
    const courses = await Course.find().populate('enrolledEmployees.employee');
    res.json(courses);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/courses', async (req, res) => {
  try {
    const { title, description, targetSkill } = req.body;
    const course = new Course({ title, description, targetSkill, enrolledEmployees: [] });
    await course.save();
    res.status(201).json(course);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.post('/api/courses/:id/enroll', async (req, res) => {
  try {
    const { employeeId } = req.body;
    const course = await Course.findById(req.params.id);
    if (!course) return res.status(404).json({ error: 'Course not found' });
    
    // Check if already enrolled
    const exists = course.enrolledEmployees.some(e => e.employee.toString() === employeeId.toString());
    if (exists) {
      return res.status(400).json({ error: 'Employee is already enrolled in this course.' });
    }
    
    course.enrolledEmployees.push({ employee: employeeId, status: 'Enrolled' });
    await course.save();
    
    const populated = await Course.findById(req.params.id).populate('enrolledEmployees.employee');
    res.json(populated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.put('/api/courses/:id/enroll/:enrollId', async (req, res) => {
  try {
    const { status } = req.body;
    const course = await Course.findById(req.params.id);
    if (!course) return res.status(404).json({ error: 'Course not found' });
    
    const enrollment = course.enrolledEmployees.id(req.params.enrollId);
    if (!enrollment) return res.status(404).json({ error: 'Enrollment record not found' });
    
    const oldStatus = enrollment.status;
    enrollment.status = status;
    await course.save();
    
    // If status transitions to Completed, propagate skill to employee profile
    if (status === 'Completed' && oldStatus !== 'Completed') {
      const employee = await Employee.findById(enrollment.employee);
      if (employee) {
        const targetSkillLower = course.targetSkill.toLowerCase().trim();
        const skillIndex = employee.skills.findIndex(s => s.skill.toLowerCase().trim() === targetSkillLower);
        
        if (skillIndex === -1) {
          // Add skill as Advanced (numeric level 3)
          employee.skills.push({
            skill: course.targetSkill,
            proficiency: 'Advanced',
            numericLevel: 3
          });
          await employee.save();
        } else if (employee.skills[skillIndex].numericLevel < 3) {
          // Upgrade existing skill to Advanced if below level 3
          employee.skills[skillIndex].proficiency = 'Advanced';
          employee.skills[skillIndex].numericLevel = 3;
          await employee.save();
        }
      }
    }
    
    const populated = await Course.findById(req.params.id).populate('enrolledEmployees.employee');
    res.json(populated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.delete('/api/courses/:id', async (req, res) => {
  try {
    await Course.findByIdAndDelete(req.params.id);
    res.json({ message: 'Course deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- CSV UPLOAD ---
// --- CSV UPLOAD ---
app.post('/api/upload', upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).send('No file uploaded.');
  const results = [];
  
  const stream = fs.createReadStream(req.file.path);
  
  stream.on('error', (err) => {
    try { fs.unlinkSync(req.file.path); } catch (e) {}
    return res.status(500).json({ error: 'Failed to read uploaded file: ' + err.message });
  });

  stream
    .pipe(csv())
    .on('error', (err) => {
      try { fs.unlinkSync(req.file.path); } catch (e) {}
      return res.status(500).json({ error: 'Failed to parse CSV format: ' + err.message });
    })
    .on('data', (data) => results.push(data))
    .on('end', async () => {
      try {
        const employeesMap = new Map();
        const nameToEmpIdMap = new Map();

        console.log('--- NEW CSV UPLOAD ---');
        if (results.length > 0) {
          console.log('First parsed row keys:', Object.keys(results[0]));
          console.log('First parsed row values:', results[0]);
        }

        for (const row of results) {
          const norm = normalizeRow(row);

          const name = findValue(norm, ['employee name', 'name', 'employee_name', 'emp name', 'emp_name']) || '';
          
          // Skip completely empty or blank rows without an employee name
          if (!name || name.trim() === '') {
            continue;
          }

          let empId = findValue(norm, ['employee id', 'empid', 'emp id', 'employee_id', 'emp_id', 'id']);
          const role = findValue(norm, ['role', 'designation', 'job title', 'title', 'position', 'role_name']) || 'Unknown';
          const department = findValue(norm, ['department', 'dept', 'team', 'division']) || 'General';
          const skillName = findValue(norm, ['skill', 'skill name', 'skills', 'skill_name']);
          const rawProf = findValue(norm, ['proficiency level', 'proficiency', 'level', 'rating', 'score']) || '1';
          const rawExp = findValue(norm, ['experience_years', 'experience years', 'experience_level', 'experience', 'experiencelevel', 'exp_years', 'exp']);
          const experienceLevel = getExperienceLevel(rawExp, role);

          const proficiency = mapProficiency(rawProf);
          const numericLevel = getNumericLevel(proficiency);

          // If empId is missing, check or generate
          if (!empId) {
            if (nameToEmpIdMap.has(name)) {
              empId = nameToEmpIdMap.get(name);
            } else {
              empId = `EMP-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
              nameToEmpIdMap.set(name, empId);
            }
          } else {
            nameToEmpIdMap.set(name, empId);
          }

          if (!employeesMap.has(empId)) {
            employeesMap.set(empId, {
              empId,
              name,
              role,
              department,
              experienceLevel,
              skills: []
            });
          } else {
            // Aggregate info from subsequent rows if placeholder was used
            const entry = employeesMap.get(empId);
            if (role && role !== 'Unknown' && entry.role === 'Unknown') entry.role = role;
            if (department && department !== 'General' && entry.department === 'General') entry.department = department;
            if (experienceLevel && experienceLevel !== 'Mid-Level' && entry.experienceLevel === 'Mid-Level') entry.experienceLevel = experienceLevel;
          }

          if (skillName) {
            // Check if skill is already added in this batch, if so update/skip to avoid duplicate in the batch
            const existingSkillsInBatch = employeesMap.get(empId).skills;
            const skillIdx = existingSkillsInBatch.findIndex(s => s.skill.toLowerCase() === skillName.toLowerCase());
            if (skillIdx > -1) {
              existingSkillsInBatch[skillIdx].proficiency = proficiency;
              existingSkillsInBatch[skillIdx].numericLevel = numericLevel;
            } else {
              existingSkillsInBatch.push({ skill: skillName, proficiency, numericLevel });
            }
          }
        }

        // Validate that CSV is not empty
        if (results.length === 0 || employeesMap.size === 0) {
          try { fs.unlinkSync(req.file.path); } catch (e) {}
          return res.status(400).json({ error: 'The uploaded CSV file is empty or contains no valid employee records.' });
        }

        const empsToInsert = Array.from(employeesMap.values());

        // Validate that none of the employees already exist in the database (duplicate check)
        for (const e of empsToInsert) {
          // Check by employee ID
          const existingById = await Employee.findOne({ empId: e.empId });
          if (existingById) {
            try { fs.unlinkSync(req.file.path); } catch (err) {}
            return res.status(400).json({ error: `Employee ID "${e.empId}" (Name: ${e.name}) already exists in the system.` });
          }

          // Check by name (case-insensitive)
          if (e.name) {
            const sanitizedNameForRegex = e.name.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
            const existingByName = await Employee.findOne({ name: new RegExp('^' + sanitizedNameForRegex + '$', 'i') });
            if (existingByName) {
              try { fs.unlinkSync(req.file.path); } catch (err) {}
              return res.status(400).json({ error: `Employee with name "${e.name}" already exists in the system.` });
            }
          }
        }

        // Insert new employees
        for (const e of empsToInsert) {
          const newEmp = new Employee(e);
          await newEmp.save();
        }

        try { fs.unlinkSync(req.file.path); } catch (e) {}
        res.json({ message: 'Data successfully uploaded', count: empsToInsert.length });
      } catch (err) {
        try { fs.unlinkSync(req.file.path); } catch (e) {}
        res.status(500).json({ error: err.message });
      }
    });
});


// --- ANALYTICS & DASHBOARD ---
app.get('/api/analytics', async (req, res) => {
  try {
    const totalEmployees = await Employee.countDocuments();
    const totalTeams = await Team.countDocuments();
    const employees = await Employee.find();

    // Skill Aggregation
    const skillStats = {};
    employees.forEach(emp => {
      emp.skills.forEach(s => {
        if (!skillStats[s.skill]) skillStats[s.skill] = { count: 0, totalScore: 0, experts: [] };
        skillStats[s.skill].count += 1;
        skillStats[s.skill].totalScore += s.numericLevel;
        if (s.numericLevel >= 3) {
          skillStats[s.skill].experts.push(emp.name);
        }
      });
    });

    const allSkills = Object.keys(skillStats).map(skill => {
      const data = skillStats[skill];
      return {
        skill,
        avg_proficiency: data.totalScore / data.count,
        count: data.count,
        experts: data.experts
      };
    });

    // Strengths (avg >= 2.8)
    const strengths = allSkills.filter(s => s.avg_proficiency >= 2.8).sort((a, b) => b.avg_proficiency - a.avg_proficiency);

    // Weaknesses (avg < 2.2)
    const weaknesses = allSkills.filter(s => s.avg_proficiency < 2.2).sort((a, b) => a.avg_proficiency - b.avg_proficiency);

    // Single-Point Dependencies (Risk: only 1 expert)
    const dependencies = allSkills.filter(s => s.experts.length === 1);

    // Calculate Team-Specific Capabilities, Strengths & Weaknesses
    const teams = await Team.find().populate('leader').populate('project');
    const teamStats = await Promise.all(teams.map(async t => {
      const members = await Employee.find({ teams: t._id });
      const skillMap = {};
      
      members.forEach(emp => {
        emp.skills.forEach(s => {
          if (!skillMap[s.skill]) {
            skillMap[s.skill] = { skill: s.skill, totalScore: 0, count: 0, maxLevel: 0 };
          }
          skillMap[s.skill].totalScore += s.numericLevel;
          skillMap[s.skill].count += 1;
          if (s.numericLevel > skillMap[s.skill].maxLevel) {
            skillMap[s.skill].maxLevel = s.numericLevel;
          }
        });
      });

      const teamSkills = Object.keys(skillMap).map(skill => {
        const data = skillMap[skill];
        return {
          skill,
          avgProficiency: data.totalScore / data.count,
          maxLevel: data.maxLevel,
          count: data.count
        };
      });

      let teamStrengths = [];
      let teamWeaknesses = [];

      const getProfLabel = (lvl) => {
        const labels = { 4: 'Expert', 3: 'Advanced', 2: 'Intermediate', 1: 'Beginner' };
        return labels[lvl] || 'Beginner';
      };

      if (t.project && t.project.requiredSkills && t.project.requiredSkills.length > 0) {
        t.project.requiredSkills.forEach(reqSkill => {
          const teamSkillObj = teamSkills.find(s => s.skill.toLowerCase() === reqSkill.skill.toLowerCase());
          const reqLevel = reqSkill.numericLevel || (reqSkill.proficiency === 'Expert' ? 4 : reqSkill.proficiency === 'Advanced' ? 3 : reqSkill.proficiency === 'Intermediate' ? 2 : 1);
          
          if (teamSkillObj) {
            if (teamSkillObj.maxLevel >= reqLevel) {
              teamStrengths.push(`${reqSkill.skill} (Meets/exceeds project target of ${reqSkill.proficiency})`);
            } else {
              teamWeaknesses.push(`${reqSkill.skill} (Below project target of ${reqSkill.proficiency}: max is ${getProfLabel(teamSkillObj.maxLevel)})`);
            }
          } else {
            teamWeaknesses.push(`${reqSkill.skill} (Lacks skill: project requires ${reqSkill.proficiency})`);
          }
        });

        // Capture non-project strong skills as general strengths
        const otherStrengths = teamSkills
          .filter(s => {
            const isProjectReq = t.project.requiredSkills.some(ps => ps.skill.toLowerCase() === s.skill.toLowerCase());
            return !isProjectReq && (s.avgProficiency >= 2.5 || s.maxLevel >= 3);
          })
          .map(s => s.skill);
        teamStrengths = [...teamStrengths, ...otherStrengths];

      } else {
        teamStrengths = teamSkills
          .filter(s => s.avgProficiency >= 2.5 || s.maxLevel >= 3)
          .sort((a, b) => b.avgProficiency - a.avgProficiency)
          .map(s => s.skill);

        teamWeaknesses = teamSkills
          .filter(s => s.maxLevel <= 2)
          .sort((a, b) => a.avgProficiency - b.avgProficiency)
          .map(s => s.skill);
      }

      return {
        teamId: t._id,
        teamName: t.name,
        memberCount: members.length,
        projectName: t.project ? t.project.name : null,
        strengths: teamStrengths,
        weaknesses: teamWeaknesses,
        allSkills: teamSkills
      };
    }));

    res.json({
      overview: { totalEmployees, totalTeams, totalSkillsLogged: allSkills.length },
      strengths: strengths.slice(0, 10),
      weaknesses: weaknesses.slice(0, 10),
      dependencies,
      allSkills: allSkills.sort((a, b) => b.count - a.count),
      teamStats
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/ai-recommendations', async (req, res) => {
  try {
    const analysisData = req.body;
    const aiRecs = await getAiRecommendations(analysisData);
    res.json({ recommendations: aiRecs });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- AUTHENTICATION & APPROVAL ROUTES ---

// 1. Register User (enters 'pending' status)
app.post('/api/auth/register', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const cleanEmail = email.trim().toLowerCase();
    
    // Check domain restriction
    if (!cleanEmail.endsWith('@igsglobal.com') && !cleanEmail.endsWith('@igs-global.com') && !cleanEmail.endsWith('@igs.global')) {
      return res.status(403).json({ error: 'Access restricted. Only IGS Global corporate email addresses (e.g. name@igsglobal.com) are allowed.' });
    }


    // Check if email already registered
    const existingUser = await User.findOne({ email: cleanEmail });
    if (existingUser) {
      if (existingUser.status === 'rejected') {
        // If previously rejected, allow them to re-submit with status 'pending'
        existingUser.password = password;
        existingUser.status = 'pending';
        await existingUser.save();
        return res.json({ message: 'Registration request re-submitted. Pending Admin approval.', status: 'pending' });
      }
      return res.status(409).json({ error: 'This email address is already registered.' });
    }

    const newUser = new User({
      email: cleanEmail,
      password: password,
      role: 'Administrator',
      status: 'pending'
    });

    await newUser.save();
    res.status(201).json({ message: 'Registration request submitted. Pending Admin approval.', status: 'pending' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 2. Login User (checks status)
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: cleanEmail });

    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    if (user.password !== password) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    if (user.status === 'pending') {
      return res.status(403).json({ error: 'Your registration request is pending Admin approval.' });
    }

    if (user.status === 'rejected') {
      return res.status(403).json({ error: 'Your registration request has been rejected. Please contact HR.' });
    }

    res.json({
      uid: user._id,
      email: user.email,
      name: user.email.split('@')[0].toUpperCase(),
      role: user.role,
      initials: user.email.charAt(0).toUpperCase()
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 3. Check Registration Request Status
app.get('/api/auth/status', async (req, res) => {
  try {
    const { email } = req.query;
    if (!email) {
      return res.status(400).json({ error: 'Email query parameter is required.' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: cleanEmail });

    if (!user) {
      return res.status(404).json({ error: 'No registration request found for this email.' });
    }

    res.json({ email: user.email, status: user.status });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 4. Get Pending Requests (Admin Only)
app.get('/api/auth/pending', async (req, res) => {
  try {
    const pending = await User.find({ status: 'pending' }).select('-password');
    res.json(pending);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 5. Approve Request (Admin Only)
app.post('/api/auth/approve/:id', async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ error: 'Request not found.' });
    }
    user.status = 'approved';
    await user.save();
    res.json({ message: 'Request approved successfully.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 6. Reject Request (Admin Only)
app.post('/api/auth/reject/:id', async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ error: 'Request not found.' });
    }
    user.status = 'rejected';
    await user.save();
    res.json({ message: 'Request rejected.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(port, () => {
  console.log(`Backend server running on http://localhost:${port}`);
});
