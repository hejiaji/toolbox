import React, { useEffect, useRef, useState } from 'react';

export function useReducedMotion() {
  const [reduced, setReduced] = useState(() =>
    typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return undefined;
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(query.matches);
    update();
    if (query.addEventListener) query.addEventListener('change', update);
    else query.addListener(update);
    return () => {
      if (query.removeEventListener) query.removeEventListener('change', update);
      else query.removeListener(update);
    };
  }, []);
  return reduced;
}

// Keep React state immediate; interrupt visual transitions instead of queuing taps.
export function MotionSwap({ transitionKey, children, className = '', ...props }) {
  const element = useRef(null);
  const previousKey = useRef(transitionKey);
  const reduced = useReducedMotion();
  useEffect(() => {
    const changed = previousKey.current !== transitionKey;
    previousKey.current = transitionKey;
    if (!changed || reduced || !element.current || !element.current.animate) return undefined;
    const animation = element.current.animate(
      [{ opacity: 0.25, transform: 'translateY(6px)' }, { opacity: 1, transform: 'translateY(0)' }],
      { duration: 180, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)' }
    );
    return () => animation.cancel();
  }, [transitionKey, reduced]);
  return <div ref={element} className={`nf-motion ${className}`} {...props}>{children}</div>;
}

export function Disclosure({ id, label, children, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="nf-disclosure-group">
      <button type="button" className="nf-disclosure-toggle" aria-expanded={open} aria-controls={id} onClick={() => setOpen(value => !value)}>
        <span>{label}</span><span className="nf-chevron" aria-hidden="true">⌄</span>
      </button>
      <div id={id} className={`nf-disclosure${open ? ' is-open' : ''}`} aria-hidden={!open}>
        <div className="nf-disclosure-inner">{children}</div>
      </div>
    </div>
  );
}
