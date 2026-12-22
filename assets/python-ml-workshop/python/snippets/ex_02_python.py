def busy_label(sales_eur, threshold=800):
    return "busy" if sales_eur >= threshold else "quiet"


week = [719.93, 745.43, 610.98, 662.21, 679.02, 643.73, 809.6]
labels = [busy_label(s) for s in week]
print(labels)

counts = {}
for label in labels:
    counts[label] = counts.get(label, 0) + 1
print(counts)
print("with a lower bar of 700:", busy_label(745.43, threshold=700))
