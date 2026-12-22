// Workshop module content: plain text only. Code blocks mirror python/snippets/<snippet>.py and outputs are captured by python/run_all.py.
export default {
  id: 'matplotlib',
  title: 'Matplotlib: see before you model',
  minutes: 7,
  summary: 'Draw a labelled scatter plot and learn what makes a chart readable without relying on colour alone.',
  objectives: [
    'Create a figure and axes and draw a scatter plot.',
    'Label axes, add a title, a legend and a reference line.',
    'Use marker shape as well as colour so that the chart works for everyone.',
  ],
  blocks: [
    {
      type: 'text',
      id: 'plot-anatomy',
      title: 'Figure, axes, marks',
      body: `A plot has a **figure** (the canvas) and **axes** (one chart on it). You call methods on the axes: \`scatter\` draws points, \`axhline\` draws a horizontal reference line, \`set_xlabel\` and \`set_ylabel\` name the axes. A chart without labels and units is a guess.

Here we plot morning visitors against sales, with a dashed line at the busy threshold of 800 EUR. Busy days get triangles and quiet days circles, so the picture still reads when colours are hard to tell apart.`,
      bullets: [
        'Figure = canvas, axes = one chart',
        'Always label axes and name the unit',
        'Reference line for the busy threshold',
        'Shape plus colour: never colour alone',
      ],
    },
    {
      type: 'code',
      id: 'scatter-code',
      title: 'Visitors against sales',
      lang: 'python',
      snippet: '11_matplotlib_scatter',
      code: `import matplotlib
matplotlib.use("Agg")                      # draw to a file, no window needed
import matplotlib.pyplot as plt
import pandas as pd

df = pd.read_csv("data/cafe_days.csv").dropna(subset=["morning_visitors"])
busy = df[df["busy"] == 1]
quiet = df[df["busy"] == 0]

fig, ax = plt.subplots(figsize=(6, 4))
ax.scatter(quiet["morning_visitors"], quiet["sales_eur"], marker="o", label="not busy")
ax.scatter(busy["morning_visitors"], busy["sales_eur"], marker="^", label="busy")
ax.axhline(800, linestyle="--", color="gray")
ax.set_xlabel("morning visitors")
ax.set_ylabel("sales (EUR)")
ax.set_title("Morning visitors vs daily sales")
ax.legend()
fig.tight_layout()
fig.savefig("visitors_vs_sales.png", dpi=100)

print("points drawn:", len(quiet), "circles +", len(busy), "triangles =", len(df))
print("x label:", ax.get_xlabel(), "| y label:", ax.get_ylabel())
print("figure saved")`,
      output: `points drawn: 165 circles + 126 triangles = 291
x label: morning visitors | y label: sales (EUR)
figure saved`,
      note: 'In a normal script you would call plt.show() to open a window; here the figure is saved to a file instead. Of 300 days, 9 have no visitor count and are left out of the plot.',
      run: true,
    },
    {
      type: 'lab',
      id: 'plot-lab-block',
      labId: 'plot-lab',
      title: 'Plot lab',
      intro: 'Pick the columns for the two axes and the marks, then read the picture.',
      steps: [
        'Plot visitors against sales and describe the shape of the cloud.',
        'Plot temperature against sales and compare how tight the cloud is.',
        'Go back to visitors against sales: every triangle (a busy day) sits at 800 EUR or more, because that is how busy is defined.',
      ],
      expect: 'Visitors against sales lies close to a straight rising band; temperature against sales is much looser. The picture suggests which feature is worth modelling.',
    },
    {
      type: 'callout',
      id: 'plot-honesty',
      tone: 'tip',
      title: 'A plot is a question, not a result',
      body: 'A scatter plot shows that visitors and sales rise together. It does not say what happens if you add visitors, and it hides overlapping points. Use it to choose what to model and to spot oddities before fitting anything.',
    },
    {
      type: 'links',
      id: 'matplotlib-links',
      title: 'Go deeper in the course lessons',
      items: [
        {
          course: 'data-science',
          lesson: 'ds-viz-communication',
          label: 'Visualization and communication',
          why: 'Choosing the right chart and labelling it for a reader.',
        },
      ],
    },
    {
      type: 'quiz',
      id: 'matplotlib-quiz',
      questions: [
        {
          q: 'Why does the plot use triangles for busy days instead of only a different colour?',
          choices: [
            'Triangles are faster to draw',
            'Some readers cannot tell the colours apart, and shape still works',
            'Matplotlib requires different shapes',
            'Colours cannot be used for classes',
          ],
          answer: 1,
          explain: 'Colour-blind readers and greyscale printouts lose colour information. Shape keeps the classes separable. Matplotlib allows colour alone; it is just a poorer design.',
        },
        {
          q: 'The scatter plot shows 291 points, but the file has 300 days. Why?',
          choices: [
            'The plot hides duplicates',
            'The busy days are drawn twice',
            '9 days have no visitor count, so they cannot be placed',
            'Matplotlib limits points',
          ],
          answer: 2,
          explain: 'A point needs both coordinates. Rows with a missing x value cannot be drawn. Silently dropping them is fine for a plot, but say so, because it is also how you would lose data in a model.',
        },
        {
          q: 'What does the dashed line at 800 mark?',
          choices: [
            'The sales level at which a day counts as busy',
            'The mean sales',
            'The best-fit line',
            'A prediction',
          ],
          answer: 0,
          explain: 'The line is the definition of the label, not a model. A fitted line would slope; the threshold is flat because it is a fixed rule on the vertical axis.',
        },
      ],
    },
    {
      type: 'exercise',
      id: 'matplotlib-exercise',
      prompt: 'Draw a histogram of `sales_eur` with 10 bins, a dashed vertical line at 800, labelled axes, a title and a legend. Print the number of days in each bin and the number of days at or above 800.',
      starter: `import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import pandas as pd

sales = pd.read_csv("data/cafe_days.csv")["sales_eur"]
fig, ax = plt.subplots(figsize=(6, 4))
`,
      hints: [
        '`counts, edges, _ = ax.hist(sales, bins=10)` returns the bin counts.',
        '`ax.axvline(800, linestyle="--")` draws the vertical line.',
        'The legend needs a label on the line, then `ax.legend()`.',
      ],
      solution: `import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd

sales = pd.read_csv("data/cafe_days.csv")["sales_eur"]
fig, ax = plt.subplots(figsize=(6, 4))
counts, edges, _ = ax.hist(sales, bins=10, color="lightsteelblue", edgecolor="black")
ax.axvline(800, linestyle="--", color="black", label="busy threshold (800)")
ax.set_xlabel("sales (EUR)")
ax.set_ylabel("number of days")
ax.set_title("How many days sold how much?")
ax.legend()
fig.tight_layout()
fig.savefig("sales_histogram.png", dpi=100)
print("days per bin:", counts.astype(int).tolist())
print("bin edges start at", round(float(edges[0]), 1), "and end at", round(float(edges[-1]), 1))
print("days at or above 800:", int((sales >= 800).sum()))`,
      selfCheck: 'The ten bins hold 6, 27, 46, 60, 50, 39, 32, 26, 9 and 5 days, adding to 300; the edges run from 396.2 to 1322.5; and 135 days are at or above 800.',
    },
  ],
};
