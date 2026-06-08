const mongoose = require('mongoose');

const skillSchema = new mongoose.Schema({
  skill: { type: String, required: true },
  proficiency: { 
    type: String, 
    enum: ['Beginner', 'Intermediate', 'Advanced', 'Expert'],
    required: true
  },
  numericLevel: { type: Number, required: true } // 1-4 for calculations
});

const employeeSchema = new mongoose.Schema({
  empId: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  role: { type: String, required: true },
  department: { type: String },
  experienceLevel: { type: String },
  skills: [skillSchema],
  certifications: [{ type: String }],
  teams: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Team' }],
  availabilityStatus: { 
    type: String, 
    enum: ['Available', 'Unavailable', 'Assigned', 'On Leave'],
    default: 'Available'
  }
}, { timestamps: true });

const projectSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: { type: String },
  teamSizeRequired: { type: Number, required: true },
  requiredSkills: [skillSchema]
}, { timestamps: true });

const teamSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: { type: String },
  projects: [{ type: String }], // legacy array
  project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project' }, // new reference
  leader: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee' }
}, { timestamps: true });

const courseSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String },
  targetSkill: { type: String, required: true },
  enrolledEmployees: [{
    employee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee' },
    status: { type: String, enum: ['Enrolled', 'In Progress', 'Completed'], default: 'Enrolled' },
    assignedAt: { type: Date, default: Date.now }
  }]
}, { timestamps: true });

const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, default: 'Administrator' },
  status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' }
}, { timestamps: true });

const Employee = mongoose.model('Employee', employeeSchema);
const Team = mongoose.model('Team', teamSchema);
const Project = mongoose.model('Project', projectSchema);
const Course = mongoose.model('Course', courseSchema);
const User = mongoose.model('User', userSchema);

module.exports = { Employee, Team, Project, Course, User };
