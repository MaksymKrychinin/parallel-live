// Shared form helpers for the director-panel sections.
//
// Committed number inputs: the displayed value follows config (so external
// changes — loadPreset, quickStart, auto-expanded bounds — are reflected
// via the caller's `key` prop), but the action only fires on blur/Enter,
// not on every keystroke. onChange is a no-op so React doesn't fight the
// user's in-progress typing.
export const commitOnBlur = (handler: (value: number) => void) => ({
  onChange: () => {},
  onBlur: (e: React.FocusEvent<HTMLInputElement>) => handler(Number(e.target.value)),
  onKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') e.currentTarget.blur();
  },
});
