// Content entry point: { modules, timeline }. All text is plain; only `code` and **bold** are inline markup.
import welcome from './modules/01-welcome.js';
import pythonBasics from './modules/02-python-basics.js';
import numpy from './modules/03-numpy.js';
import pandasBasics from './modules/04-pandas-basics.js';
import matplotlib from './modules/05-matplotlib.js';
import mlPipeline from './modules/06-ml-pipeline.js';
import linearRegression from './modules/07-linear-regression.js';
import logistic from './modules/08-logistic.js';
import knnScaling from './modules/09-knn-scaling.js';
import comparePractice from './modules/10-compare-practice.js';
import timeline from './timeline.js';

export const modules = [welcome, pythonBasics, numpy, pandasBasics, matplotlib, mlPipeline, linearRegression, logistic, knnScaling, comparePractice];
export { timeline };
export default { modules, timeline };
