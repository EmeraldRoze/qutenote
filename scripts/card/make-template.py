# Builds apps/api/assets/card/TEMPLATE.pdf from Ryan's original
# (TEMPLATE-ryan-original.pdf) with Emerald's Dec 15 2026 changes:
#  - his heart-Q logo (bottom right of the back) -> our DEBOSSED logo
#  - QR to the bottom right corner, sender username removed, logo centred
#    in the space left of the QR
# Then renders the app's preview background (apps/web/public/tn/card-back.png)
# from the result with the placeholders blanked.
# Run from the repo root: python3 scripts/card/make-template.py
import pymupdf
A='apps/api/assets/card/'
d=pymupdf.open(A+'TEMPLATE-ryan-original.pdf')
p=d[1]
WHITE=(1,1,1); GREY=(0xb3/255,)*3
p.draw_rect(pymupdf.Rect(486,351,564.5,426),color=None,fill=WHITE,overlay=True)   # heart Q
# (Dec 15, her second pass: QUTENOTE stays down the centre line; KEEPITQUTE dropped)
# Ryan's QR and #SENDER USERNAME# placeholders go: the QR moves to the bottom
# right corner (drawn by the card printer, QR_BOX in cardPrint.ts) and the
# sender's username is no longer printed.
p.draw_rect(pymupdf.Rect(328,363,379,414),color=None,fill=WHITE,overlay=True)
p.draw_rect(pymupdf.Rect(383,366,484,404),color=None,fill=WHITE,overlay=True)
# debossed logo, centred in the space left of the QR (rule start 320.1 to the
# QR's left edge 509), level with the QR's middle
QR=(509,364.8,557,412.8)
lw=110; lh=lw*380/1633; cx=(320.1+QR[0]-6)/2; cy=(QR[1]+QR[3])/2
p.insert_image(pymupdf.Rect(cx-lw/2,cy-lh/2,cx+lw/2,cy+lh/2),filename=A+'logo-deboss-print.png')
d.save(A+'TEMPLATE.pdf',garbage=3,deflate=True)

# preview background: same back, placeholders blanked
d=pymupdf.open(A+'TEMPLATE.pdf'); p=d[1]
for r in [(21.1,20.5,273.3,413.8),(312,35,480,115),
          (320,190,557,214),(320,224,557,248),(320,258,557,282),(320,291,557,315),
          (508,363.8,558,413.8)]:
    p.draw_rect(pymupdf.Rect(*r),color=None,fill=WHITE,overlay=True)
p.get_pixmap(dpi=216).save('apps/web/public/tn/card-back.png')
