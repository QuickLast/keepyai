import type {ReactNode} from 'react';
import './focus-check.css';

type Replies = {
  onYes: () => void;
  onAddFive: () => void;
};

type FocusCheckProps = Replies & {
  visible: boolean;
  remainingMs: number;
  character: 'sun' | 'owl' | 'pug';
  face: ReactNode;
};

/** Render instead of the center mascot while visible; the spacer keeps the timer still. */
export function FocusCheck({visible,remainingMs,character,face}:FocusCheckProps) {
  if (!visible || remainingMs <= 0) return null;
  return <>
    <span className="keepy-focus-check-spacer" aria-hidden="true"/>
    <div className="keepy-focus-check" data-character={character}>
      <div className="keepy-focus-check-face" aria-hidden="true">{face}</div>
      <p className="keepy-focus-check-bubble" role="status">
        Осталось 5 минут.<br/>Успеваешь?
      </p>
    </div>
  </>;
}

/** Mount below the orbit, not on top of the timer or the navigation. */
export function FocusCheckActions({onYes,onAddFive}:Replies) {
  return <div className="keepy-focus-check-actions" role="group" aria-label="Ответить Кипи">
    <button type="button" className="btn white" onClick={onYes}>Успеваю</button>
    <button type="button" className="btn soft" onClick={onAddFive}>Ещё 5 мин</button>
  </div>;
}
