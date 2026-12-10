"use client";

/**
 * Text-first, keyboard-friendly React Bits Infinite Menu adaptation.
 * https://reactbits.dev/components/infinite-menu
 * Only seven items are rendered. Avoids the WebGL/image texture pipeline
 * intended for galleries, since vocabulary items are plain text.
 */
import React, { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowLeft, ArrowRight, BookOpen, X } from 'lucide-react';

export default function VocabularyInfiniteMenu({ words, onChoose, onClose }) {
  const [selected, setSelected] = useState(0);
  const reduced = useReducedMotion();
  const length = words.length;
  const current = words[selected];

  useEffect(() => {
    if (!length) return undefined;
    const onKeyboard = (event) => {
      if (event.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyboard);
    return () => window.removeEventListener('keydown', onKeyboard);
  }, [length, onClose]);

  if (!current) return null;
  const move = (delta) => setSelected((index) => (index + delta + length) % length);
  const around = [-3, -2, -1, 0, 1, 2, 3].map((offset) => ({
    item: words[(selected + offset + length) % length],
    offset,
  }));
  return (
    <section
      className="card bg-base-100 border border-base-300 p-4 reactbits-infinite-menu"
      aria-label="Explore every borrowing term"
      onKeyDown={(event) => {
        if (event.key === 'ArrowRight') {
          event.preventDefault();
          move(1);
        }
        if (event.key === 'ArrowLeft') {
          event.preventDefault();
          move(-1);
        }
      }}
    >
      <header className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <BookOpen size={17} className="text-primary" aria-hidden="true" />
          <h2 className="font-semibold text-sm">Explore the term wheel</h2>
          <span className="badge badge-outline badge-sm">
            {selected + 1} / {length}
          </span>
        </div>
        <button
          type="button"
          className="btn btn-ghost btn-square btn-sm"
          onClick={onClose}
          aria-label="Close term wheel"
        >
          <X size={17} aria-hidden="true" />
        </button>
      </header>
      <p className="text-xs text-base-content/65">
        Explore financial terms using the circular selector.
      </p>
      <div
        className="reactbits-infinite-track"
        role="group"
        aria-label="Circular borrowing term selector"
      >
        <button
          type="button"
          className="btn btn-outline btn-square btn-sm"
          onClick={() => move(-1)}
          aria-label="Previous borrowing term"
        >
          <ArrowLeft size={17} aria-hidden="true" />
        </button>
        <div
          className="reactbits-infinite-wheel"
          tabIndex={0}
          role="listbox"
          aria-label="Borrowing terms"
        >
          {around.map(({ item, offset }) => (
            <motion.button
              type="button"
              role="option"
              key={item.word + ':' + offset}
              aria-selected={offset === 0}
              tabIndex={offset === 0 ? 0 : -1}
              className={'reactbits-infinite-word' + (offset === 0 ? ' is-active' : '')}
              animate={
                reduced
                  ? {}
                  : {
                      x: offset * 94,
                      y: Math.abs(offset) * 8,
                      rotateY: -offset * 17,
                      scale: offset === 0 ? 1 : Math.max(0.68, 1 - Math.abs(offset) * 0.12),
                      opacity: Math.abs(offset) === 3 ? 0.34 : offset === 0 ? 1 : 0.7,
                    }
              }
              initial={false}
              transition={{ type: 'spring', stiffness: 280, damping: 25, mass: 0.45 }}
              style={
                reduced
                  ? {
                      transform: 'translateX(' + offset * 94 + 'px)',
                      opacity: Math.abs(offset) === 3 ? 0.34 : 1,
                    }
                  : undefined
              }
              onClick={() => offset && move(offset)}
              aria-label={item.word}
            >
              {item.word}
            </motion.button>
          ))}
        </div>
        <button
          type="button"
          className="btn btn-outline btn-square btn-sm"
          onClick={() => move(1)}
          aria-label="Next borrowing term"
        >
          <ArrowRight size={17} aria-hidden="true" />
        </button>
      </div>

      <motion.div
        key={current.word}
        initial={reduced ? false : { opacity: 0, y: 5 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.16 }}
        className="reactbits-infinite-detail"
      >
        <h3 className="font-bold text-lg">{current.word}</h3>
        <p className="text-sm text-base-content/75 mt-1">{current.meaning}</p>
        <p className="text-sm italic mt-2">“{current.example}”</p>
        <div className="mt-3 flex gap-2 flex-wrap">
          
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => onChoose(current.word)}
          >
            Open calculator <ArrowRight size={15} aria-hidden="true" />
          </button>
        </div>
      </motion.div>
    </section>
  );
}
