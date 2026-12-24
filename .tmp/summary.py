import json
with open(r'C:\Users\qaz20\Desktop\ordermanagerpro-main\.tmp\mapping_results.json', 'r', encoding='utf-8') as f:
    results = json.load(f)
matched = [r for r in results if r['score'] >= 2]
unmatched = [r for r in results if r['score'] < 2]
print('Total:', len(results), 'Matched:', len(matched), 'Unmatched:', len(unmatched))
print()
print('=== Unmatched (4) ===')
for r in unmatched:
    print('  ' + r['kcimos_product'])
print()
print('=== Score distribution ===')
from collections import Counter
scores = Counter(r['score'] for r in results)
for score, count in sorted(scores.items(), reverse=True):
    print('  score', score, ':', count, 'products')
