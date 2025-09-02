# Temple Run - Endless Runner Game

A modern web-based Temple Run-style endless runner game built with HTML5 Canvas and JavaScript.

## Features

- **Smooth Gameplay**: 60fps performance with responsive controls
- **Enhanced Graphics**: Professional-quality visuals with 3D effects, particle systems, and dynamic lighting
- **Progressive Difficulty**: Game speed increases as you progress
- **Multiple Controls**: Keyboard (WASD/Arrow keys) and touch support
- **Audio Effects**: Web Audio API integration for immersive sound
- **Visual Effects**: Motion blur, speed lines, particle effects, and screen overlays

## How to Play

- **Jump**: Press `W`, `Up Arrow`, or `Space` to jump over high obstacles
- **Slide**: Press `S`, `Down Arrow`, or `Shift` to slide under low obstacles
- **Move Left/Right**: Use `A/D` or `Left/Right Arrow` keys to change lanes
- **Start Game**: Click "Start Game" or press any key

## Game Elements

### Obstacles
- **High Obstacles (Trees)**: Jump over these dangerous spiked trees
- **Low Obstacles (Rocks)**: Slide under hanging chains and weights

### Visual Features
- Dynamic sky that changes color based on game speed
- Parallax scrolling background with mountains, clouds, and trees
- 3D ground tiles with realistic textures
- Animated player character with detailed running and sliding animations
- Particle effects for jumps, slides, and movement
- Speed-based visual feedback and screen effects

## Technical Details

- **Engine**: Pure JavaScript with HTML5 Canvas
- **Graphics**: 2D Canvas API with advanced rendering techniques
- **Audio**: Web Audio API for dynamic sound generation
- **Performance**: Optimized for smooth 60fps gameplay
- **Responsive**: Works on desktop and mobile devices

## Installation

1. Clone this repository:
   ```bash
   git clone https://github.com/yourusername/temple-run-game.git
   ```

2. Navigate to the project directory:
   ```bash
   cd temple-run-game
   ```

3. Start a local web server:
   ```bash
   python -m http.server 8000
   ```
   or
   ```bash
   npx serve .
   ```

4. Open your browser and go to `http://localhost:8000`

## Files Structure

- `index.html` - Main HTML file with game container and UI elements
- `style.css` - Responsive CSS styling for the game interface
- `game.js` - Complete game engine with all logic and rendering

## Browser Compatibility

- Chrome 60+
- Firefox 55+
- Safari 11+
- Edge 79+

## License

MIT License - Feel free to use and modify for your own projects!

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.