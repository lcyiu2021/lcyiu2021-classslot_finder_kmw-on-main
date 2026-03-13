export const DAYS = ['A', 'B', 'C', 'D', 'E', 'F'];
export const PERIODS = [1, 2, 3, 4, 5, 6, 7];
export const CLASSES = [
  '1A', '1B', '1C', '1D',
  '2A', '2B', '2C', '2D',
  '3A', '3B', '3C', '3D',
  '4A', '4B', '4C', '4D',
  '5A', '5B', '5C', '5D',
  '6A', '6B', '6C', '6D'
];

export const SUBJECTS = ['中文', '英文', '數學', '常識', '音樂', '體育', '視藝', '電腦', '宗教'];

export const TEACHERS = [
  { id: 'T01', name: '陳大文' },
  { id: 'T02', name: '李小明' },
  { id: 'T03', name: '張三豐' },
  { id: 'T04', name: '王小玲' },
  { id: 'T05', name: '何美麗' },
  { id: 'T06', name: '林志強' },
  { id: 'T07', name: '黃建國' },
  { id: 'T08', name: '周杰倫' },
  { id: 'T09', name: '吳宗憲' },
  { id: 'T10', name: '鄭秀文' },
  { id: 'T11', name: '劉德華' },
  { id: 'T12', name: '郭富城' },
  { id: 'T13', name: '黎明' },
  { id: 'T14', name: '張學友' },
  { id: 'T15', name: '陳奕迅' },
  { id: 'T16', name: '容祖兒' },
  { id: 'T17', name: '楊千嬅' },
  { id: 'T18', name: '古巨基' },
  { id: 'T19', name: '李克勤' },
  { id: 'T20', name: '王菲' },
  { id: 'T21', name: '謝霆鋒' },
  { id: 'T22', name: '陳慧琳' },
  { id: 'T23', name: '梁詠琪' },
  { id: 'T24', name: '莫文蔚' },
  { id: 'T25', name: '張國榮' },
  { id: 'T26', name: '梅艷芳' },
  { id: 'T27', name: '譚詠麟' },
  { id: 'T28', name: '林子祥' },
  { id: 'T29', name: '葉蒨文' },
  { id: 'T30', name: '林憶蓮' },
];

export interface Lesson {
  day: string;
  period: number;
  teacherId: string;
  classId: string;
  subject: string;
}

// Generate a fixed mock schedule so it doesn't change on every render
// We use a simple seeded random or just a deterministic pattern
const generateSchedule = (): Lesson[] => {
  const schedule: Lesson[] = [];
  let seed = 1;
  const random = () => {
    const x = Math.sin(seed++) * 10000;
    return x - Math.floor(x);
  };

  for (const day of DAYS) {
    for (const period of PERIODS) {
      const availableTeachers = [...TEACHERS].sort(() => random() - 0.5);
      
      for (const cls of CLASSES) {
        const teacher = availableTeachers.pop();
        const subject = SUBJECTS[Math.floor(random() * SUBJECTS.length)];
        if (teacher) {
          schedule.push({
            day,
            period,
            teacherId: teacher.id,
            classId: cls,
            subject,
          });
        }
      }
    }
  }
  return schedule;
};

export const SCHEDULE = generateSchedule();
