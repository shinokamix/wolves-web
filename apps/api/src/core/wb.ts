export const wbMock = process.env.WB_MOCK === 'true';
if (wbMock && process.env.NODE_ENV === 'production') {
  throw new Error('WB_MOCK is only available outside production');
}
