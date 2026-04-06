'use client'

import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useRouter } from 'next/navigation'

export default function Dashboard() {
  const [tenants, setTenants] = useState([])
  const [mostrarModal, setMostrarModal] = useState(false)
  const [nombre, setNombre] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [cargando, setCargando] = useState(false)
  const [mensaje, setMensaje] = useState('')
  const router = useRouter()

  useEffect(() => {
    const cargarDatos = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { router.push('/login'); return }
      cargarTenants()
    }
    cargarDatos()
  }, [])

  const cargarTenants = async () => {
    const { data } = await supabase.from('tenants').select('*')
    setTenants(data || [])
  }

  const crearCuenta = async () => {
    setCargando(true)
    setMensaje('')

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
    })

    if (error) {
      setMensaje('Error: ' + error.message)
      setCargando(false)
      return
    }

    const { data: tenant } = await supabase
      .from('tenants')
      .insert({ nombre, email, plan: 'starter', activo: true })
      .select()
      .single()

    await supabase.from('usuarios').insert({
      id: data.user.id,
      email,
      nombre,
      rol: 'cliente',
      tenant_id: tenant.id,
    })

    setMensaje('Cuenta creada exitosamente')
    setNombre('')
    setEmail('')
    setPassword('')
    cargarTenants()
    setCargando(false)
    setTimeout(() => {
      setMostrarModal(false)
      setMensaje('')
    }, 2000)
  }

  const cerrarSesion = async () => {
    await supabase.auth.signOut()
    router.push('/login')
  }

  return (
    <div className="min-h-screen bg-gray-900">
      <nav className="bg-gray-800 px-6 py-4 flex justify-between items-center">
        <h1 className="text-white font-bold text-xl">CRM Ventas</h1>
        <div className="flex items-center gap-4">
          <span className="text-green-400 text-sm">Super Admin</span>
          <button onClick={cerrarSesion} className="text-gray-400 hover:text-white text-sm">
            Cerrar sesion
          </button>
        </div>
      </nav>

      <div className="p-6">
        <h2 className="text-white text-2xl font-bold mb-6">Panel de Control</h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <div className="bg-gray-800 p-6 rounded-xl">
            <p className="text-gray-400 text-sm">Cuentas activas</p>
            <p className="text-white text-4xl font-bold mt-2">
              {tenants.filter(t => t.activo).length}
            </p>
          </div>
          <div className="bg-gray-800 p-6 rounded-xl">
            <p className="text-gray-400 text-sm">Total cuentas</p>
            <p className="text-white text-4xl font-bold mt-2">{tenants.length}</p>
          </div>
          <div className="bg-gray-800 p-6 rounded-xl">
            <p className="text-gray-400 text-sm">Ingresos del mes</p>
            <p className="text-green-400 text-4xl font-bold mt-2">
              ${tenants.filter(t => t.activo).length * 100}
            </p>
          </div>
        </div>

        <div className="bg-gray-800 rounded-xl p-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-white font-bold text-lg">Cuentas de clientes</h3>
            <button
              onClick={() => setMostrarModal(true)}
              className="bg-green-500 text-white px-4 py-2 rounded-lg text-sm font-bold hover:bg-green-600"
            >
              + Nueva cuenta
            </button>
          </div>

          {tenants.length === 0 ? (
            <p className="text-gray-400 text-center py-8">No hay cuentas creadas aun</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-gray-400 border-b border-gray-700">
                  <th className="text-left py-2">Nombre</th>
                  <th className="text-left py-2">Email</th>
                  <th className="text-left py-2">Plan</th>
                  <th className="text-left py-2">Estado</th>
                </tr>
              </thead>
              <tbody>
                {tenants.map(t => (
                  <tr key={t.id} className="border-b border-gray-700">
                    <td className="text-white py-3">{t.nombre}</td>
                    <td className="text-gray-400 py-3">{t.email}</td>
                    <td className="text-gray-400 py-3">{t.plan}</td>
                    <td className="py-3">
                      <span className={`px-2 py-1 rounded-full text-xs ${t.activo ? 'bg-green-900 text-green-400' : 'bg-red-900 text-red-400'}`}>
                        {t.activo ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {mostrarModal && (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50">
          <div className="bg-gray-800 p-8 rounded-xl w-full max-w-md">
            <h3 className="text-white font-bold text-xl mb-6">Crear cuenta de cliente</h3>

            {mensaje && (
              <p className={`text-sm mb-4 text-center ${mensaje.includes('Error') ? 'text-red-400' : 'text-green-400'}`}>
                {mensaje}
              </p>
            )}

            <div className="flex flex-col gap-4">
              <input
                type="text"
                placeholder="Nombre del negocio"
                value={nombre}
                onChange={e => setNombre(e.target.value)}
                className="bg-gray-700 text-white p-3 rounded-lg outline-none"
              />
              <input
                type="email"
                placeholder="Correo del cliente"
                value={email}
                onChange={e => setEmail(e.target.value)}
                className="bg-gray-700 text-white p-3 rounded-lg outline-none"
              />
              <input
                type="password"
                placeholder="Contrasena temporal"
                value={password}
                onChange={e => setPassword(e.target.value)}
                className="bg-gray-700 text-white p-3 rounded-lg outline-none"
              />
              <div className="flex gap-3 mt-2">
                <button
                  onClick={() => setMostrarModal(false)}
                  className="flex-1 bg-gray-700 text-white p-3 rounded-lg hover:bg-gray-600"
                >
                  Cancelar
                </button>
                <button
                  onClick={crearCuenta}
                  disabled={cargando}
                  className="flex-1 bg-green-500 text-white p-3 rounded-lg font-bold hover:bg-green-600 disabled:opacity-50"
                >
                  {cargando ? 'Creando...' : 'Crear cuenta'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
