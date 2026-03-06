'use client';

import { useState } from 'react';
import axios from 'axios';

export default function TestPage() {
  const [result, setResult] = useState('');

  const testLogin = async () => {
    try {
      setResult('Отправка запроса...');
      
      const response = await axios.post('http://localhost:3002/api/v1/auth/login', {
        email: 'user@inkoria.com',
        password: 'user123456'
      });
      
      setResult(JSON.stringify(response.data, null, 2));
      console.log('Успех:', response.data);
    } catch (error: any) {
      setResult('Ошибка: ' + error.message);
      console.error('Ошибка:', error);
    }
  };

  return (
    <div className="p-8">
      <h1 className="text-2xl mb-4">Тест API</h1>
      <button 
        onClick={testLogin}
        className="bg-blue-500 text-white px-4 py-2 rounded mb-4"
      >
        Тест логина
      </button>
      <pre className="bg-gray-100 p-4 rounded">
        {result}
      </pre>
    </div>
  );
}
