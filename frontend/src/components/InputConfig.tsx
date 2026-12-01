
type InputTextProps = {
  type: 'text' | 'number';
  name: string;
  value: string | number | null;
  setValue:
    | React.Dispatch<React.SetStateAction<string | null>>
    | React.Dispatch<React.SetStateAction<number | null>>;
  oldValue: string | number | null;
  updateCallback: (arg0: string, arg1: string | boolean | number | null) => void;
};

const InputConfig = ({ type, name, value, setValue, oldValue, updateCallback }: InputTextProps) => {
  const dirty = value !== null && value !== oldValue;

  // setValue is typed per `type`; callers pair 'number' with number state and 'text' with string state
  const assign = (next: string | number | null) =>
    (setValue as React.Dispatch<React.SetStateAction<string | number | null>>)(next);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    if (type === 'number') assign(raw === '' ? null : Number(raw));
    else assign(raw);
  };

  const save = (next: string | number | null) => updateCallback(name, next);

  return (
    <form
      className="input-config"
      onSubmit={event => {
        event.preventDefault();
        if (dirty) save(value);
      }}
    >
      <input
        type={type}
        name={name}
        aria-label={name.replace(/_/g, ' ')}
        value={value ?? ''}
        onChange={handleChange}
      />
      {dirty && (
        <>
          <button type="submit" className="btn-primary">
            Save
          </button>
          <button type="button" className="btn-ghost" onClick={() => assign(oldValue)}>
            Cancel
          </button>
        </>
      )}
      {!dirty && oldValue !== null && (
        <button type="button" className="btn-ghost" onClick={() => save(null)}>
          Reset
        </button>
      )}
    </form>
  );
};

export default InputConfig;
