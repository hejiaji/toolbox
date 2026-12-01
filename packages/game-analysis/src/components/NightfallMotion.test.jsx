import React from 'react';
import { act, render, screen } from '@testing-library/react';
import { MotionSwap } from './NightfallMotion';

const originalAnimate = HTMLElement.prototype.animate;
let media;
let listeners;
let animations;

beforeEach(() => {
  listeners = new Set();
  media = {
    matches: false,
    addEventListener: jest.fn((event, listener) => listeners.add(listener)),
    removeEventListener: jest.fn((event, listener) => listeners.delete(listener)),
  };
  window.matchMedia = jest.fn(() => media);
  animations = [];
  HTMLElement.prototype.animate = jest.fn(() => {
    const animation = { cancel: jest.fn() };
    animations.push(animation);
    return animation;
  });
});

afterEach(() => {
  if (originalAnimate) HTMLElement.prototype.animate = originalAnimate;
  else delete HTMLElement.prototype.animate;
});

test('rapid changes show the latest content immediately and cancel prior motion', () => {
  const { rerender, unmount } = render(<MotionSwap transitionKey="overview">Overview</MotionSwap>);
  expect(HTMLElement.prototype.animate).not.toHaveBeenCalled();

  rerender(<MotionSwap transitionKey="players">Players</MotionSwap>);
  expect(screen.getByText('Players')).toBeInTheDocument();
  expect(animations).toHaveLength(1);
  rerender(<MotionSwap transitionKey="history">History</MotionSwap>);
  expect(screen.getByText('History')).toBeInTheDocument();
  expect(screen.queryByText('Players')).not.toBeInTheDocument();
  expect(animations[0].cancel).toHaveBeenCalledTimes(1);
  expect(animations).toHaveLength(2);
  unmount();
  expect(animations[1].cancel).toHaveBeenCalledTimes(1);
});

test('enabling reduced motion cancels an in-progress transition and disables later motion', () => {
  const { rerender } = render(<MotionSwap transitionKey="overview">Overview</MotionSwap>);
  rerender(<MotionSwap transitionKey="players">Players</MotionSwap>);
  expect(animations).toHaveLength(1);
  act(() => {
    media.matches = true;
    listeners.forEach(listener => listener());
  });
  expect(animations[0].cancel).toHaveBeenCalledTimes(1);
  rerender(<MotionSwap transitionKey="roles">Roles</MotionSwap>);
  expect(screen.getByText('Roles')).toBeInTheDocument();
  expect(animations).toHaveLength(1);
});

test('reduced-motion users and browsers without animation support still get updates', () => {
  media.matches = true;
  const { rerender } = render(<MotionSwap transitionKey="overview">Overview</MotionSwap>);
  rerender(<MotionSwap transitionKey="players">Players</MotionSwap>);
  expect(HTMLElement.prototype.animate).not.toHaveBeenCalled();
  expect(screen.getByText('Players')).toBeInTheDocument();

  delete HTMLElement.prototype.animate;
  act(() => {
    media.matches = false;
    listeners.forEach(listener => listener());
  });
  rerender(<MotionSwap transitionKey="history">History</MotionSwap>);
  expect(screen.getByText('History')).toBeInTheDocument();
});
