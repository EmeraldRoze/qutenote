# Builds apps/api/assets/card/TEMPLATE.pdf from Ryan's original
# (TEMPLATE-ryan-original.pdf) with Emerald's Dec 15 2026 changes:
#  - his heart-Q logo (bottom right of the back) -> our DEBOSSED logo
#  - the vertical QUTENOTE down the centre line -> KEEPITQUTE, all caps,
#    in our typewriter face (Anonymous Pro), same grey, same column
# Then renders the app's preview background (apps/web/public/tn/card-back.png)
# from the result with the placeholders blanked.
# Run from the repo root: python3 scripts/card/make-template.py
import pymupdf
A='apps/api/assets/card/'
d=pymupdf.open(A+'TEMPLATE-ryan-original.pdf')
p=d[1]
WHITE=(1,1,1); GREY=(0xb3/255,)*3
p.draw_rect(pymupdf.Rect(486,351,564.5,426),color=None,fill=WHITE,overlay=True)   # heart Q
p.draw_rect(pymupdf.Rect(286,105,301,328),color=None,fill=WHITE,overlay=True)     # QUTENOTE column
p.insert_font(fontname='anon',fontfile=A+'AnonymousPro-Regular.ttf')
word='KEEPITQUTE'; first,last=124.4,320.6; step=(last-first)/(len(word)-1)
font=pymupdf.Font(fontfile=A+'AnonymousPro-Regular.ttf')
for i,ch in enumerate(word):
    w=font.text_length(ch,fontsize=15.4)
    p.insert_text((293.55-w/2,first+i*step),ch,fontname='anon',fontsize=15.4,color=GREY)
# debossed logo, right-aligned in the heart's old corner, bottom level with the QR
lw=80; lh=lw*380/1633
p.insert_image(pymupdf.Rect(564-lw,412.8-lh,564,412.8),filename=A+'logo-deboss-print.png')
d.save(A+'TEMPLATE.pdf',garbage=3,deflate=True)

# preview background: same back, placeholders blanked
d=pymupdf.open(A+'TEMPLATE.pdf'); p=d[1]
for r in [(21.1,20.5,273.3,413.8),(312,35,480,115),
          (320,190,557,214),(320,224,557,248),(320,258,557,282),(320,291,557,315),
          (328,363,379,414),(383,366,484,404)]:
    p.draw_rect(pymupdf.Rect(*r),color=None,fill=WHITE,overlay=True)
p.get_pixmap(dpi=216).save('apps/web/public/tn/card-back.png')
