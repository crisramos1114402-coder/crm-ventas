'use client'

import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useRouter } from 'next/navigation'

export default function BotPanel() {
  const [tenant, setTenant] = useState(null)
  const [tenantId, setTenantId] = useState(null)
  const [botNombre, setBotNombre] = useState('')
  const [botPersonalidad, setBotPersonalidad] = useState('')
  const [botHorarioInicio, setBotHorarioInicio] = useState('08:00')
  const [botHorarioFin, setBotHorarioFin] = useState('22:00')
  const [botActivo, setBotActivo] = useState(true)
  const [guardando, setGuardando] = useState(false)
  const [mensaje, setMensaje] = useState('')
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

      if (perfil?.rol !== 'cliente') { router.push('/login'); return }

      const { data: tenantData } = await supabase
        .from('tenants')
        .select('*')
        .eq('id', perfil.tenant_id)
        .single()

      setTenant(tenantData)
      setTenantId(perfil.tenant_id)
      setBotNombre(tenantData.bot_nombre || '')
      setBotPersonalidad(tenantData.bot_personalidad || '')
      setBotHorarioInicio(tenantData.bot_horario_inicio || '08:00')
      setBotHorarioFin(tenantData.bot_horario_fin || '22:00')
      setBotActivo(tenantData.bot_activo ?? true)
    }
    cargarDatos()
  }, [])

  const guardarConfig = async () => {
    setGuardando(true)
    setMensaje('')
    const { error } = await supabase
      .from('tenants')
      .update({
        bot_nombre: botNombre,
        bot_personalidad: botPersonalidad,
        bot_horario_inicio: botHorarioInicio,
        bot_horario_fin: botHorarioFin,
        bot_activo: botActivo,
      })
      .eq('id', tenantId)

    if (error) {
      setMensaje('Error al guardar')
    } else {
      setMensaje('Configuracion guardada exitosamente')
    }
    setGuardando(false)
    setTimeout(() => setMensaje(''), 3000)
  }

  const cerrarSesion = async () => {
    await supabase.auth.signOut()
    router.push('/login')
  }

  return (
    <div className="min-h-screen bg-gray-900">
      <nav className="bg-gray-800 px-6 py-4 flex justify-between items-center">
        <h1 className="text-white font-bold text-xl">{tenant?.nombre || 'Mi Negocio'}</h1>
        <div className="flex items-center gap-4">
          <a href="/cliente" className="text-gray-400 hover:text-white text-sm">← Volver al panel</a>
          <button onClick={cerrarSesion} className="text-gray-400 hover:text-white text-sm">Cerrar sesion</button>
        </div>
      </nav>

      <div className="max-w-2xl mx-auto p-8">
        <h2 className="text-white text-2xl font-bold mb-2">Configuracion del Bot</h2>
        <p className="text-gray-400 text-sm mb-8">Personaliza como tu bot atendera a los clientes por WhatsApp e Instagram</p>

        {mensaje && (
          <p className={`text-sm mb-6 text-center p-3 rounded-lg ${mensaje.includes('Error') ? 'bg-red-900 text-red-400' : 'bg-green-900 text-green-400'}`}>
            {mensaje}
          </p>
        )}

        <div className="bg-gray-800 rounded-xl p-6 flex flex-col gap-6">

          {/* Bot activo/inactivo */}
          <div className="flex justify-between items-center">
            <div>
              <p className="text-white font-bold">Bot activo</p>
              <p className="text-gray-400 text-sm">El bot responde automaticamente a los mensajes</p>
            </div>
            <button onClick={() => setBotActivo(!botActivo)}
              className={`w-14 h-7 rounded-full transition-colors ${botActivo ? 'bg-green-500' : 'bg-gray-600'} relative`}>
              <span className={`absolute top-1 w-5 h-5 bg-white rounded-full transition-all ${botActivo ? 'left-8' : 'left-1'}`} />
            </button>
          </div>

          <hr className="border-gray-700" />

          {/* Nombre del bot */}
          <div>
            <label className="text-white font-bold block mb-2">Nombre del bot</label>
            <p className="text-gray-400 text-sm mb-3">Asi se presentara el bot con los clientes</p>
            <input type="text" value={botNombre} onChange={e => setBotNombre(e.target.value)}
              placeholder="ej: Sofia, Carlos, Asistente..." className="bg-gray-700 text-white p-3 rounded-lg outline-none w-full" />
          </div>

          {/* Personalidad */}
          <div>
            <label className="text-white font-bold block mb-2">Personalidad</label>
            <p className="text-gray-400 text-sm mb-3">Describe como quieres que hable el bot</p>
            <textarea value={botPersonalidad} onChange={e => setBotPersonalidad(e.target.value)}
              placeholder="ej: amable, divertido y rapido. Usa emojis ocasionalmente." rows={3}
              className="bg-gray-700 text-white p-3 rounded-lg outline-none w-full resize-none" />
          </div>

          {/* Horario */}
          <div>
            <label className="text-white font-bold block mb-2">Horario de atencion</label>
            <p className="text-gray-400 text-sm mb-3">Fuera de este horario el bot avisara que esta cerrado</p>
            <div className="flex gap-4">
              <div className="flex-1">
                <p className="text-gray-400 text-xs mb-1">Apertura</p>
                <input type="time" value={botHorarioInicio} onChange={e => setBotHorarioInicio(e.target.value)}
                  className="bg-gray-700 text-white p-3 rounded-lg outline-none w-full" />
              </div>
              <div className="flex-1">
                <p className="text-gray-400 text-xs mb-1">Cierre</p>
                <input type="time" value={botHorarioFin} onChange={e => setBotHorarioFin(e.target.value)}
                  className="bg-gray-700 text-white p-3 rounded-lg outline-none w-full" />
              </div>
            </div>
          </div>

          <button onClick={guardarConfig} disabled={guardando}
            className="bg-green-500 text-white p-3 rounded-lg font-bold hover:bg-green-600 disabled:opacity-50 mt-2">
            {guardando ? 'Guardando...' : 'Guardar configuracion'}
          </button>

        </div>
      </div>
    </div>
  )
}