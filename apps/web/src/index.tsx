/* eslint-disable react/display-name */
import React from 'react';
import ReactDOM from 'react-dom/client';

import App from './app/app';

export default () => <App />;

let rootElement: ReactDOM.Root | undefined;

export const mount = (
  Component: React.ComponentType,
  element = document.getElementById('app')!,
) => {
  rootElement = ReactDOM.createRoot(element);
  const render = () => {
    rootElement?.render(
      <React.StrictMode>
        <Component />
      </React.StrictMode>,
    );
  };

  render();

  if (module.hot) {
    module.hot.accept('./app/app', render);
  }
};

export const unmount = () => {
  rootElement?.unmount();
  rootElement = undefined;
};
