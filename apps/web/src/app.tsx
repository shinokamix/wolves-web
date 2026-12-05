import React from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { appBase } from '@/lib/navigation';
import HomePage from '@/pages/home';

function NotFoundPage() {
  return (
    <main>
      <h1>404</h1>
      <p>Page not found.</p>
    </main>
  );
}

export default function App() {
  return (
    <BrowserRouter basename={appBase()}>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  );
}
