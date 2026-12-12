"""Génère de minuscules placeholders flous (base64) pour le chargement progressif des images."""
import base64, io, json, glob, os
from PIL import Image
root = os.path.join(os.path.dirname(__file__), "..")
out = {}
for f in sorted(glob.glob(os.path.join(root, "public/images/congo-connect/*.jpg"))):
    im = Image.open(f).convert("RGB"); im.thumbnail((16, 16))
    buf = io.BytesIO(); im.save(buf, "JPEG", quality=40)
    out[os.path.basename(f)] = "data:image/jpeg;base64," + base64.b64encode(buf.getvalue()).decode()
dest = os.path.join(root, "src/lib/image-blur.json")
json.dump(out, open(dest, "w"), indent=1)
print(len(out), "placeholders ->", dest)
