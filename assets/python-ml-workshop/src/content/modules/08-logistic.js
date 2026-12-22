// Workshop module content: plain text only. Code blocks mirror python/snippets/<snippet>.py and outputs are captured by python/run_all.py.
export default {
  id: 'logistic',
  title: 'Logistic regression: probabilities, thresholds, confusion matrix',
  minutes: 12,
  summary: 'Turn features into a probability of a busy day, choose a threshold on training data only, and read precision and recall from a confusion matrix.',
  objectives: [
    'Explain how a straight-line score becomes a probability through the sigmoid.',
    'Read a confusion matrix and compute accuracy, precision, recall and F1.',
    'Explain why 0.5 is a default and not a law, and how to pick a threshold without touching the test set.',
    'Explain why accuracy alone misleads when one class is rare.',
  ],
  blocks: [
    {
      type: 'text',
      id: 'sigmoid',
      title: 'From a score to a probability',
      body: `Logistic regression is the classifier of this module despite its name. It computes a straight-line **score** from the features, exactly like linear regression, and squeezes it through the **sigmoid** \`1 / (1 + e^(-score))\` into a number between 0 and 1: the estimated probability of a busy day. A **threshold** then turns the probability into a decision: at or above the threshold, say busy.

The features are first imputed (median of train) and scaled (mean and spread of train), so that the learned coefficients are comparable. All of that is fitted on the training rows only.`,
      bullets: [
        'Score: a weighted sum of the features',
        'Sigmoid squeezes it into 0 to 1: a probability',
        'Threshold turns probability into yes or no',
        'Imputer, scaler and model are fitted on TRAIN only',
      ],
    },
    {
      type: 'diagram',
      id: 'sigmoid-diagram',
      name: 'sigmoid-threshold',
      caption: 'The sigmoid maps any score to a probability; the threshold cuts it into two decisions.',
      alt: 'An S-shaped curve rising from 0 to 1 with a horizontal line marking the threshold and the two decision regions.',
    },
    {
      type: 'code',
      id: 'logreg-code',
      title: 'Fit, predict, and count the four outcomes',
      lang: 'python',
      snippet: '17_logreg_fit',
      code: `import numpy as np
import pandas as pd
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, confusion_matrix, f1_score, precision_score, recall_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

df = pd.read_csv("data/cafe_days.csv")
FEATURES = ["temp_c", "rain_mm", "promo", "event", "is_weekend", "morning_visitors"]
X_train, X_test, y_train, y_test = train_test_split(
    df[FEATURES], df["busy"], test_size=0.25, random_state=42)

model = make_pipeline(SimpleImputer(strategy="median"), StandardScaler(), LogisticRegression(max_iter=1000))
model.fit(X_train, y_train)                      # imputer, scaler and model all learn from TRAIN only
pred = model.predict(X_test)
tn, fp, fn, tp = confusion_matrix(y_test, pred).ravel()
print("confusion matrix  TN:", tn, " FP:", fp, " FN:", fn, " TP:", tp)
print("accuracy :", round(accuracy_score(y_test, pred), 3))
print("precision:", round(precision_score(y_test, pred), 3), "= TP / (TP + FP) =", tp, "/", tp + fp)
print("recall   :", round(recall_score(y_test, pred), 3), "= TP / (TP + FN) =", tp, "/", tp + fn)
print("F1       :", round(f1_score(y_test, pred), 3))

# The model outputs a probability first; the 0.5 cut-off turns it into a class.
proba = model.predict_proba(X_test)[:, 1]
print("first three probabilities:", proba[:3].round(3))
z = model[-1].decision_function(model[:-1].transform(X_test))[:3]   # the straight-line score
print("sigmoid of the score     :", (1 / (1 + np.exp(-z))).round(3))
print("scaled coefficients:", dict(zip(FEATURES, model[-1].coef_[0].round(2).tolist())))`,
      output: `confusion matrix  TN: 40  FP: 5  FN: 1  TP: 29
accuracy : 0.92
precision: 0.853 = TP / (TP + FP) = 29 / 34
recall   : 0.967 = TP / (TP + FN) = 29 / 30
F1       : 0.906
first three probabilities: [0.008 0.004 1.   ]
sigmoid of the score     : [0.008 0.004 1.   ]
scaled coefficients: {'temp_c': 0.11, 'rain_mm': -0.11, 'promo': 0.88, 'event': 0.35, 'is_weekend': 0.79, 'morning_visitors': 3.46}`,
      note: 'The last lines show that the probability is exactly the sigmoid of the straight-line score. The coefficients are for scaled features, so they can be compared with each other.',
      run: true,
    },
    {
      type: 'diagram',
      id: 'confusion-matrix-diagram',
      name: 'confusion-matrix',
      caption: 'Each test day falls in one of four cells: true or false, positive or negative.',
      alt: 'A two by two grid of predicted against actual classes labelled true negative, false positive, false negative and true positive.',
    },
    {
      type: 'text',
      id: 'reading-matrix',
      title: 'Reading the four cells',
      body: `In the run on the test days: 40 true negatives, 5 false positives (called busy, was not), 1 false negative (called quiet, was busy) and 29 true positives. From these: **accuracy** 0.92 is all correct answers out of all days; **precision** 0.853 is 29 of the 34 days we called busy; **recall** 0.967 is 29 of the 30 busy days we caught; **F1** 0.906 balances precision and recall.

Which cell hurts more depends on the cafe. Missing a busy day (false negative) might mean too little staff; a false alarm costs a bit of extra staff.`,
      bullets: [
        'TN 40, FP 5, FN 1, TP 29',
        'Precision: of the days we called busy, how many were',
        'Recall: of the busy days, how many we caught',
        'F1 balances the two',
      ],
    },
    {
      type: 'lab',
      id: 'logreg-lab-block',
      labId: 'logreg-lab',
      title: 'Logistic regression lab',
      intro: 'Fit the model on the training days, move the threshold and watch the confusion matrix and metrics change.',
      steps: [
        'Read the four cells at threshold 0.5 for the validation days and compute precision and recall by hand.',
        'Lower the threshold: which of the four cells grow, and which shrink?',
        'Raise the threshold to 0.9 and compare recall and precision with their values at 0.5.',
      ],
      expect: 'Moving the threshold trades precision against recall; no setting wins both. Browser numbers differ slightly from the Python run because the lab uses its own split.',
    },
    {
      type: 'text',
      id: 'thresholds',
      title: 'The threshold is a decision, not a constant',
      body: `The default of 0.5 is only a convention. The right cut-off depends on the costs of the two mistakes. But you must **choose it without the test set**: otherwise you tune to the test days and the final score is no longer an honest grade.

The script gets a probability for every training day from a model that did not see that day (5-fold cross-validation), then tries several cut-offs.`,
      bullets: [
        '0.5 is a default, not sacred',
        'Choose it on train or cross-validation, never on test',
        'Lower: more days flagged, higher recall, lower precision',
        'Higher: fewer flagged, higher precision, lower recall',
      ],
    },
    {
      type: 'code',
      id: 'threshold-code',
      title: 'Trade precision against recall without opening the test set',
      lang: 'python',
      snippet: '18_threshold',
      code: `import pandas as pd
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, precision_score, recall_score
from sklearn.model_selection import cross_val_predict, train_test_split
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

df = pd.read_csv("data/cafe_days.csv")
FEATURES = ["temp_c", "rain_mm", "promo", "event", "is_weekend", "morning_visitors"]
X_train, X_test, y_train, y_test = train_test_split(
    df[FEATURES], df["busy"], test_size=0.25, random_state=42)
model = make_pipeline(SimpleImputer(strategy="median"), StandardScaler(), LogisticRegression(max_iter=1000))

# Probabilities for every TRAIN day, each predicted by a model that did not see that day (5-fold).
# We study the cut-off here, so the test set stays closed.
proba = cross_val_predict(model, X_train, y_train, cv=5, method="predict_proba")[:, 1]

print("threshold  flagged  accuracy  precision  recall   (train days, out-of-fold)")
for threshold in [0.2, 0.35, 0.5, 0.65, 0.8]:
    pred = (proba >= threshold).astype(int)      # our own cut-off instead of the default 0.5
    print(f"{threshold:>9}  {pred.sum():>7}  {accuracy_score(y_train, pred):8.3f}  "
          f"{precision_score(y_train, pred, zero_division=0):9.3f}  {recall_score(y_train, pred):6.3f}")`,
      output: `threshold  flagged  accuracy  precision  recall   (train days, out-of-fold)
      0.2      134     0.853      0.769   0.981
     0.35      115     0.902      0.861   0.943
      0.5       99     0.920      0.939   0.886
     0.65       90     0.898      0.956   0.819
      0.8       79     0.876      0.987   0.743`,
      run: true,
    },
    {
      type: 'callout',
      id: 'threshold-not-sacred',
      tone: 'why',
      title: 'Reading the table',
      body: 'At 0.2 almost everything is flagged (134 days) and recall is 0.981 but precision only 0.769. At 0.8 only 79 days are flagged: precision 0.987 but recall 0.743. Accuracy is highest in the middle, at 0.5 here, but a cafe that hates empty shifts might pick a lower threshold on purpose. The decision is about costs, not about the number 0.5.',
    },
    {
      type: 'callout',
      id: 'accuracy-trap',
      tone: 'warn',
      title: 'Accuracy hides rare events',
      body: 'Busy days are 45 percent of this dataset, so accuracy is fairly informative here. If the target were the 7 percent of very busy days, always answering "no" would score about 93 percent and find none. Look at recall and precision whenever one class is rare, and compare with the baseline.',
    },
    {
      type: 'links',
      id: 'logistic-links',
      title: 'Go deeper in the course lessons',
      items: [
        {
          course: 'ai-ml',
          lesson: 'ml-classification',
          label: 'Classification',
          why: 'Logistic regression and decision thresholds in context.',
        },
        {
          course: 'ai-ml',
          lesson: 'ml-metrics',
          label: 'Metrics',
          why: 'Precision, recall, F1 and when to choose which.',
        },
      ],
    },
    {
      type: 'quiz',
      id: 'logistic-quiz',
      questions: [
        {
          q: 'A model flags 34 days as busy and 29 of them truly are. What is its precision?',
          choices: ['29 divided by 30', '29 divided by 75', '34 divided by 75', '29 divided by 34'],
          answer: 3,
          explain: 'Precision looks at the days we flagged: how many of the 34 were right, 29 of 34 = 0.853. Dividing by the 30 truly busy days is recall, which answers a different question.',
        },
        {
          q: 'You lower the threshold from 0.5 to 0.2. What happens?',
          choices: [
            'Fewer days are flagged and precision rises',
            'More days are flagged and recall tends to rise while precision falls',
            'Nothing, the model is unchanged',
            'Accuracy always rises',
          ],
          answer: 1,
          explain: 'A lower bar lets more days through, so you catch more busy days (recall up) but also more false alarms (precision down). The model itself is the same; only the decision rule changes. Accuracy does not always rise; here it fell from 0.920 to 0.853 on the training days.',
        },
        {
          q: 'A colleague picks the threshold that scores best on the test set. What is wrong?',
          choices: [
            'Nothing, the test set exists to be used',
            'The threshold must always be 0.5',
            'The test score is now optimistic because the test set helped choose the setting',
            'Thresholds cannot be tuned',
          ],
          answer: 2,
          explain: 'Once the test set influences a choice, it stops being an unseen grade. Choose on train or cross-validation, then open the test set once. Thresholds can be tuned; the trouble is where.',
        },
        {
          q: 'A model that always predicts "not very busy" has 93.3 percent accuracy on a 7 percent positive class. What is its recall?',
          choices: ['0.0', '0.933', '0.07', '1.0'],
          answer: 0,
          explain: 'It never says "very busy", so it catches none of the real positives: recall is 0. The high accuracy comes entirely from the negatives. That is why accuracy alone misleads on imbalanced data.',
        },
      ],
    },
    {
      type: 'exercise',
      id: 'logistic-exercise',
      prompt: 'Choose the highest threshold whose out-of-fold recall on the TRAIN days is at least 0.9, using `cross_val_predict`. Then fit the model on all training days and report the test recall and precision once at that threshold.',
      starter: `import numpy as np
import pandas as pd
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import precision_score, recall_score
from sklearn.model_selection import cross_val_predict, train_test_split
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

df = pd.read_csv("data/cafe_days.csv")
FEATURES = ["temp_c", "rain_mm", "promo", "event", "is_weekend", "morning_visitors"]
`,
      hints: [
        '`cross_val_predict(model, X_train, y_train, cv=5, method="predict_proba")` gives probabilities for train rows without leakage.',
        'Loop thresholds with `np.arange(0.05, 0.96, 0.05)` and keep the last one that passes.',
        'Only after choosing, call `model.fit(X_train, y_train)` and look at the test set once.',
      ],
      solution: `import numpy as np
import pandas as pd
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import precision_score, recall_score
from sklearn.model_selection import cross_val_predict, train_test_split
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

df = pd.read_csv("data/cafe_days.csv")
FEATURES = ["temp_c", "rain_mm", "promo", "event", "is_weekend", "morning_visitors"]
X_train, X_test, y_train, y_test = train_test_split(df[FEATURES], df["busy"], test_size=0.25, random_state=42)
model = make_pipeline(SimpleImputer(strategy="median"), StandardScaler(), LogisticRegression(max_iter=1000))

# Choose the threshold from out-of-fold probabilities on TRAIN only.
oof = cross_val_predict(model, X_train, y_train, cv=5, method="predict_proba")[:, 1]
best = None
for threshold in np.arange(0.05, 0.96, 0.05):
    if recall_score(y_train, oof >= threshold) >= 0.9:
        best = round(float(threshold), 2)          # keep the highest threshold that still gets recall >= 0.9
print("threshold chosen on train:", best)

model.fit(X_train, y_train)
pred = model.predict_proba(X_test)[:, 1] >= best   # the test set is opened once, here
print("test recall   :", round(recall_score(y_test, pred), 3))
print("test precision:", round(precision_score(y_test, pred), 3))`,
      selfCheck: 'The threshold chosen on train is 0.4; on the test days the recall is 0.967 and the precision 0.829. The test numbers were not used to pick 0.4.',
    },
  ],
};
