import sys,glob
from PIL import Image, ImageDraw
files=sys.argv[2:]; out=sys.argv[1]
ims=[Image.open(f).convert('RGB').resize((480,270)) for f in files]
cols=3; rows=(len(ims)+cols-1)//cols
S=Image.new('RGB',(cols*480,rows*270),(0,0,0))
for i,(im,f) in enumerate(zip(ims,files)):
    S.paste(im,((i%cols)*480,(i//cols)*270)); ImageDraw.Draw(S).text(((i%cols)*480+6,(i//cols)*270+4),f.split('_')[-1][:-4],fill=(255,255,0))
S.save(out)
