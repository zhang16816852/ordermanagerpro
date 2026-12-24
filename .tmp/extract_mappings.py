import re, glob, json

files = glob.glob(r'C:\Users\qaz20\.local\share\opencode\tool-output\*')
for f in files:
    with open(f, 'r', encoding='utf-8', errors='ignore') as fh:
        content = fh.read()
    if 'input_cartQty_1028' in content and 'vendorCode' in content:
        print('Found JSON file:', f)
        idx = content.find('[')
        depth = 0
        end = idx
        for i in range(idx, len(content)):
            if content[i] == '[':
                depth += 1
            elif content[i] == ']':
                depth -= 1
                if depth == 0:
                    end = i + 1
                    break
        json_str = content[idx:end]
        print('JSON length:', len(json_str))
        data = json.loads(json_str)
        print('Entries:', len(data))
        with open(r'C:\Users\qaz20\Desktop\ordermanagerpro-main\.tmp\guozhen_mappings.json', 'w', encoding='utf-8') as out:
            json.dump(data, out, ensure_ascii=False, indent=2)
        print('Saved!')
        break
else:
    print('No JSON file found')
