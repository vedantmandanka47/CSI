'use client';

import {
  Component,
  createRef,
  useLayoutEffect,
  useRef,
  type ComponentProps,
  type ReactNode,
} from 'react';

// Only a non-interactive visual copy survives unmount. Never duplicate form data.
export function exitVisual(el: HTMLElement, rect = el.getBoundingClientRect()) {
  if (!rect.width || !rect.height || !el.animate || document.hidden) return;
  const ghost = document.createElement('div');
  ghost.inert = true;
  ghost.setAttribute('aria-hidden', 'true');
  ghost.className = 'motion-exit';
  const content = el.cloneNode(true) as HTMLElement;
  content
    .querySelectorAll('input,select,textarea,video,iframe,img,canvas,script,object')
    .forEach((node) => node.remove());
  for (const node of [content, ...content.querySelectorAll('[id]')]) node.removeAttribute('id');
  content.removeAttribute('open');
  Object.assign(content.style, {
    position: 'static',
    margin: '0',
    display: el.tagName === 'TR' ? 'table' : 'block',
    width: '100%',
    height: '100%',
    animation: 'none',
  });
  Object.assign(ghost.style, {
    top: rect.top + 'px',
    left: rect.left + 'px',
    width: rect.width + 'px',
    height: rect.height + 'px',
  });
  ghost.append(content);
  document.body.append(ghost);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const animation = ghost.animate(
    [{ opacity: 1 }, { opacity: 0, transform: reduce ? 'none' : 'translateY(5px)' }],
    { duration: 130, easing: 'ease-in' },
  );
  animation.onfinish = animation.oncancel = () => ghost.remove();
}

export function MotionPanel(props: ComponentProps<'div'>) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const node = ref.current;
    return () => {
      if (node) exitVisual(node);
    };
  }, []);
  return <div {...props} ref={ref} />;
}

type Props = {
  as: 'ul' | 'ol' | 'tbody';
  children?: ReactNode;
} & React.HTMLAttributes<HTMLElement>;
type Positions = Map<Element, DOMRect>;

// Snapshot before React moves keyed children. Read all positions before writing transforms.
export class MotionList extends Component<Props> {
  private root = createRef<HTMLElement>();
  private positions(): Positions {
    const children = this.root.current?.children;
    return new Map(Array.from(children ?? [], (el) => [el, el.getBoundingClientRect()]));
  }
  getSnapshotBeforeUpdate() {
    return this.positions();
  }
  componentDidUpdate(_props: Props, _state: unknown, before: Positions) {
    const after = this.positions();
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timing = { duration: 190, easing: 'cubic-bezier(0.16,1,0.3,1)' };
    for (const [el, rect] of after) {
      if (!el.animate || !rect.width) continue;
      const old = before.get(el);
      if (!old) el.animate([{ opacity: 0 }, { opacity: 1 }], timing);
      else if (!reduce && old.y !== rect.y)
        el.animate(
          [{ transform: 'translateY(' + (old.y - rect.y) + 'px)' }, { transform: 'none' }],
          timing,
        );
    }
    for (const [el, rect] of before)
      if (!after.has(el) && el instanceof HTMLElement) exitVisual(el, rect);
  }
  render() {
    const { as: Tag, ...props } = this.props;
    return (
      <Tag
        {...props}
        ref={
          this.root as React.RefObject<
            HTMLUListElement & HTMLOListElement & HTMLTableSectionElement
          >
        }
      />
    );
  }
}
