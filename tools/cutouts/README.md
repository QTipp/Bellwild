# One-off cut-outs

These scripts lifted Pip, the bakery cat and the ducks from the brief's paintings into `art/cutouts`. You don't need to run them again: the results are already there, and `npm run art` uses those.

To repeat it, extract the images from the brief's PDF (for example with `pdfimages -all`), set `BRIEF_IMAGES` to that folder, and run `cut.py` then `split.py`. Both need Python 3 with numpy and opencv-python.
