'use client'

import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useRouter } from 'next/navigation'

export default function RepartidorPanel() {
  const [pedidos, setPedidos] = useState([])
  const [usuario, setUsuario] = useState(null)
  const router = useRouter()

  useEffect(() => {
    const cargarDatos = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { router.push('/login'); return }

      const { data: perfil } = await supabase
        .from('usuarios')
        .select('*')
        .eq('id', user.id)
        .single()

      if (perfil?.rol !== 'repartidor') { router.push('/login'); return }

      setUsuario(perfil)

      const { data: pedidosData } = await supabase
        .from('pedidos')
        .select('*')
        .eq('repartidor_id', user.id)
        .in('estado', ['listo', 'en_proceso'])
        .order('creado_at', { ascending: false })

      setPedidos(pedidosData || [])
    }
    cargarDatos()
  }, [])

  const marcarEntregado = async (pedidoId) => {
    await supabase
      .from('pedidos')
      .update({ estado: 'entregado' })
      .eq('id', pedidoId)

    setPedidos(prev => prev.filter(p => p.id !== pedidoId))
  }

  const cerrarSesion = async () => {
    await supabase.auth.signOut()
    router.push('/login')
  }

  return (
    <div className="min-h-screen bg-gray-900">
      <nav className="bg-gray-800 px-6 py-4 flex justify-between items-center">
        <h1 className="text-white font-bold text-xl">Panel Repartidor</h1>
        <div className="flex items-center gap-4">
          <span className="text-green-400 text-sm">{usuario?.nombre}</span>
          <button onClick={cerrarSesion} className="text-gray-400 hover:text-white text-sm">
            Cerrar sesion
          </button>
        </div>
      </nav>

      <div className="p-6">
        <h2 className="text-white text-2xl font-bold mb-6">
          Mis pedidos asignados
        </h2>

        {pedidos.length === 0 ? (
          <div className="bg-gray-800 rounded-xl p-12 text-center">
            <p className="text-4xl mb-4">🛵</p>
            <p className="text-white font-bold text-lg">No tienes pedidos asignados</p>
            <p className="text-gray-400 text-sm mt-2">Cuando un pedido esté listo aparecerá aquí</p>
          </div>
        ) : (
          <div className="grid gap-4">
            {pedidos.map(p => (
              <div key={p.id} className="bg-gray-800 p-6 rounded-xl">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <p className="text-white font-bold text-lg">{p.cliente_nombre}</p>
                    <p className="text-gray-400 text-sm mt-1">📍 {p.cliente_direccion}</p>
                    <p className="text-gray-400 text-sm">📞 {p.cliente_telefono}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-green-400 font-bold text-xl">${p.total}</p>
                    <span className={`px-2 py-1 rounded-full text-xs ${
                      p.estado === 'listo'
                        ? 'bg-purple-900 text-purple-400'
                        : 'bg-yellow-900 text-yellow-400'
                    }`}>
                      {p.estado}
                    </span>
                  </div>
                </div>

                {p.notas && (
                  <p className="text-gray-400 text-sm bg-gray-700 p-3 rounded-lg mb-4">
                    📝 {p.notas}
                  </p>
                )}

                <button
                  onClick={() => marcarEntregado(p.id)}
                  className="w-full bg-green-500 text-white p-3 rounded-lg font-bold hover:bg-green-600"
                >
                  ✅ Marcar como entregado
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}