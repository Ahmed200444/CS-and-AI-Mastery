// One place that turns a prepared split + a model spec into predictions and metrics.
import { logisticRegression } from './logistic.js';
import { knnClassifier } from './knn.js';
import { majorityBaseline } from './baseline.js';
import { classificationReport } from './metrics.js';

/**
 * fitClassifier(prep, { model: 'majority'|'logistic'|'knn', k=5, threshold=0.5, l2=0 })
 * -> { spec, model, trainPred, testPred, testProba|null, trainReport, testReport }
 */
export function fitClassifier(prep, spec) {
  const { model: kind, k = 5, threshold = 0.5, l2 = 0 } = spec;
  const { Xtrain, Xtest, ytrain, ytest } = prep;
  let model;
  let predict;
  let proba = null;
  if (kind === 'majority') {
    model = majorityBaseline.fit(ytrain);
    predict = (X) => model.predict(X);
  } else if (kind === 'logistic') {
    model = logisticRegression.fit(Xtrain, ytrain, { l2 });
    predict = (X) => model.predict(X, threshold);
    proba = (X) => model.predictProba(X);
  } else if (kind === 'knn') {
    model = knnClassifier.fit(Xtrain, ytrain, { k: Math.min(k, Xtrain.length) });
    predict = (X) => model.predict(X);
    proba = (X) => model.predictProba(X);
  } else {
    throw new Error(`Unknown model "${kind}".`);
  }
  const trainPred = predict(Xtrain);
  const testPred = predict(Xtest);
  return {
    spec: { model: kind, k, threshold, l2 }, model, trainPred, testPred,
    testProba: proba ? proba(Xtest) : null,
    trainReport: classificationReport(ytrain, trainPred),
    testReport: classificationReport(ytest, testPred),
  };
}
