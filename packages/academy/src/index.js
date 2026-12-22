import React from 'react';
import ReactDOM from 'react-dom';
import { Academy } from './app';

// Safari can ignore viewport scale limits. Keep pointer events and individual
// taps intact so one finger can hold Run while another taps Jump twice.
function preventZoom(event) {
    if (!event.cancelable) return;
    if (event.touches && event.touches.length < 2) return;
    if (event.type === 'wheel' && !event.ctrlKey) return;
    event.preventDefault();
}

for (const type of ['gesturestart', 'gesturechange', 'gestureend', 'touchstart', 'touchmove', 'dblclick', 'wheel']) {
    document.addEventListener(type, preventZoom, { capture: true, passive: false });
}

ReactDOM.render(<Academy />, document.getElementById('root'));
