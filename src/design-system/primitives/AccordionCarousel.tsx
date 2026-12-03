import React, { useState, useEffect, useCallback } from 'react';
import { resolveAssetUrl } from '../../core/utils/assets';

export interface AccordionItemData {
  id: string;
  indexLabel: string;
  title: string;
  subtitle: string;
  image?: string | null;
  backgroundNode?: React.ReactNode;
  imageMode?: 'anatomy' | 'exercise';
  badge?: string;
  isCompleted?: boolean;
  isActionSlide?: boolean;
  onActionClick?: () => void;
  expandedContent: React.ReactNode;
}

interface AccordionCarouselProps {
  items: AccordionItemData[];
  activeIndex?: number | null;
  initialActiveIndex?: number | null;
  onActiveChange?: (item: AccordionItemData | null, index: number | null) => void;
  onReorder?: (fromIndex: number, toIndex: number) => void;
  footerAction?: React.ReactNode;
}

export const AccordionCarousel: React.FC<AccordionCarouselProps> = ({
  items,
  activeIndex: controlledIndex,
  initialActiveIndex = null,
  onActiveChange,
  onReorder,
  footerAction,
}) => {
  const [internalIndex, setInternalIndex] = useState<number | null>(initialActiveIndex);
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  const selectableCount = items.filter((i) => !i.isActionSlide).length;
  const isControlled = controlledIndex !== undefined;
  const activeIndex = isControlled ? controlledIndex : internalIndex;

  useEffect(() => {
    if (activeIndex !== null && selectableCount > 0 && activeIndex >= selectableCount) {
      const clamped = selectableCount - 1;
      if (!isControlled) setInternalIndex(clamped);
      if (onActiveChange && items[clamped]) onActiveChange(items[clamped], clamped);
    } else if (activeIndex !== null && selectableCount === 0) {
      if (!isControlled) setInternalIndex(null);
      onActiveChange?.(null, null);
    }
  }, [selectableCount, activeIndex, isControlled, items, onActiveChange]);

  const closeSlide = useCallback(() => {
    if (!isControlled) {
      setInternalIndex(null);
    }
    onActiveChange?.(null, null);
  }, [isControlled, onActiveChange]);

  const selectSlide = useCallback(
    (index: number) => {
      if (index < 0 || index >= items.length) return;
      const target = items[index];
      if (!target) return;

      if (target.isActionSlide) {
        target.onActionClick?.();
        return;
      }

      if (!isControlled) {
        setInternalIndex(index);
      }
      onActiveChange?.(target, index);
    },
    [items, isControlled, onActiveChange]
  );

  const handlePrev = useCallback(() => {
    if (selectableCount < 1) return;
    if (activeIndex === null) {
      selectSlide(selectableCount - 1);
      return;
    }
    if (selectableCount <= 1) return;
    const nextIdx = activeIndex > 0 ? activeIndex - 1 : selectableCount - 1;
    selectSlide(nextIdx);
  }, [activeIndex, selectableCount, selectSlide]);

  const handleNext = useCallback(() => {
    if (selectableCount < 1) return;
    if (activeIndex === null) {
      selectSlide(0);
      return;
    }
    if (selectableCount <= 1) return;
    const nextIdx = activeIndex < selectableCount - 1 ? activeIndex + 1 : 0;
    selectSlide(nextIdx);
  }, [activeIndex, selectableCount, selectSlide]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowLeft') handlePrev();
      if (e.key === 'ArrowRight') handleNext();
      if (e.key === 'Escape' && activeIndex !== null) closeSlide();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handlePrev, handleNext, activeIndex, closeSlide]);

  if (!items.length) return null;

  const isAllCollapsed = activeIndex === null;

  return (
    <div className="accordion-carousel-root">
      {/* Barra superior minimalista de posición y flechas ← / → */}
      <div className="accordion-nav-bar">
        <div className="accordion-nav-left">
          <span className="accordion-counter tabular-nums">
            {activeIndex !== null
              ? String(Math.min(activeIndex + 1, Math.max(1, selectableCount))).padStart(2, '0')
              : '--'}{' '}
            / {String(Math.max(1, selectableCount)).padStart(2, '0')}
          </span>
          {footerAction}
        </div>

        <div className="accordion-nav-arrows">
          <button
            type="button"
            className="accordion-arrow-btn"
            onClick={handlePrev}
            aria-label="Anterior"
            disabled={selectableCount < 1 || (activeIndex !== null && selectableCount <= 1)}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M15 18l-6-6 6-6" />
            </svg>
          </button>
          <button
            type="button"
            className="accordion-arrow-btn"
            onClick={handleNext}
            aria-label="Siguiente"
            disabled={selectableCount < 1 || (activeIndex !== null && selectableCount <= 1)}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M9 18l6-6-6-6" />
            </svg>
          </button>
        </div>
      </div>

      {/* Acordeón horizontal en escritorio / acordeón vertical táctil en móvil */}
      <ul className={`accordion-list ${isAllCollapsed ? 'all-collapsed' : ''}`}>
        {items.map((item, idx) => {
          const isActive = !item.isActionSlide && activeIndex !== null && idx === activeIndex;
          const canDrag = Boolean(onReorder) && !item.isActionSlide;

          return (
            <li
              key={item.id}
              tabIndex={0}
              draggable={canDrag}
              onDragStart={() => canDrag && setDragIndex(idx)}
              onDragOver={(e) => {
                if (canDrag) e.preventDefault();
              }}
              onDrop={() => {
                if (canDrag && dragIndex !== null && dragIndex !== idx && onReorder) {
                  onReorder(dragIndex, idx);
                }
                setDragIndex(null);
              }}
              onDragEnd={() => setDragIndex(null)}
              data-active={isActive ? 'true' : undefined}
              onClick={() => !isActive && selectSlide(idx)}
              onKeyDown={(e) => {
                if (!isActive && (e.key === 'Enter' || e.key === ' ')) {
                  e.preventDefault();
                  selectSlide(idx);
                }
              }}
              className={`accordion-slide ${isActive ? 'is-active' : 'is-collapsed'} ${
                item.isActionSlide ? 'is-action-slide' : ''
              } ${dragIndex === idx ? 'is-dragging' : ''}`}
            >
              {/* Resplandor ambiental sutil detrás de la figura */}
              {!item.isActionSlide && <div className="accordion-slide-ambient-glow" />}

              {/* Fondo visual monocromático (imagen específica o mapa corporal dinámico híbrido) */}
              {!item.isActionSlide && item.backgroundNode ? (
                <div className="accordion-slide-bg-node">{item.backgroundNode}</div>
              ) : (
                item.image &&
                !item.isActionSlide && (
                  <img
                    src={resolveAssetUrl(item.image)}
                    alt={item.title}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className={`accordion-slide-bg ${
                      item.imageMode === 'exercise' ? 'mode-exercise' : 'mode-anatomy'
                    }`}
                  />
                )
              )}

              {/* Cortina oscura que se desliza al expandir */}
              {!item.isActionSlide && <div className="accordion-slide-curtain" />}

              {/* Lámina de Acción (+ Nueva Rutina / + Añadir ejercicio) */}
              {item.isActionSlide ? (
                <div className="accordion-action-inner">
                  <span className="accordion-action-plus">+</span>
                  <span className="accordion-vertical-title">{item.title}</span>
                </div>
              ) : !isActive ? (
                /* Vista Colapsada: Vertical en escritorio / Barra horizontal legible en móvil */
                <div className="accordion-collapsed-inner">
                  <span className="accordion-collapsed-index tabular-nums">
                    {item.indexLabel}
                  </span>

                  <div className="accordion-collapsed-title-wrap">
                    <span className="accordion-vertical-title">{item.title}</span>
                    <span className="accordion-mobile-subtitle">{item.subtitle}</span>
                  </div>

                  {item.badge ? (
                    <span
                      className={`accordion-collapsed-badge tabular-nums ${
                        item.isCompleted ? 'completed' : ''
                      }`}
                    >
                      {item.badge}
                    </span>
                  ) : (
                    <span className="accordion-collapsed-dot" />
                  )}
                </div>
              ) : (
                /* Vista Expandida (data-active="true"): Encabezado + Botón cerrar (×) + Contenido */
                <div
                  className="accordion-expanded-inner"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="accordion-expanded-header">
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div className="accordion-expanded-kicker">
                        <span className="tabular-nums">{item.indexLabel}</span>
                        <span>•</span>
                        <span>{item.subtitle}</span>
                      </div>
                      <h2 className="accordion-expanded-title">{item.title}</h2>
                    </div>

                    <div className="accordion-expanded-header-right">
                      {item.badge && (
                        <span
                          className={`accordion-expanded-badge tabular-nums ${
                            item.isCompleted ? 'completed' : ''
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                      <button
                        type="button"
                        className="accordion-close-btn"
                        onClick={closeSlide}
                        aria-label="Contraer lámina"
                        title="Contraer (ESC)"
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
                          <line x1="18" y1="6" x2="6" y2="18" />
                          <line x1="6" y1="6" x2="18" y2="18" />
                        </svg>
                      </button>
                    </div>
                  </div>

                  <div className="accordion-expanded-body">{item.expandedContent}</div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
};
