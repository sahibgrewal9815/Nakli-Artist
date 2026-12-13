# Fono Tracer

A camera-based tracing tool for artists. Load a reference photo, ghost it over a live view of your paper, and draw along it. Pure HTML, CSS and JS, no build step.

## Features
- Live rear-camera view with the photo overlaid at any opacity
- Drag to move, pinch to zoom and rotate, mouse wheel zoom
- Opacity, zoom and rotation sliders for fine control
- Photo, grayscale and line-art (edge detection) modes, with contrast and line detail
- Invert for dark paper, flip left/right and up/down
- Grid overlay (3, 4 or 6 divisions) that moves with the photo
- Lock position so you don't nudge it while drawing
- Torch and camera zoom where the phone supports them
- Hold-to-hide button to compare against your drawing
- **Focus mode** hides every control so only the photo remains. Tap the faint circle in the bottom-right corner (or press `Esc`) to bring them back
- Screen stays awake while you draw; settings are remembered

## Built for phones
Bottom sheet with VIEW, IMAGE and TOOLS tabs, big touch targets, a drag-handle to collapse the controls, a thumb-reach "hold to peek" button, haptic taps, and safe-area support. Installable as a full-screen app (PWA): open the Pages link, then Share → Add to Home Screen.

## Run
Camera access needs HTTPS or localhost:

```bash
npx serve .
```

Deploy with GitHub Pages (Settings → Pages → `main` / root) and open the link on your phone. Prop the phone on a stand above the paper.

## Tips
Use LINES mode with low opacity for outlines, and the grid to transfer proportions square by square.

## License
MIT
