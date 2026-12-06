import React from 'react';
import { Field } from '@base-ui/react/field';
import { Input } from '@base-ui/react/input';
import styled from '@emotion/styled';

const Root = styled(Field.Root)`
  display: flex;
  flex-direction: column;
  gap: 6px;

  label {
    font-size: 13px;
    font-weight: 500;
  }

  .control {
    position: relative;
    display: flex;
    align-items: center;
  }

  input {
    width: 100%;
    height: 36px;
    padding: 0 12px;
    border: 1px solid var(--border);
    border-radius: var(--radius);
    background: var(--surface);
  }

  .control:has(.end) input {
    padding-right: 36px;
  }

  input:focus {
    outline: none;
    border-color: var(--text);
  }

  input[data-invalid] {
    border-color: var(--danger);
  }

  input:disabled {
    background: var(--subtle);
    color: var(--muted);
  }

  .end {
    position: absolute;
    right: 6px;
    display: inline-flex;
  }

  .meta {
    min-height: 18px;
    font-size: 12px;
    line-height: 18px;
  }

  .hint {
    color: var(--muted);
  }

  .error {
    color: var(--danger);
  }

  &[data-invalid] .hint {
    display: none;
  }
`;

export interface TextFieldProps extends Omit<
  React.ComponentPropsWithoutRef<typeof Input>,
  'className'
> {
  name: string;
  label: string;
  hint?: string;
  validate?: Field.Root.Props['validate'];
  endAdornment?: React.ReactNode;
}

export function TextField({
  name,
  label,
  hint,
  validate,
  endAdornment,
  ...inputProps
}: TextFieldProps) {
  return (
    <Root name={name} validate={validate}>
      <Field.Label>{label}</Field.Label>
      <div className="control">
        <Input {...inputProps} />
        {endAdornment ? <div className="end">{endAdornment}</div> : null}
      </div>
      <div className="meta">
        <Field.Error className="error" />
        {hint ? <Field.Description className="hint">{hint}</Field.Description> : null}
      </div>
    </Root>
  );
}
