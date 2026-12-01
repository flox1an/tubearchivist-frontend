type ToggleConfigProps = {
  name: string;
  value: boolean;
  text?: string;
  updateCallback: (name: string, value: boolean) => void;
  resetCallback?: (arg0: boolean) => void;
};

const ToggleConfig = ({ name, value, text, updateCallback, resetCallback }: ToggleConfigProps) => (
  <div className="toggle">
    {text && <span>{text}</span>}
    <input
      className="switch"
      role="switch"
      name={name}
      type="checkbox"
      aria-label={text ?? name.replace(/_/g, ' ')}
      checked={value}
      onChange={event => updateCallback(name, event.target.checked)}
    />
    {resetCallback !== undefined && (
      <button className="btn-ghost" onClick={() => resetCallback(false)}>
        Reset
      </button>
    )}
  </div>
);

export default ToggleConfig;
