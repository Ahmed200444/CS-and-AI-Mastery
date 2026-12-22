// Diagram registry: name -> (opts) => SVGElement. Each diagram lives in a small module.
import { pipeline, splitBar } from './pipeline.js';
import { biasVariance, mseResiduals } from './fit.js';
import { sigmoidThreshold, confusionMatrix, classVsReg } from './classify.js';
import { knnVote } from './knn.js';
import { leakage, broadcast, maskFilter, dfAnatomy, groupbyFlow } from './data.js';

export const diagrams = {
  pipeline: () => pipeline(),
  'split-bar': () => splitBar(),
  'bias-variance': () => biasVariance(),
  'mse-residuals': () => mseResiduals(),
  'sigmoid-threshold': () => sigmoidThreshold(),
  'confusion-matrix': () => confusionMatrix(),
  'knn-vote': () => knnVote(),
  leakage: () => leakage(),
  broadcast: () => broadcast(),
  'mask-filter': () => maskFilter(),
  'df-anatomy': () => dfAnatomy(),
  'groupby-flow': () => groupbyFlow(),
  'class-vs-reg': () => classVsReg(),
};
