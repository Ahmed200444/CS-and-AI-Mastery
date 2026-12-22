// Workshop module content: plain text only. Code blocks mirror python/snippets/<snippet>.py and outputs are captured by python/run_all.py.
export default {
  id: 'knn-scaling',
  title: 'K-nearest neighbours and feature scaling',
  minutes: 12,
  summary: 'Classify a day by the votes of its closest training days, see how k and scaling change the answer, and keep the scaler away from the test rows.',
  objectives: [
    'Explain how KNN uses distance and a vote among k neighbours.',
    'Describe what a very small k and a very large k do.',
    'Explain why distance-based models need scaled features, and why scaling is not a guaranteed improvement.',
    'Fit the scaler on the training rows only, and say what goes wrong otherwise.',
  ],
  blocks: [
    {
      type: 'text',
      id: 'knn-idea',
      title: 'Ask the nearest days',
      body: `KNN has almost no learning step. To classify a new day it measures the **distance** to every training day, takes the **k closest** and lets them vote: if most were busy, predict busy. With k = 1 the nearest single day decides, so the model follows every quirk of the training data. With a large k the vote is smooth, and in the extreme every prediction is just the majority class.

Because the training score of k = 1 is trivially perfect (each training day is its own nearest neighbour), only the test score is informative.`,
      bullets: [
        'Measure distance to every training day',
        'The k closest vote',
        'k = 1: follows every quirk, train score always 1.0',
        'Large k: smooth, eventually just the majority class',
      ],
    },
    {
      type: 'diagram',
      id: 'knn-vote-diagram',
      name: 'knn-vote',
      caption: 'A new point takes the majority class among its k nearest training points.',
      alt: 'A scatter of two classes with a new point at the centre, a circle around its nearest neighbours and a majority vote.',
    },
    {
      type: 'code',
      id: 'knn-code',
      title: 'Training and test accuracy for different k',
      lang: 'python',
      snippet: '19_knn_k',
      code: `import pandas as pd
from sklearn.impute import SimpleImputer
from sklearn.model_selection import train_test_split
from sklearn.neighbors import KNeighborsClassifier
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

df = pd.read_csv("data/cafe_days.csv")
FEATURES = ["temp_c", "rain_mm", "promo", "event", "is_weekend", "morning_visitors"]
X_train, X_test, y_train, y_test = train_test_split(
    df[FEATURES], df["busy"], test_size=0.25, random_state=42)

print("k   train accuracy   test accuracy")
for k in [1, 3, 5, 9, 15, 25, 51]:
    knn = make_pipeline(SimpleImputer(strategy="median"), StandardScaler(),
                        KNeighborsClassifier(n_neighbors=k))
    knn.fit(X_train, y_train)
    print(f"{k:<3} {knn.score(X_train, y_train):14.3f} {knn.score(X_test, y_test):15.3f}")`,
      output: `k   train accuracy   test accuracy
1            1.000           0.893
3            0.942           0.907
5            0.920           0.867
9            0.898           0.907
15           0.862           0.867
25           0.862           0.867
51           0.853           0.867`,
      note: 'With 75 test days, one day is worth 1.3 points of accuracy, so differences of 0.02 are noise. Read the gap between the columns, not the third decimal.',
      run: true,
    },
    {
      type: 'lab',
      id: 'knn-lab-block',
      labId: 'knn-lab',
      title: 'KNN lab',
      intro: 'Pick a day, see its nearest neighbours and watch the vote change as k changes.',
      steps: [
        'Set k to 1 and note which single day decides.',
        'Raise k and watch the vote and the predicted class.',
        'Find a day whose prediction flips between two values of k.',
      ],
      expect: 'With k = 1 a single neighbour decides. A larger k averages more days, so one unusual day matters less. The lab trains on its own split, so counts differ from the Python run.',
    },
    {
      type: 'text',
      id: 'scaling',
      title: 'Distance needs comparable units',
      body: `Distance adds up differences across features. \`morning_visitors\` ranges from 56 to 231, while \`promo\` is 0 or 1. Without scaling, visitors dominate every distance and promo is almost invisible. **Standard scaling** subtracts each feature's mean and divides by its standard deviation, so each feature has mean 0 and spread 1.

Scaling is not a guaranteed win. It changes **what the model pays attention to**: it gives noisy features such as rain the same say as strong ones such as visitors. In the run below the unscaled model scores higher on the test days (0.928 against 0.855) because the single most useful feature happens to be the one with the largest range. Treat that as a reminder to compare, not as a rule.`,
      bullets: [
        'Features with big ranges dominate distances',
        'Standard scaling: subtract the mean, divide by the std',
        'Scaling changes what the model attends to',
        'It may help, hurt or change little: compare honestly',
      ],
    },
    {
      type: 'code',
      id: 'scaling-code',
      title: 'Does scaling matter, and where to fit the scaler',
      lang: 'python',
      snippet: '20_scaling_leak',
      code: `import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.neighbors import KNeighborsClassifier
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

FEATURES = ["temp_c", "rain_mm", "promo", "event", "is_weekend", "morning_visitors"]
df = pd.read_csv("data/cafe_days.csv").dropna(subset=FEATURES)     # drop the 27 incomplete days: this demo is only about the scaler
X = df[FEATURES]
y = df["busy"]
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.25, random_state=42)

# 1) Does scaling matter for distance-based models?
raw = KNeighborsClassifier(n_neighbors=5).fit(X_train, y_train)
scaled = make_pipeline(StandardScaler(), KNeighborsClassifier(n_neighbors=5)).fit(X_train, y_train)
print("k=5 test accuracy, no scaling  :", round(raw.score(X_test, y_test), 3))
print("k=5 test accuracy, with scaling:", round(scaled.score(X_test, y_test), 3))

# 2) WRONG: fit the scaler on all 300 days, test days included.
wrong_scaler = StandardScaler().fit(X)
# RIGHT: fit the scaler on the training days only, then reuse it on the test days.
right_scaler = StandardScaler().fit(X_train)
print("mean of morning_visitors the scaler used   wrong:", round(wrong_scaler.mean_[5], 2),
      " right:", round(right_scaler.mean_[5], 2))

for name, scaler in [("wrong (all data)", wrong_scaler), ("right (train only)", right_scaler)]:
    knn = KNeighborsClassifier(n_neighbors=5).fit(scaler.transform(X_train), y_train)
    print(f"test accuracy with scaler fitted on {name}: {knn.score(scaler.transform(X_test), y_test):.3f}")`,
      output: `k=5 test accuracy, no scaling  : 0.928
k=5 test accuracy, with scaling: 0.855
mean of morning_visitors the scaler used   wrong: 137.57  right: 137.06
test accuracy with scaler fitted on wrong (all data): 0.841
test accuracy with scaler fitted on right (train only): 0.855`,
      note: 'The 27 incomplete days are dropped so that this script is only about the scaler. Differences of one test day, 0.014 here, are noise.',
      run: true,
    },
    {
      type: 'diagram',
      id: 'leakage-diagram',
      name: 'leakage',
      caption: 'Leakage: information from the test set flows into the training steps.',
      alt: 'The test data leaks an arrow into the scaler or model fitting step before the final evaluation.',
    },
    {
      type: 'lab',
      id: 'scaling-leak-lab-block',
      labId: 'scaling-leak-lab',
      title: 'Scaling leakage lab',
      intro: 'Fit the scaler on all rows and on train only, and compare the numbers it used.',
      steps: [
        'Read the mean and standard deviation in the train-only column.',
        'Compare them with the all-rows column.',
        'Compare the test scores and decide whether a difference this size can be trusted.',
      ],
      expect: 'The numbers the scaler learns change when test rows are included, so the test rows influenced the setup. The score may barely move, but the procedure is still wrong.',
    },
    {
      type: 'callout',
      id: 'fit-on-train-only',
      tone: 'warn',
      title: 'Fit the scaler on the training rows only',
      body: 'Fitting the scaler on all 273 days lets the test days influence the mean and spread used for every row: the mean of `morning_visitors` was 137.57 on all days against 137.06 on the training days. The score in this run moved by just one day (0.841 against 0.855), and not in the flattering direction. The leak is a **procedure** problem: it can inflate a score, it need not, and you cannot know which, so you simply never do it. The cure is to learn every statistic from the training rows and only **apply** it to the test rows. A `Pipeline` does this automatically.',
    },
    {
      type: 'callout',
      id: 'test-reuse-knn',
      tone: 'warn',
      title: 'Do not pick k on the test set',
      body: 'Looking at the table above, k = 3 or 9 scores best on the test days. Choosing that k because of the test score would reuse the test set as a selection tool, so the final number would be optimistic. Choose k with cross-validation on the training rows, then open the test set once.',
    },
    {
      type: 'links',
      id: 'knn-links',
      title: 'Go deeper in the course lessons',
      items: [
        {
          course: 'data-science',
          lesson: 'ds-model-preprocessing',
          label: 'Model preprocessing',
          why: 'Scaling, imputing and encoding done safely inside a pipeline.',
        },
        {
          course: 'ai-ml',
          lesson: 'ml-feature-eng',
          label: 'Feature engineering',
          why: 'Building and transforming features for models.',
        },
        {
          course: 'ai-ml',
          lesson: 'ml-tuning-leakage',
          label: 'Tuning and leakage',
          why: 'Choosing settings without contaminating the test set.',
        },
      ],
    },
    {
      type: 'quiz',
      id: 'knn-quiz',
      questions: [
        {
          q: 'With k = 1 the training accuracy is 1.000. Does that mean the model is excellent?',
          choices: [
            'Yes, it is perfect',
            'Yes, but only on weekdays',
            'No, because accuracy cannot reach 1',
            'No: each training day is its own nearest neighbour, so it says nothing about new days',
          ],
          answer: 3,
          explain: 'Each training day finds itself at distance zero, so it always predicts itself correctly. That is memorizing, not learning. The test column (0.893) is the honest one.',
        },
        {
          q: 'Why scale features before KNN?',
          choices: [
            'KNN cannot read decimals',
            'Distances are dominated by features with large ranges unless they are put on a comparable scale',
            'It makes the test set smaller',
            'It always raises accuracy',
          ],
          answer: 1,
          explain: 'Distance sums differences across features, so a feature measured in hundreds drowns one measured in 0 or 1. But scaling does not always raise accuracy: in this run it lowered the test score from 0.928 to 0.855, so compare rather than assume.',
        },
        {
          q: 'You compute the mean and spread from all 273 days, then split into train and test. What is wrong?',
          choices: [
            'Nothing if you do it before the split',
            'The mean must be computed from the test set only',
            'Test rows helped define the scaling, so information leaked from the test set',
            'Scaling must be done after predicting',
          ],
          answer: 2,
          explain: 'The test rows must stay unseen until grading. Computing statistics from them lets them influence setup. "Before the split" is exactly the mistake, not the defence.',
        },
        {
          q: 'The leaky and the clean scaler gave test accuracies 0.841 and 0.855 here. What should you conclude?',
          choices: [
            'The small gap, one day, is noise; the procedure is still wrong because it can inflate scores in other data',
            'Leakage is harmless because the score barely changed',
            'Leakage always inflates the score',
            'The clean scaler is always better',
          ],
          answer: 0,
          explain: 'One test day separates them. The right conclusion is about the procedure, not this single number. Do not say it is harmless, and do not claim it always inflates: you never know in advance, so avoid it.',
        },
      ],
    },
    {
      type: 'exercise',
      id: 'knn-exercise',
      prompt: 'Build a Pipeline with a median imputer, a scaler and a KNN classifier. Choose k from the odd numbers 1 to 25 with `GridSearchCV` (5-fold) on the TRAIN rows only, then report the best k, its cross-validated score and the test accuracy, opened once.',
      starter: `import pandas as pd
from sklearn.impute import SimpleImputer
from sklearn.model_selection import GridSearchCV, train_test_split
from sklearn.neighbors import KNeighborsClassifier
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

df = pd.read_csv("data/cafe_days.csv")
FEATURES = ["temp_c", "rain_mm", "promo", "event", "is_weekend", "morning_visitors"]
`,
      hints: [
        'Name the steps, then address the parameter as `knn__n_neighbors`.',
        '`GridSearchCV(pipe, {"knn__n_neighbors": list(range(1, 26, 2))}, cv=5)`.',
        'Call `search.fit(X_train, y_train)` and use the test set only in the last line.',
      ],
      solution: `import pandas as pd
from sklearn.impute import SimpleImputer
from sklearn.model_selection import GridSearchCV, train_test_split
from sklearn.neighbors import KNeighborsClassifier
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

df = pd.read_csv("data/cafe_days.csv")
FEATURES = ["temp_c", "rain_mm", "promo", "event", "is_weekend", "morning_visitors"]
X_train, X_test, y_train, y_test = train_test_split(df[FEATURES], df["busy"], test_size=0.25, random_state=42)

pipe = Pipeline([("impute", SimpleImputer(strategy="median")),
                 ("scale", StandardScaler()),
                 ("knn", KNeighborsClassifier())])
search = GridSearchCV(pipe, {"knn__n_neighbors": list(range(1, 26, 2))}, cv=5)
search.fit(X_train, y_train)                       # every scaler fit happens inside a training fold
print("best k (5-fold CV on train):", search.best_params_["knn__n_neighbors"])
print("cross-validated accuracy   :", round(search.best_score_, 3))
print("test accuracy, opened once :", round(search.score(X_test, y_test), 3))`,
      selfCheck: 'The cross-validation picks k = 11 with a cross-validated accuracy of 0.871, and the test accuracy opened once is 0.88. Inside the grid search the scaler is refitted on each training fold, so nothing leaks.',
    },
  ],
};
