import json
from pathlib import Path

p = Path('props.json')
props = json.loads(p.read_text(encoding='utf-8'))
print('Scènes:', len(props['scenes']))
total = 0
for i, s in enumerate(props['scenes']):
    src = s['src'] if s['src'] else 'outro'
    print('  Scène %d: %s | %d frames | %s' % (i, s['kind'], s['durationInFrames'], src))
    total += s['durationInFrames']
print('Total:', total, 'frames (attendu 3507)')
