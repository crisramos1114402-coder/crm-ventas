'use client'

import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useRouter } from 'next/navigation'

export default function ClientePanel() {
  const [tenant, setTenant] = useState(null)
  const [pedidos, setPedidos] = useState([])
  const [productos, setProductos] = useState([])
  const [seccion, setSeccion] = useState('dashboard')
  const [repartidores, setRepartidores] = useState([])
  const [tenantId, setTenantId] = useState(null)
  const [mostrarModalRepartidor, setMostrarModalRepartidor] = useState(false)
  const [nombreRep, setNombreRep] = useState('')
  const [emailRep, setEmailRep] = useState('')
  const [passwordRep, setPasswordRep] = useState('')
  const [cargandoRep, setCargandoRep] = useState(false)
  const [mensajeRep, setMensajeRep] = useState('')
  const [mostrarModalProducto, setMostrarModalProducto] = useState(false)
  const [nombreProducto, setNombreProducto] = useState('')
  const [descripcionProducto, setDescripcionProducto] = useState('')
  const [precioProducto, setPrecioProducto] = useState('')
  const [categoriaProducto, setCategoriaProducto] = useState('')
  const [opcionesTexto, setOpcionesTexto] = useState('')
  const [cargandoProducto, setCargandoProducto] = useState(false)
  const [mensajeProducto, setMensajeProducto] = useState('')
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

      const { data: pedidosData } = await supabase
        .from('pedidos')
        .select('*')
        .eq('tenant_id', perfil.tenant_id)
        .order('creado_at', { ascending: false })
      setPedidos(pedidosData || [])

      const { data: productosData } = await supabase
        .from('productos')
        .select('*')
        .eq('tenant_id', perfil.tenant_id)
      setProductos(productosData || [])

      const { data: repartidoresData } = await supabase
        .from('usuarios')
        .select('*')
        .eq('tenant_id', perfil.tenant_id)
        .eq('rol', 'repartidor')
      setRepartidores(repartidoresData || [])
    }
    cargarDatos()
  }, [])

  const cerrarSesion = async () => {
    await supabase.auth.signOut()
    router.push('/login')
  }

  const crearRepartidor = async () => {
    setCargandoRep(true)
    setMensajeRep('')
    const { data, error } = await supabase.auth.signUp({ email: emailRep, password: passwordRep })
    if (error) { setMensajeRep('Error: ' + error.message); setCargandoRep(false); return }
    await supabase.from('usuarios').insert({ id: data.user.id, email: emailRep, nombre: nombreRep, rol: 'repartidor', tenant_id: tenantId })
    setMensajeRep('Repartidor creado exitosamente')
    setNombreRep(''); setEmailRep(''); setPasswordRep('')
    const { data: rep } = await supabase.from('usuarios').select('*').eq('tenant_id', tenantId).eq('rol', 'repartidor')
    setRepartidores(rep || [])
    setCargandoRep(false)
    setTimeout(() => { setMostrarModalRepartidor(false); setMensajeRep('') }, 2000)
  }

  const crearProducto = async () => {
    setCargandoProducto(true)
    setMensajeProducto('')

    // Convertir el texto de opciones en un array limpio
    // Ejemplo: "Grande, Mediana, Pequeña" → ["Grande", "Mediana", "Pequeña"]
    const opcionesArray = opcionesTexto
      ? opcionesTexto.split(',').map(o => o.trim()).filter(o => o !== '')
      : []

    const { error } = await supabase.from('productos').insert({
      tenant_id: tenantId,
      nombre: nombreProducto,
      descripcion: descripcionProducto,
      precio: parseFloat(precioProducto),
      categoria: categoriaProducto,
      disponible: true,
      opciones: opcionesArray.length > 0 ? { lista: opcionesArray } : null,
    })

    if (error) { setMensajeProducto('Error al guardar'); setCargandoProducto(false); return }
    setMensajeProducto('Producto agregado exitosamente')
    setNombreProducto(''); setDescripcionProducto(''); setPrecioProducto(''); setCategoriaProducto(''); setOpcionesTexto('')
    const { data: prod } = await supabase.from('productos').select('*').eq('tenant_id', tenantId)
    setProductos(prod || [])
    setCargandoProducto(false)
    setTimeout(() => { setMostrarModalProducto(false); setMensajeProducto('') }, 2000)
  }

  const totalGanancias = pedidos
    .filter(p => p.estado === 'entregado')
    .reduce((acc, p) => acc + (p.total || 0), 0)

  return (
    <div className="min-h-screen bg-gray-900">
      <nav className="bg-gray-800 px-6 py-4 flex justify-between items-center">
        <h1 className="text-white font-bold text-xl">{tenant?.nombre || 'Mi Negocio'}</h1>
        <div className="flex items-center gap-4">
          <span className="text-green-400 text-sm">Plan {tenant?.plan}</span>
          <button onClick={cerrarSesion} className="text-gray-400 hover:text-white text-sm">Cerrar sesion</button>
        </div>
      </nav>

      <div className="flex">
        <aside className="w-48 bg-gray-800 min-h-screen p-4">
          {['dashboard', 'pedidos', 'productos', 'repartidores'].map(s => (
            <button key={s} onClick={() => setSeccion(s)}
              className={`w-full text-left px-4 py-3 rounded-lg mb-2 text-sm capitalize ${seccion === s ? 'bg-green-500 text-white font-bold' : 'text-gray-400 hover:text-white'}`}>
              {s}
            </button>
          ))}
        </aside>

        <main className="flex-1 p-6">

          {seccion === 'dashboard' && (
            <div>
              <h2 className="text-white text-2xl font-bold mb-6">Resumen</h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-gray-800 p-6 rounded-xl">
                  <p className="text-gray-400 text-sm">Pedidos hoy</p>
                  <p className="text-white text-4xl font-bold mt-2">
                    {pedidos.filter(p => new Date(p.creado_at).toDateString() === new Date().toDateString()).length}
                  </p>
                </div>
                <div className="bg-gray-800 p-6 rounded-xl">
                  <p className="text-gray-400 text-sm">Total pedidos</p>
                  <p className="text-white text-4xl font-bold mt-2">{pedidos.length}</p>
                </div>
                <div className="bg-gray-800 p-6 rounded-xl">
                  <p className="text-gray-400 text-sm">Ganancias totales</p>
                  <p className="text-green-400 text-4xl font-bold mt-2">${totalGanancias}</p>
                </div>
              </div>
            </div>
          )}

          {seccion === 'pedidos' && (
            <div>
              <h2 className="text-white text-2xl font-bold mb-6">Pedidos</h2>
              {pedidos.length === 0 ? (
                <p className="text-gray-400 text-center py-8">No hay pedidos aun</p>
              ) : (
                <div className="grid gap-4">
                  {pedidos.map(p => (
                    <div key={p.id} className="bg-gray-800 p-4 rounded-xl">
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="text-white font-bold">{p.cliente_nombre}</p>
                          <p className="text-gray-400 text-sm">{p.cliente_direccion}</p>
                          <p className="text-gray-400 text-sm">Canal: {p.canal}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-green-400 font-bold">${p.total}</p>
                          <span className={`px-2 py-1 rounded-full text-xs ${
                            p.estado === 'nuevo' ? 'bg-blue-900 text-blue-400' :
                            p.estado === 'en_proceso' ? 'bg-yellow-900 text-yellow-400' :
                            p.estado === 'listo' ? 'bg-purple-900 text-purple-400' :
                            'bg-green-900 text-green-400'}`}>
                            {p.estado}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {seccion === 'productos' && (
            <div>
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-white text-2xl font-bold">Productos</h2>
                <button onClick={() => setMostrarModalProducto(true)}
                  className="bg-green-500 text-white px-4 py-2 rounded-lg text-sm font-bold hover:bg-green-600">
                  + Agregar producto
                </button>
              </div>
              {productos.length === 0 ? (
                <p className="text-gray-400 text-center py-8">No hay productos en el menu aun</p>
              ) : (
                <div className="grid gap-4">
                  {productos.map(p => (
                    <div key={p.id} className="bg-gray-800 p-4 rounded-xl flex justify-between items-center">
                      <div>
                        <p className="text-white font-bold">{p.nombre}</p>
                        <p className="text-gray-400 text-sm">{p.descripcion}</p>
                        <p className="text-gray-400 text-sm">Categoria: {p.categoria}</p>
                        {p.opciones?.lista?.length > 0 && (
                          <p className="text-blue-400 text-xs mt-1">
                            Opciones: {p.opciones.lista.join(', ')}
                          </p>
                        )}
                      </div>
                      <div className="text-right">
                        <p className="text-green-400 font-bold">${p.precio}</p>
                        <span className={`px-2 py-1 rounded-full text-xs ${p.disponible ? 'bg-green-900 text-green-400' : 'bg-red-900 text-red-400'}`}>
                          {p.disponible ? 'Disponible' : 'Agotado'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {mostrarModalProducto && (
                <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50">
                  <div className="bg-gray-800 p-8 rounded-xl w-full max-w-md">
                    <h3 className="text-white font-bold text-xl mb-6">Agregar producto</h3>
                    {mensajeProducto && (
                      <p className={`text-sm mb-4 text-center ${mensajeProducto.includes('Error') ? 'text-red-400' : 'text-green-400'}`}>
                        {mensajeProducto}
                      </p>
                    )}
                    <div className="flex flex-col gap-4">
                      <input type="text" placeholder="Nombre del producto" value={nombreProducto}
                        onChange={e => setNombreProducto(e.target.value)} className="bg-gray-700 text-white p-3 rounded-lg outline-none" />
                      <input type="text" placeholder="Descripcion" value={descripcionProducto}
                        onChange={e => setDescripcionProducto(e.target.value)} className="bg-gray-700 text-white p-3 rounded-lg outline-none" />
                      <input type="number" placeholder="Precio" value={precioProducto}
                        onChange={e => setPrecioProducto(e.target.value)} className="bg-gray-700 text-white p-3 rounded-lg outline-none" />
                      <input type="text" placeholder="Categoria (ej: Pizzas, Bebidas)" value={categoriaProducto}
                        onChange={e => setCategoriaProducto(e.target.value)} className="bg-gray-700 text-white p-3 rounded-lg outline-none" />
                      <div>
                        <input type="text" placeholder="Opciones separadas por coma (ej: Grande, Mediana, Pequeña)" value={opcionesTexto}
                          onChange={e => setOpcionesTexto(e.target.value)} className="bg-gray-700 text-white p-3 rounded-lg outline-none w-full" />
                        <p className="text-gray-500 text-xs mt-1 ml-1">Opcional — para tamanos, sabores o extras</p>
                      </div>
                      <div className="flex gap-3 mt-2">
                        <button onClick={() => setMostrarModalProducto(false)}
                          className="flex-1 bg-gray-700 text-white p-3 rounded-lg hover:bg-gray-600">Cancelar</button>
                        <button onClick={crearProducto} disabled={cargandoProducto}
                          className="flex-1 bg-green-500 text-white p-3 rounded-lg font-bold hover:bg-green-600 disabled:opacity-50">
                          {cargandoProducto ? 'Guardando...' : 'Guardar'}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {seccion === 'repartidores' && (
            <div>
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-white text-2xl font-bold">Repartidores</h2>
                <button onClick={() => setMostrarModalRepartidor(true)}
                  className="bg-green-500 text-white px-4 py-2 rounded-lg text-sm font-bold hover:bg-green-600">
                  + Agregar repartidor
                </button>
              </div>
              {repartidores.length === 0 ? (
                <p className="text-gray-400 text-center py-8">No hay repartidores aun</p>
              ) : (
                <div className="grid gap-4">
                  {repartidores.map(r => (
                    <div key={r.id} className="bg-gray-800 p-4 rounded-xl flex justify-between items-center">
                      <div>
                        <p className="text-white font-bold">{r.nombre}</p>
                        <p className="text-gray-400 text-sm">{r.email}</p>
                      </div>
                      <span className="bg-green-900 text-green-400 px-3 py-1 rounded-full text-xs">Activo</span>
                    </div>
                  ))}
                </div>
              )}

              {mostrarModalRepartidor && (
                <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50">
                  <div className="bg-gray-800 p-8 rounded-xl w-full max-w-md">
                    <h3 className="text-white font-bold text-xl mb-6">Agregar repartidor</h3>
                    {mensajeRep && (
                      <p className={`text-sm mb-4 text-center ${mensajeRep.includes('Error') ? 'text-red-400' : 'text-green-400'}`}>
                        {mensajeRep}
                      </p>
                    )}
                    <div className="flex flex-col gap-4">
                      <input type="text" placeholder="Nombre del repartidor" value={nombreRep}
                        onChange={e => setNombreRep(e.target.value)} className="bg-gray-700 text-white p-3 rounded-lg outline-none" />
                      <input type="email" placeholder="Correo del repartidor" value={emailRep}
                        onChange={e => setEmailRep(e.target.value)} className="bg-gray-700 text-white p-3 rounded-lg outline-none" />
                      <input type="password" placeholder="Contrasena temporal" value={passwordRep}
                        onChange={e => setPasswordRep(e.target.value)} className="bg-gray-700 text-white p-3 rounded-lg outline-none" />
                      <div className="flex gap-3 mt-2">
                        <button onClick={() => setMostrarModalRepartidor(false)}
                          className="flex-1 bg-gray-700 text-white p-3 rounded-lg hover:bg-gray-600">Cancelar</button>
                        <button onClick={crearRepartidor} disabled={cargandoRep}
                          className="flex-1 bg-green-500 text-white p-3 rounded-lg font-bold hover:bg-green-600 disabled:opacity-50">
                          {cargandoRep ? 'Creando...' : 'Crear repartidor'}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

        </main>
      </div>
    </div>
  )
}