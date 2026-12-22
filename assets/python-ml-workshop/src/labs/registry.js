// Lab registry: id -> { title, kind, summary, load }. Each lab module exports mount(host, ctx) -> { destroy() }.
export const labs = {
  'types-lab': { title: 'Types lab', kind: 'toy', summary: 'Check Python types, operators and CSV cell types, and sort values into types.', load: () => import('./types-lab.js') },
  'loop-trace': { title: 'Loop trace', kind: 'toy', summary: 'Step through loops, conditions and a function call line by line.', load: () => import('./loop-trace.js') },
  'vector-lab': { title: 'Vector lab', kind: 'toy', summary: 'Whole-array arithmetic and broadcasting on real columns.', load: () => import('./vector-lab.js') },
  'mask-lab': { title: 'Mask lab', kind: 'toy', summary: 'Build boolean masks and see which rows are kept.', load: () => import('./mask-lab.js') },
  'missing-groupby-lab': { title: 'Missing values and groupby', kind: 'toy', summary: 'Compare fill policies and summarise by group.', load: () => import('./missing-groupby-lab.js') },
  'plot-lab': { title: 'Plot lab', kind: 'toy', summary: 'Scatter, line, histogram and bar charts with table versions.', load: () => import('./plot-lab.js') },
  'split-lab': { title: 'Split lab', kind: 'toy', summary: 'A seeded train and test split you can inspect.', load: () => import('./split-lab.js') },
  'fit-lab': { title: 'Fit lab', kind: 'trained', summary: 'Polynomial degree against training and test error.', load: () => import('./fit-lab.js') },
  'linreg-lab': { title: 'Linear regression lab', kind: 'mixed', summary: 'A hand-set line against the least-squares line, with metrics.', load: () => import('./linreg-lab.js') },
  'logreg-lab': { title: 'Logistic regression lab', kind: 'mixed', summary: 'A hand-set sigmoid and a trained logistic model with a threshold.', load: () => import('./logreg-lab.js') },
  'knn-lab': { title: 'KNN lab', kind: 'trained', summary: 'Classify one day by its nearest neighbours, scaled or not.', load: () => import('./knn-lab.js') },
  'scaling-leak-lab': { title: 'Scaling leak lab', kind: 'trained', summary: 'Scale with training rows only against all rows.', load: () => import('./scaling-leak-lab.js') },
  'compare-lab': { title: 'Compare lab', kind: 'trained', summary: 'Compare classifiers fairly and score regression separately.', load: () => import('./compare-lab.js') },
  'practice-lab': { title: 'Practice classifier', kind: 'trained', summary: 'Choose features and a model, tune on validation, test once.', load: () => import('./practice-lab.js') },
};
