import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import OpenAI from "openai";
import twilio from "twilio";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SECRET_KEY,
);

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const twilioClient = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN,
);

export async function POST(req) {
  try {
    const formData = await req.formData();
    const mensajeCliente = formData.get("Body");
    const numeroCliente = formData.get("From");
    const numeroDestino = formData.get("To");

    // Buscar el tenant por el número de WhatsApp configurado
    const { data: tenantData } = await supabase
      .from("tenants")
      .select("*")
      .eq("whatsapp_numero", numeroDestino)
      .single();

    if (!tenantData) {
      return NextResponse.json(
        { error: "Tenant no encontrado" },
        { status: 404 },
      );
    }

    // Verificar horario de atención
    const ahora = new Date();
    const horaActual = ahora.getHours() * 60 + ahora.getMinutes();
    const [inicioH, inicioM] = (tenantData.bot_horario_inicio || "08:00")
      .split(":")
      .map(Number);
    const [finH, finM] = (tenantData.bot_horario_fin || "22:00")
      .split(":")
      .map(Number);
    const horaInicio = inicioH * 60 + inicioM;
    const horaFin = finH * 60 + finM;
    const estaAbierto = horaActual >= horaInicio && horaActual <= horaFin;

    if (!estaAbierto || !tenantData.bot_activo) {
      await twilioClient.messages.create({
        from: numeroDestino,
        to: numeroCliente,
        body: `Hola! En este momento estamos cerrados. Nuestro horario es de ${tenantData.bot_horario_inicio} a ${tenantData.bot_horario_fin}. Escríbenos más tarde 🙏`,
      });
      return NextResponse.json({ ok: true });
    }

    // Cargar productos del tenant
    const { data: productos } = await supabase
      .from("productos")
      .select("*")
      .eq("tenant_id", tenantData.id)
      .eq("disponible", true);

    const menuTexto = productos
      .map((p) => {
        const opciones =
          p.opciones?.lista?.length > 0
            ? ` (Opciones: ${p.opciones.lista.join(", ")})`
            : "";
        return `- ${p.nombre}: $${p.precio}${opciones}. ${p.descripcion || ""}`;
      })
      .join("\n");

    // System prompt del bot
    const systemPrompt = `Eres ${tenantData.bot_nombre || "un asistente"}, un asistente de ventas ${tenantData.bot_personalidad || "amable y eficiente"} de ${tenantData.nombre}.
Tu trabajo es atender a los clientes, mostrarles el menú y tomar sus pedidos.

MENÚ DISPONIBLE:
${menuTexto}

REGLAS:
1. Saluda amablemente al inicio de cada conversación
2. Muestra el menú cuando el cliente lo pida o cuando llegue un saludo
3. Pregunta el tamaño, sabor y extras cuando aplique
4. Confirma la dirección de entrega
5. Resume el pedido completo y pide confirmación con SI
6. Cuando el cliente confirme con SI, responde EXACTAMENTE así:
PEDIDO_CONFIRMADO|nombre_cliente|direccion|descripcion_pedido|total
7. No hables de temas que no sean el menú o el pedido
8. Si preguntan el tiempo de entrega, di: aproximadamente 30 minutos`;

    // Llamar a OpenAI
    const respuestaIA = await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: mensajeCliente },
      ],
      max_tokens: 500,
    });

    const respuestaBot = respuestaIA.choices[0].message.content;

    // Detectar si el pedido fue confirmado
    if (respuestaBot.includes("PEDIDO_CONFIRMADO")) {
      const partes = respuestaBot.split("|");
      if (partes.length >= 5) {
        const nombreCliente = partes[1];
        const direccion = partes[2];
        const descripcion = partes[3];
        const total = parseFloat(partes[4]) || 0;

        await supabase.from("pedidos").insert({
          tenant_id: tenantData.id,
          cliente_nombre: nombreCliente,
          cliente_telefono: numeroCliente,
          cliente_direccion: direccion,
          canal: "whatsapp",
          estado: "nuevo",
          total: total,
          notas: descripcion,
        });

        await twilioClient.messages.create({
          from: numeroDestino,
          to: numeroCliente,
          body: `✅ ¡Pedido confirmado! Tu pedido de ${descripcion} está en camino a ${direccion}. Tiempo estimado: 30 minutos. ¡Gracias! 🎉`,
        });

        return NextResponse.json({ ok: true });
      }
    }

    // Enviar respuesta normal del bot
    await twilioClient.messages.create({
      from: numeroDestino,
      to: numeroCliente,
      body: respuestaBot,
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Error en webhook:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function GET(req) {
  return NextResponse.json({ status: "Webhook activo" });
}
