'use client'

import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { useRouter } from 'next/navigation'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const router = useRouter()

  const handleLogin = async (e) => {
    e.preventDefault()
    setError('')

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password
    })

    if (error) {
      setError('Correo o contraseña incorrectos')
      return
    }

    const { data: perfil } = await supabase
      .from('usuarios')
      .select('*')
      .eq('id', data.user.id)
      .single()

    if (perfil?.rol === 'super_admin') {
      router.push('/dashboard')
    } else if (perfil?.rol === 'cliente') {
      router.push('/cliente')
    } else if (perfil?.rol === 'repartidor') {
      router.push('/repartidor')
    } else {
      setError('No tienes acceso asignado')
    }
  }

  return (
    <div className="min-h-screen bg-gray-900 flex items-center justify-center">
      <div className="bg-gray-800 p-8 rounded-xl w-full max-w-md">
        <h1 className="text-white text-2xl font-bold mb-6 text-center">
          CRM Ventas
        </h1>

        {error && (
          <p className="text-red-400 text-sm mb-4 text-center">{error}</p>
        )}

        <form onSubmit={handleLogin} className="flex flex-col gap-4">
          <input
            type="email"
            placeholder="Correo electrónico"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="bg-gray-700 text-white p-3 rounded-lg outline-none"
          />
          <input
            type="password"
            placeholder="Contraseña"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="bg-gray-700 text-white p-3 rounded-lg outline-none"
          />
          <button
            type="submit"
            className="bg-green-500 text-white p-3 rounded-lg font-bold hover:bg-green-600"
          >
            Iniciar sesión
          </button>
        </form>
      </div>
    </div>
  )
}