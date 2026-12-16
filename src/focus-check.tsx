import type {ReactNode} from 'react';
import './focus-check.css';

type FocusCheckProps = {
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
        {remainingMs<=30_000?'До 30 секунд.':remainingMs<=60_000?'До минуты.':remainingMs<=120_000?'До 2 минут.':'До 5 минут.'}<br/>Успеваешь?
      </p>
    </div>
  </>;
}
