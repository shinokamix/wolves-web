import React from 'react';
import styled from '@emotion/styled';
import { Select } from '@base-ui/react/select';
import { CaretDown, Check } from '@phosphor-icons/react';

const Trigger = styled(Select.Trigger)`
  display: inline-flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  height: 36px;
  min-width: 0;
  max-width: 100%;
  padding: 0 12px;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--surface);
  color: var(--text);
  font-size: 13px;
  cursor: pointer;
  [data-slot='select-value'] {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  svg {
    flex-shrink: 0;
    color: var(--muted);
  }
  &:hover,
  &[data-popup-open] {
    background: var(--subtle);
  }
  &:focus-visible {
    outline: 2px solid var(--text);
    outline-offset: 2px;
  }
`;
const Popup = styled(Select.Popup)`
  min-width: var(--anchor-width);
  max-width: calc(100vw - 32px);
  max-height: min(var(--available-height), 360px);
  overflow-y: auto;
  padding: 4px;
  border: 1px solid var(--border);
  border-radius: calc(var(--radius) + 2px);
  background: var(--surface);
  color: var(--text);
  font-family: var(--font-sans);
  font-size: 13px;
  outline: none;
  .item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    min-height: 32px;
    padding: 6px 8px;
    border-radius: 4px;
    cursor: pointer;
    outline: none;
  }
  .item[data-highlighted] {
    background: var(--subtle);
  }
  .indicator {
    display: inline-flex;
    margin-left: auto;
  }
`;

export function SelectField({
  label,
  className,
  value,
  items,
  onValueChange,
  icon,
}: {
  label: string;
  className?: string;
  value: string;
  items: readonly { value: string; label: string }[];
  onValueChange: (value: string) => void;
  icon?: React.ReactNode;
}) {
  return (
    <Select.Root
      value={value}
      items={items}
      onValueChange={(next) => {
        if (next !== null) onValueChange(next);
      }}
    >
      <Trigger aria-label={label} className={className}>
        {icon}
        <Select.Value data-slot="select-value" />
        <Select.Icon>
          <CaretDown size={14} />
        </Select.Icon>
      </Trigger>
      <Select.Portal>
        <Select.Positioner sideOffset={6} alignItemWithTrigger={false} style={{ zIndex: 70 }}>
          <Popup>
            <Select.List>
              {items.map((item) => (
                <Select.Item key={item.value} value={item.value} className="item">
                  <Select.ItemText>{item.label}</Select.ItemText>
                  <Select.ItemIndicator className="indicator">
                    <Check size={14} />
                  </Select.ItemIndicator>
                </Select.Item>
              ))}
            </Select.List>
          </Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  );
}
