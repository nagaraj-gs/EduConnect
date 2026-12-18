import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/Card';
import { Button } from './ui/Button';
import { Input } from './ui/Input';
import { Select } from './ui/Select';
import { Textarea } from './ui/Textarea';
import { Slider } from './ui/Slider';
import { postAI } from '../lib/ai';

// Define subjects by board/department
const schoolBoards = ["State Board", "CBSE"];
const engineeringDepartments = {
  "Computer Science": [
    "Data Structures", "Algorithms", "Operating Systems", "Database Systems", "Computer Networks",
    "Software Engineering"
  ],
  "Electronics & Communication": [
    "Signals and Systems", "Digital Electronics", "Microprocessors", "Communication Systems", "Control Systems"
  ],
  "Mechanical": [
    "Thermodynamics", "Fluid Mechanics", "Manufacturing Processes", "Machine Design", "Heat Transfer"
  ],
  "Civil": [
    "Structural Analysis", "Geotechnical Engineering", "Surveying", "Environmental Engineering",
    "Transportation Engineering"
  ],
  "Electrical": [
    "Electrical Machines", "Power Systems", "Control Systems", "Electromagnetics", "Power Electronics"
  ],
  "Other": []
};

const stateBoardSubjects = [
  "Mathematics", "Physics", "Chemistry", "Biology", "English", "Social Studies", "Computer Science"
];

const cbseSubjects = [
  "Mathematics", "Physics", "Chemistry", "Biology", "English", "Social Science", "Information Technology"
];

export function StudyPlanner() {
  const [boardType, setBoardType] = useState<'School' | 'Engineering'>('School');
  const [selectedBoard, setSelectedBoard] = useState<string>('');
  const [selectedDepartment, setSelectedDepartment] = useState<string>('');
  const [subjectsList, setSubjectsList] = useState<string[]>([]);
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>([]);
  const [weakAreas, setWeakAreas] = useState('');
  const [goal, setGoal] = useState('');
  const [availableHours, setAvailableHours] = useState(3);
  const [daysPerWeek, setDaysPerWeek] = useState(5);
  const [studyPlan, setStudyPlan] = useState<string>('');
  const [error, setError] = useState('');

  // Update subjects list when board or department changes
  const handleBoardTypeChange = (value: 'School' | 'Engineering') => {
    setBoardType(value);
    setSelectedBoard('');
    setSelectedDepartment('');
    setSubjectsList([]);
    setSelectedSubjects([]);
  };

  const handleBoardChange = (value: string) => {
    setSelectedBoard(value);
    if (value === "State Board") {
      setSubjectsList(stateBoardSubjects);
    } else if (value === "CBSE") {
      setSubjectsList(cbseSubjects);
    }
    setSelectedSubjects([]);
  };

  const handleDepartmentChange = (value: string) => {
    setSelectedDepartment(value);
    setSubjectsList(engineeringDepartments[value as keyof typeof engineeringDepartments] || []);
    setSelectedSubjects([]);
  };

  const handleSubjectChange = (subjects: string[]) => {
    setSelectedSubjects(subjects);
  };

  const generateStudyPlan = async () => {
    if (!goal.trim()) {
      alert("Please enter your goal (e.g., exam name or target date).");
      return;
    }
    if (selectedSubjects.length === 0) {
      alert("Please select at least one subject.");
      return;
    }

    const syllabusStr = selectedSubjects.join(", ");
    const weakStr = weakAreas.trim() || "None";

    const boardInfo = boardType === "School" 
      ? `School Board: ${selectedBoard}.`
      : `Engineering Department: ${selectedDepartment}.`;

    const prompt = `
      I am a student preparing for ${goal}.
      ${boardInfo}
      My syllabus includes the following subjects: ${syllabusStr}.
      My weak areas are: ${weakStr}.
      I can study ${availableHours} hours per day, ${daysPerWeek} days a week.
      Generate a weekly personalized study plan that dynamically adjusts based on my weak areas and missed tasks.
    `;

    try {
      const result = await postAI<{ plan: string }>('study-plan', { prompt });
      setStudyPlan(result.plan);
      setError('');
    } catch (error) {
      console.error('Error generating study plan:', error);
      setError(error instanceof Error ? error.message : 'Failed to generate study plan.');
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>📆 AI-Powered Personalized Study Planner</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">Education Type</label>
              <Select
                value={boardType}
                onValueChange={(value) => {
                  if (typeof value === 'string' && (value === 'School' || value === 'Engineering')) {
                    handleBoardTypeChange(value);
                  }
                }}
                options={[
                  { value: 'School', label: 'School' },
                  { value: 'Engineering', label: 'Engineering' }
                ]}
              />
            </div>

            {boardType === 'School' ? (
              <div>
                <label className="block text-sm font-medium mb-2">School Board</label>
                <Select
                  value={selectedBoard}
                  onValueChange={(value) => {
                    if (typeof value === 'string') handleBoardChange(value);
                  }}
                  options={schoolBoards.map(board => ({ value: board, label: board }))}
                />
              </div>
            ) : (
              <div>
                <label className="block text-sm font-medium mb-2">Engineering Department</label>
                <Select
                  value={selectedDepartment}
                  onValueChange={(value) => {
                    if (typeof value === 'string') handleDepartmentChange(value);
                  }}
                  options={Object.keys(engineeringDepartments).map(dept => ({ value: dept, label: dept }))}
                />
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Select Subjects</label>
            <Select
              value={selectedSubjects}
              onValueChange={(value) => {
                if (Array.isArray(value)) handleSubjectChange(value);
              }}
              options={subjectsList.map(subject => ({ value: subject, label: subject }))}
              multiple
              disabled={subjectsList.length === 0}
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Weak Areas</label>
            <Textarea
              value={weakAreas}
              onChange={(e) => setWeakAreas(e.target.value)}
              placeholder="Mention your weak topics or subjects..."
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Goal</label>
            <Input
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              placeholder="What is your goal? (e.g., exam name or target date)"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">
              Study Hours per Day: {availableHours}
            </label>
            <Slider
              value={availableHours}
              onChange={setAvailableHours}
              min={1}
              max={12}
              step={1}
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">
              Study Days per Week: {daysPerWeek}
            </label>
            <Slider
              value={daysPerWeek}
              onChange={setDaysPerWeek}
              min={1}
              max={7}
              step={1}
            />
          </div>

          <Button onClick={generateStudyPlan} className="w-full">
            Generate Study Plan
          </Button>

          {error && <p className="text-sm text-red-600" role="alert">{error}</p>}

          {studyPlan && (
            <div className="mt-6 p-4 bg-gray-50 rounded-lg">
              <h3 className="text-lg font-semibold mb-2">📘 Your Study Plan</h3>
              <div className="whitespace-pre-wrap">{studyPlan}</div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
} 