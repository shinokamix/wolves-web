import React from 'react';
import styled from '@emotion/styled';

const Wordmark = styled.span`
  font-weight: 600;
  letter-spacing: -0.065em;
  line-height: 1;
`;

export function BrandMark() {
  return <Wordmark>pulse.</Wordmark>;
}
