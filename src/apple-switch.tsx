import {useId} from 'react';
import './focus-check.css';

type AppleSwitchProps = {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  hint?: string;
  disabled?: boolean;
};

export function AppleSwitch({label,checked,onChange,hint,disabled=false}:AppleSwitchProps) {
  const hintId=useId();
  return <button type="button" className="keepy-apple-switch" role="switch"
    aria-label={label} aria-checked={checked} aria-describedby={hint?hintId:undefined}
    onClick={()=>onChange(!checked)} disabled={disabled}>
    <span className="keepy-apple-switch-copy">
      <span>{label}</span>
      {hint&&<small id={hintId}>{hint}</small>}
    </span>
    <span className="keepy-apple-switch-track" aria-hidden="true"><span/></span>
  </button>;
}
