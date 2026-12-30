"""Run python compare.py actual.png with Pillow installed. Use a lossless 1440 px capture."""
from PIL import Image, ImageChops
import sys,json
ref=Image.open('reference.png').convert('RGB')
actual=Image.open(sys.argv[1]).convert('RGB')
if actual.size!=ref.size:
 raise SystemExit(f'FAIL: got {actual.size}, expected {ref.size}. Check page order, height, gutters and overflow. Do not resize.')
diff=ImageChops.difference(ref,actual)
diff.save('difference.png')
Image.blend(ref,actual,.5).save('overlay.png')
for name,y,end in json.load(open('sections.json')):
 crop=diff.crop((0,y,1440,end))
 mask=ImageChops.lighter(ImageChops.lighter(crop.getchannel(0),crop.getchannel(1)),crop.getchannel(2))
 print(name,1440*(end-y)-mask.histogram()[0],'different pixels. Local bounds:',mask.getbbox())
sys.exit(int(bool(diff.getbbox())))
