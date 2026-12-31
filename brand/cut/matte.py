"""Cuts the chipmunks out of the plate, hair by hair, into a cut-out for each picture. SAM 2.1 finds them, ViTMatte resolves the fur.

The models are about 1.3 GB and want 8 GB of memory, so this runs on a remote machine and only when the cut changes:
`uv run matte.py` next to `plate.jpg`.
"""
# /// script
# dependencies = ["numpy", "pillow", "scipy", "torch", "torchvision", "transformers>=4.57"]
# ///
import numpy as np
import torch
from PIL import Image, ImageFilter
from scipy import ndimage as nd
from transformers import Sam2Model, Sam2Processor, VitMatteForImageMatting, VitMatteImageProcessor

plate = Image.open("plate.jpg").convert("RGB")
W, H = plate.size
# box, points on the animal, points off it
ASK = {
  "front": ([258,328,1482,805], [(420,520),(560,560),(800,480),(950,620),(620,700),(560,775),(870,755),(1150,680),(1350,600),(1440,660)], [(1100,430),(860,310),(760,730),(450,720),(1390,490),(1000,800)]),
  "rear": ([798,92,1460,538], [(900,200),(860,310),(1100,200),(1150,400),(1080,500),(1300,360),(1420,340)], [(900,420),(1000,480),(1390,490),(1430,410),(1300,220),(780,250),(1200,540)]),
  "third": ([8,24,722,430], [(667,52),(620,80),(563,136),(469,271),(400,300),(365,344),(156,292),(63,287),(313,365),(640,225)], [(417,62),(647,280),(209,188),(740,150),(104,365),(560,330),(300,130),(480,420)]),
  "acorns": ([1328,376,1503,552], [(1397,490),(1434,417),(1360,480),(1470,440)], [(1303,469),(1512,344),(1500,540),(1330,400)]),
}
name = "facebook/sam2.1-hiera-large"
proc, sam = Sam2Processor.from_pretrained(name), Sam2Model.from_pretrained(name).eval()
soft = plate.filter(ImageFilter.GaussianBlur(1.5))
masks = {}
for k, (box, on, off) in ASK.items():
    x = proc(images=soft, input_boxes=[[box]], input_points=[[[list(p) for p in on+off]]], input_labels=[[[1]*len(on)+[0]*len(off)]], return_tensors="pt")
    with torch.no_grad(): o = sam(**x, multimask_output=False)
    m = proc.post_process_masks(o.pred_masks, x["original_sizes"])[0][0, 0].numpy() > 0
    m = nd.binary_fill_holes(nd.binary_closing(np.pad(m, 20), iterations=4))[20:-20, 20:-20]
    lab, n = nd.label(m); m = lab == 1+np.argmax(np.bincount(lab.ravel())[1:])
    masks[k] = m
del sam
name = "hustvl/vitmatte-base-composition-1k"
vp, vm = VitMatteImageProcessor.from_pretrained(name), VitMatteForImageMatting.from_pretrained(name).eval()
for k, m in {"single": masks["front"], "third": masks["third"], "acorns": masks["acorns"], "pair": nd.binary_fill_holes(masks["front"] | masks["rear"] | (nd.distance_transform_edt(~masks["front"]) < 7) & (nd.distance_transform_edt(~masks["rear"]) < 7))}.items():
    inside = nd.distance_transform_edt(m); outside = nd.distance_transform_edt(~m)
    tri = np.full(m.shape, 128, "uint8"); tri[inside > 9] = 255; tri[outside > 11] = 0
    x = vp(images=plate, trimaps=Image.fromarray(tri), return_tensors="pt")
    with torch.no_grad(): a = vm(**x).alphas[0, 0].numpy()[:H, :W]
    Image.fromarray((a.clip(0, 1)*255).astype("uint8")).save(f"{k}.png", optimize=True)
