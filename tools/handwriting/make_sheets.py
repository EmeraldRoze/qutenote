from PIL import Image, ImageDraw, ImageFont
import os
DPI=300; W,H=int(8.5*DPI),int(11*DPI)
BLUE=(150,200,245); INK=(20,20,20); GREY=(120,120,120)
HB=lambda s:ImageFont.truetype('/System/Library/Fonts/Helvetica.ttc',s,index=1)
HR=lambda s:ImageFont.truetype('/System/Library/Fonts/Helvetica.ttc',s)
REF=os.path.join(os.path.dirname(os.path.abspath(__file__)),'ref')
FONTS=[('PENJAMIN','PJ',7),('ALL WRITE','AW',3),('DOODLE DO','DD',10),('WONKY','WK',8)]
LOWER=list('abcdefghijklmnopqrstuvwxyz')
UPPER=list('ABCDEFGHIJKLMNOPQRSTUVWXYZ')
OTHER=list('0123456789')+list(".,!?'\"-:;()&@$#/+=%")+['♥']
SENT=["The quick brown fox jumps over the lazy dog.",
      "Pack my box with five dozen liquor jugs!",
      "Happy birthday! Thinking of you today, xo",
      "Sphinx of black quartz, judge my vow.",
      "Love you lots. See you soon? Call me at 7:30",
      "Dear Mom & Dad, thank you for everything."]
def reg(d):
    s=60
    for x,y in [(90,90),(W-90-s,90),(90,H-90-s),(W-90-s,H-90-s)]: d.rectangle((x,y,x+s,y+s),fill=INK)
def header(im,d,name,code,ref,page,total,title,sentences=False):
    d.text((180,120),'QuteNote handwriting sheet',fill=GREY,font=HR(34))
    d.text((180,165),name,fill=INK,font=HB(70))
    d.text((W-180,170),f'{code}-{page}  ·  page {page} of {total}',fill=INK,font=HB(36),anchor='ra')
    d.text((180,255),title,fill=INK,font=HB(38))
    if sentences:
        d.text((180,305),'Write each sentence 3 times, once on each line, in the same style as your letters. Same black pen.',fill=GREY,font=HR(28))
        d.text((180,343),'Write naturally and at your normal speed. This shows how letters sit next to each other.',fill=GREY,font=HR(28))
    else:
        d.text((180,305),'Write ONE letter in each box, sitting on the baseline. Same black pen the printer will use (0.5 mm fineliner or gel).',fill=GREY,font=HR(28))
        d.text((180,343),'Write each one 4 times, naturally, not copied perfectly. The differences are the point. Blue lines vanish in the scan.',fill=GREY,font=HR(28))
    # style strip
    if page in (1,2,3):
        d.text((180,400),'Style to aim for:',fill=GREY,font=HR(28))
        k={1:1,2:2,3:3}[page]
        r=Image.open(f'{REF}/strip_{ref}_{k}.png').convert('RGBA'); r.thumbnail((1700,95)); im.paste(r,(430,375),r)
GEOM=[]
def cells(name,code,ref,page,total,title,chars,reps=4):
    GEOM.clear()
    im=Image.new('RGB',(W,H),'white'); d=ImageDraw.Draw(im); reg(d); header(im,d,name,code,ref,page,total,title)
    top=500; left=180; right=W-180; cols=8; cw=(right-left)/cols
    items=[c for c in chars for _ in range(reps)]
    rows=(len(items)+cols-1)//cols; rh=min(185,(H-280-top)/rows)
    for i,c in enumerate(items):
        r,cc=divmod(i,cols); x0=left+cc*cw; y0=top+r*rh
        d.rectangle((x0,y0,x0+cw,y0+rh),outline=BLUE,width=2)
        base=y0+rh*0.68; xh=base-rh*0.22; cap=base-rh*0.40; desc=base+rh*0.18
        for yy,wd in [(cap,1),(xh,1),(base,3),(desc,1)]:
            for xx in range(int(x0+8),int(x0+cw-8),14): d.line((xx,yy,xx+(7 if wd==1 else 14),yy),fill=BLUE,width=wd)
        GEOM.append(('cell',c,i%reps,x0,y0,cw,rh,base,base-xh))
        if i%reps==0: d.text((x0+8,y0+6),'heart' if c=='♥' else c,fill=GREY,font=HB(30))
    d.text((W/2,H-150),f'{code}-{page}',fill=GREY,font=HB(30),anchor='ma')
    return im
def lines(name,code,ref,page,total,sents):
    GEOM.clear()
    im=Image.new('RGB',(W,H),'white'); d=ImageDraw.Draw(im); reg(d)
    header(im,d,name,code,ref,page,total,'Sentences',sentences=True)
    y=480
    for s in sents:
        d.text((180,y),s,fill=GREY,font=HR(34)); y+=70
        for k in range(3):
            base=y+150
            d.line((180,base,W-180,base),fill=BLUE,width=3)
            GEOM.append(('line',s,k,180,base,W-360,75))
            for xx in range(180,W-180,16): d.line((xx,base-75,xx+8,base-75),fill=BLUE,width=1)
            y+=200
        y+=40
    d.text((W/2,H-150),f'{code}-{page}',fill=GREY,font=HB(30),anchor='ma')
    return im
def main():
  for name,code,ref in FONTS:
      total=5
      pages=[cells(name,code,ref,1,total,'Lowercase  a to z',LOWER),
             cells(name,code,ref,2,total,'Capitals  A to Z',UPPER),
             cells(name,code,ref,3,total,'Numbers and marks',OTHER),
             lines(name,code,ref,4,total,SENT[:3]),
             lines(name,code,ref,5,total,SENT[3:])]
      # page 5 uses the second half of the sentences
      out=os.path.expanduser(f'~/Desktop/QuteNote-handwriting-sheets/{name.title().replace(" ","")}-sheets.pdf')
      pages[0].save(out,save_all=True,append_images=pages[1:],resolution=DPI)
      pages[0].resize((850,1100)).save(f'prev_{code}_1.png'); pages[2].resize((850,1100)).save(f'prev_{code}_3.png'); pages[3].resize((850,1100)).save(f'prev_{code}_4.png')
      print(out)

if __name__=='__main__':
    main()
