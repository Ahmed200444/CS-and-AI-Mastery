// Written map: workshop concept -> new lab in this workshop -> existing full lessons on the site.
// Rendered in the workshop's About view and in PYTHON_ML_WORKSHOP_COVERAGE.md; checked by the contract test.
const L = {
  python: (lesson, label) => ({ course: 'python', lesson, label }),
  ds: (lesson, label) => ({ course: 'data-science', lesson, label }),
  ml: (lesson, label) => ({ course: 'ai-ml', lesson, label }),
  math: (lesson, label) => ({ course: 'practical-math-ml', lesson, label }),
};

export default [
  { concept: '120-minute lesson structure', module: 'welcome', labs: [], feature: 'Timeline ruler', lessons: [] },
  { concept: 'Python values and type sorter', module: 'python-basics', labs: ['types-lab'], lessons: [L.python('python-variables-types', 'Variables and types')] },
  { concept: 'Lists and dictionaries', module: 'python-basics', labs: ['types-lab'], lessons: [L.python('py-lists', 'Lists'), L.python('py-dicts', 'Dictionaries')] },
  { concept: 'Loops, conditions and functions, traced', module: 'python-basics', labs: ['loop-trace'], lessons: [L.python('py-loops', 'Loops'), L.python('python-control-flow', 'Control flow'), L.python('python-functions-basics', 'Functions')] },
  { concept: 'NumPy vectorization', module: 'numpy', labs: ['vector-lab'], lessons: [L.ds('ds-numpy', 'NumPy')] },
  { concept: 'DataFrame masks and filtering', module: 'pandas-basics', labs: ['mask-lab'], lessons: [L.ds('ds-pandas', 'pandas')] },
  { concept: 'Impact of filling missing values', module: 'pandas-basics', labs: ['missing-groupby-lab'], lessons: [L.ds('ds-cleaning', 'Data cleaning')] },
  { concept: 'Groupby: split, apply, combine', module: 'pandas-basics', labs: ['missing-groupby-lab'], lessons: [L.ds('ds-pandas', 'pandas')] },
  { concept: 'Matplotlib and exploratory analysis', module: 'matplotlib', labs: ['plot-lab'], lessons: [L.ds('ds-eda', 'Exploratory data analysis'), L.ds('ds-viz-communication', 'Visual communication')] },
  { concept: 'Classification or regression', module: 'ml-pipeline', labs: [], diagram: 'class-vs-reg', lessons: [L.ml('aiml-supervised-learning', 'Supervised learning')] },
  { concept: 'Features and labels', module: 'ml-pipeline', labs: ['split-lab'], lessons: [L.ds('ds-feature-prep', 'Feature preparation'), L.math('pmm-model-function', 'A model as a function')] },
  { concept: 'Seeded held-out split', module: 'ml-pipeline', labs: ['split-lab'], lessons: [L.ml('ml-splits', 'Data splits')] },
  { concept: 'Underfitting and overfitting', module: 'ml-pipeline', labs: ['fit-lab'], lessons: [L.ml('ml-overfitting', 'Overfitting')] },
  { concept: 'Linear regression: live fit, errors, metrics', module: 'linear-regression', labs: ['linreg-lab'], lessons: [L.ml('ml-regression', 'Regression'), L.math('pmm-loss-gradients', 'Loss and gradients')] },
  { concept: 'Logistic regression: sigmoid and threshold', module: 'logistic', labs: ['logreg-lab'], lessons: [L.ml('ml-classification', 'Classification')] },
  { concept: 'Confusion matrix and the cost of mistakes', module: 'logistic', labs: ['logreg-lab'], lessons: [L.ml('ml-metrics', 'Metrics')] },
  { concept: 'KNN: distance and K', module: 'knn-scaling', labs: ['knn-lab'], lessons: [L.math('pmm-vectors-similarity', 'Vectors and similarity')] },
  { concept: 'Scaling fitted on training data only', module: 'knn-scaling', labs: ['scaling-leak-lab'], lessons: [L.ds('ds-model-preprocessing', 'Preprocessing for models'), L.ml('ml-tuning-leakage', 'Tuning and leakage')] },
  { concept: 'Comparing the three methods on proper tasks', module: 'compare-practice', labs: ['compare-lab'], lessons: [L.ml('ml-metrics', 'Metrics')] },
  { concept: 'Pipeline order', module: 'ml-pipeline', labs: [], diagram: 'pipeline', lessons: [L.ds('ds-model-preprocessing', 'Preprocessing for models')] },
  { concept: 'Final synthetic classifier challenge', module: 'compare-practice', labs: ['practice-lab'], lessons: [L.ml('ml-feature-eng', 'Feature engineering')] },
];
