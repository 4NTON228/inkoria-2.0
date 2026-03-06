'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import api from '../lib/api';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      const response = await api.post('/auth/login', { email, password });
      console.log('Ответ:', response.data);
      
      if (response.data.data?.accessToken) {
        localStorage.setItem('token', response.data.data.accessToken);
        router.push('/profile');
      } else {
        setError('Неверный формат ответа');
      }
    } catch (err) {
      setError('Ошибка входа');
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 flex items-center justify-center p-4">
      <div className="bg-gray-800 p-8 rounded-xl w-full max-w-md">
        <h1 className="text-3xl text-white mb-6 text-center">Вход</h1>
        {error && <p className="text-red-500 mb-4">{error}</p>}
        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="email"
            placeholder="Email"
            className="w-full bg-gray-700 text-white p-3 rounded"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <input
            type="password"
            placeholder="Пароль"
            className="w-full bg-gray-700 text-white p-3 rounded"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <button type="submit" className="w-full bg-purple-600 text-white p-3 rounded">
            Войти
          </button>
        </form>
      </div>
    </div>
  );
}
