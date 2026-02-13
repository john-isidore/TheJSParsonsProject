# The JS Parsons Project

Convert code into drag-and-drop puzzles. Scramble HTML, CSS, and JS lines — then reassemble them in the right order to recreate the original.

## How it works

1. **Load a puzzle** — paste a CodePen URL, paste your own code, or pick a built-in demo
2. **Drag pieces** from the holder into the HTML, CSS, and JS editor zones
3. **Reorder** pieces within each zone to match the original
4. **Watch the preview** update live as you assemble
5. **Hit FLIP** to peek at the answer

Pieces are color-coded by type (brown = HTML, gold = CSS, purple = JS) and scored line-by-line against the original.

## Run it

```
python3 -m http.server 8899
```

Open `http://localhost:8899`. No build step needed.

## Demo puzzles

- 🟢 **Simple** — CSS button (HTML + CSS only)
- 🟡 **Medium** — JS counter (HTML + CSS + JS)
- 🔴 **Hard** — Card component with like button

## CodePen loading

Uses a CORS proxy (`allorigins.win`) to fetch CodePen source. If that fails, use Paste Code mode — copy the HTML/CSS/JS from any CodePen and paste directly.
