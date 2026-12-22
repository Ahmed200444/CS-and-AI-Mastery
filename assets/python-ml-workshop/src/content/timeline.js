// The workshop clock: 120 minutes exactly, with a 5-minute break after Matplotlib.
const base = [
  { id: 'welcome', title: 'Welcome and the plan', minutes: 5 },
  { id: 'python-basics', title: 'Python basics', minutes: 15 },
  { id: 'numpy', title: 'NumPy', minutes: 10 },
  { id: 'pandas-basics', title: 'pandas', minutes: 18 },
  { id: 'matplotlib', title: 'Matplotlib', minutes: 7 },
  { id: 'break', title: 'Break', minutes: 5, break: true, activity: 'Stand up, drink some water, look away from the screen. Optional: skim the data table once more and guess which column best predicts a busy day.' },
  { id: 'ml-pipeline', title: 'The machine-learning pipeline', minutes: 12 },
  { id: 'linear-regression', title: 'Linear regression', minutes: 12 },
  { id: 'logistic', title: 'Logistic regression', minutes: 12 },
  { id: 'knn-scaling', title: 'KNN and scaling', minutes: 12 },
  { id: 'compare-practice', title: 'Compare and practise', minutes: 12 },
];

let clock = 0;
const timeline = base.map((entry) => {
  const withStart = Object.freeze({ ...entry, start: clock });
  clock += entry.minutes;
  return withStart;
});

export const TOTAL_MINUTES = clock; // 120
export default Object.freeze(timeline);
