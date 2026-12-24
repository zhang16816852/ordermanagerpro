import json
with open(r'C:\Users\qaz20\Desktop\ordermanagerpro-main\.tmp\mapping_results.json', 'r', encoding='utf-8') as f:
    results = json.load(f)

# Generate a markdown table
lines = []
lines.append("# KCIMOS 出貨查詢產品 → 系統產品對照表")
lines.append("")
lines.append(f"查詢期間：2026-09-01 ~ 2026-12-20")
lines.append(f"供應商：國圳國際有限公司-imos")
lines.append(f"總計：{len(results)} 個不重複產品，匹配 {sum(1 for r in results if r['score']>=2)} 個，未匹配 {sum(1 for r in results if r['score']<2)} 個")
lines.append("")
lines.append("| # | KCIMOS 產品名稱 | 系統內部產品 | 進貨價 | 匹配分數 |")
lines.append("|---|----------------|-------------|--------|---------|")
for i, r in enumerate(results, 1):
    kc = r['kcimos_product'].replace('|', '\\|')
    sp = r['system_product'].replace('|', '\\|')
    price = r['price']
    score = r['score']
    lines.append(f"| {i} | {kc} | {sp} | {price} | {score} |")

with open(r'C:\Users\qaz20\Desktop\ordermanagerpro-main\.tmp\mapping_table.md', 'w', encoding='utf-8') as f:
    f.write('\n'.join(lines))
print(f"Generated table with {len(results)} rows")
