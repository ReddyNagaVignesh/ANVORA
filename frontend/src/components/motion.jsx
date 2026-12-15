// Small typographic and motion pieces used across pages. Styles live in index.css.
import { Fragment } from 'react';

/**
 * Splits a line into words that rise into place one after another when scrolled into view.
 * Wrap a word in *asterisks* to set it in italic accent type, e.g. "Say where *you're* going".
 */
export function SplitWords({ text, as: Tag = 'span', className = '', delay = 0 }) {
  const words = text.split(' ');
  return (
    <Tag className={className} data-reveal="words" data-delay={delay} aria-label={text.replace(/\*/g, '')}>
      {words.map((w, i) => {
        const accent = w.startsWith('*') && w.replace(/[.,!?’']+$/, '').endsWith('*');
        const clean = w.replace(/\*/g, '');
        return (
          <Fragment key={i}>
            <span className="w" aria-hidden="true">
              <span className={`w-in ${accent ? 'accent-italic' : ''}`} style={{ '--i': i }}>{clean}</span>
            </span>
            {i < words.length - 1 ? ' ' : null}
          </Fragment>
        );
      })}
    </Tag>
  );
}

/** An endless, slowly scrolling strip. Pauses on hover. Content is duplicated for a seamless loop. */
export function Marquee({ children, speed = 45, reverse = false, className = '' }) {
  return (
    <div className={`marquee ${className}`} style={{ '--marquee-duration': `${speed}s` }}>
      <div className={`marquee-track ${reverse ? 'marquee-reverse' : ''}`}>
        <div className="marquee-group">{children}</div>
        <div className="marquee-group" aria-hidden="true">{children}</div>
      </div>
    </div>
  );
}
