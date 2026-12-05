import React from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { appBase } from '@/lib/navigation';
import HomePage from '@/pages/home';
import './generated/styles.css';

function NotFoundPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col items-center justify-center px-6 text-center">
      <h1 className="text-2xl font-semibold">404</h1>
      <p className="mt-2 text-muted-foreground">Page not found.</p>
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
