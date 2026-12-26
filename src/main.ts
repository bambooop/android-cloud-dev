import './ui/style.css';
import { Game } from './core/Game';

const container = document.getElementById('app');
if (!container) {
  throw new Error('Missing #app mount container');
}

const game = new Game(container);

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    game.dispose();
  });
}
